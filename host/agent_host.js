#!/opt/homebrew/bin/node
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const rp = (c, t) => !t ? c : t.startsWith('~/') ? path.join(process.env.HOME, t.slice(2)) : path.isAbsolute(t) ? t : path.join(c, t);
const bk = (c, f) => { if (fs.existsSync(f)) { const d = path.join(c, '.agent_checkpoints'); fs.mkdirSync(d, { recursive: true }); fs.copyFileSync(f, path.join(d, Date.now() + '_' + path.basename(f) + '.bak')); } };
const env = { ...process.env, PATH: '/opt/homebrew/bin:/usr/local/bin:' + (process.env.PATH || '') };
const sh = (cmd, cwd, timeout = 30000) => { try { return { ok: true, out: execSync(cmd, { encoding: 'utf8', cwd, env, timeout, maxBuffer: 8e6, stdio: ['pipe', 'pipe', 'pipe'] }) }; } catch (e) { return { ok: false, out: ((e.stdout || '') + '\n' + (e.stderr || '') + '\n' + e.message).trim() }; } };

process.stdin.on('readable', () => {
  const ch = process.stdin.read(4); if (!ch) return;
  const bd = process.stdin.read(ch.readUInt32LE(0)); if (!bd) return;
  const r = JSON.parse(bd.toString()), cwd = rp(process.env.HOME, r.cwd || '~/Desktop'), out = {};
  try {
    if (r.tool === 'bash') {
      const res = sh(r.command, cwd, r.timeout || 30000);
      if (res.ok) out.output = res.out || '(no output)'; else out.error = res.out;
    } else if (r.tool === 'ls') {
      const dir = rp(cwd, r.path || '.');
      out.entries = fs.readdirSync(dir, { withFileTypes: true }).map(d => {
        const st = fs.statSync(path.join(dir, d.name));
        return d.isDirectory() ? `📁 ${d.name}/` : `📄 ${d.name} (${st.size}B)`;
      }).join('\n');
    } else if (r.tool === 'tree') {
      const res = sh(`find ${JSON.stringify(rp(cwd, r.path || '.'))} -maxdepth ${r.depth || 3} -not -path '*/.*' -not -path '*node_modules*' -not -path '*build*' -not -path '*dist*' | sed 's|^'"$PWD"'/||' | head -n 150`, cwd);
      out.tree = res.out;
    } else if (r.tool === 'read_file') {
      const ls = fs.readFileSync(rp(cwd, r.path), 'utf8').split('\n'), s = Math.max(0, (r.offset || 1) - 1);
      out.total_lines = ls.length;
      out.content = ls.slice(s, r.limit ? s + r.limit : ls.length).map((l, i) => `${s + i + 1} | ${l}`).join('\n');
    } else if (r.tool === 'read_files') {
      out.files = {};
      for (const fp of (r.paths || [])) {
        try { out.files[fp] = fs.readFileSync(rp(cwd, fp), 'utf8').split('\n').slice(0, r.limit || 250).map((l, i) => `${i + 1} | ${l}`).join('\n'); }
        catch (e) { out.files[fp] = 'ERROR: ' + e.message; }
      }
    } else if (r.tool === 'write_file') {
      const f = rp(cwd, r.path); bk(cwd, f); fs.mkdirSync(path.dirname(f), { recursive: true });
      fs.writeFileSync(f, r.content, 'utf8'); out.status = 'Written: ' + path.relative(cwd, f);
    } else if (r.tool === 'edit_file') {
      const f = rp(cwd, r.path), d = fs.readFileSync(f, 'utf8');
      if (!d.includes(r.old_str)) throw new Error('old_str not found in ' + path.basename(f) + '. Read the file first to verify exact whitespace.');
      bk(cwd, f);
      const updated = r.replace_all ? d.split(r.old_str).join(r.new_str) : d.replace(r.old_str, r.new_str);
      fs.writeFileSync(f, updated, 'utf8'); out.status = 'Edited: ' + path.relative(cwd, f);
    } else if (r.tool === 'multi_edit') {
      for (const e of r.edits) {
        const f = rp(cwd, e.path), d = fs.readFileSync(f, 'utf8');
        if (!d.includes(e.old_str)) throw new Error('old_str not found in ' + e.path);
        bk(cwd, f); fs.writeFileSync(f, e.replace_all ? d.split(e.old_str).join(e.new_str) : d.replace(e.old_str, e.new_str), 'utf8');
      }
      out.status = `Applied ${r.edits.length} edits`;
    } else if (r.tool === 'notebook_edit') {
      const f = rp(cwd, r.path), nb = JSON.parse(fs.readFileSync(f, 'utf8')); bk(cwd, f);
      nb.cells[r.cell_index].source = r.new_source.split('\n').map((l, i, a) => i < a.length - 1 ? l + '\n' : l);
      fs.writeFileSync(f, JSON.stringify(nb, null, 2), 'utf8'); out.status = 'Updated cell ' + r.cell_index;
    } else if (r.tool === 'rewind') {
      const d = path.join(cwd, '.agent_checkpoints'), fs_ = fs.existsSync(d) ? fs.readdirSync(d).sort().reverse() : [];
      if (!fs_.length) throw new Error('No checkpoints');
      const l = fs_[0], o = l.replace(/^\d+_/, '').replace(/\.bak$/, '');
      fs.copyFileSync(path.join(d, l), path.join(cwd, o)); fs.unlinkSync(path.join(d, l)); out.status = 'Rewound ' + o;
    } else if (r.tool === 'grep') {
      const inc = r.include ? `--include=${JSON.stringify(r.include)}` : '';
      const res = sh(`grep -rnI ${inc} --exclude-dir={node_modules,.git,.agent_checkpoints,build,dist} ${JSON.stringify(r.pattern)} ${JSON.stringify(rp(cwd, r.path || '.'))} | head -n 60`, cwd);
      out.matches = res.out || '(no matches)';
    } else if (r.tool === 'glob') {
      const pat = r.pattern ? `-name ${JSON.stringify(r.pattern)}` : '';
      const res = sh(`find ${JSON.stringify(rp(cwd, r.path || '.'))} -maxdepth 5 ${pat} -not -path '*/.*' -not -path '*node_modules*' -not -path '*build*' | head -n 120`, cwd);
      out.files = res.out || '(no files)';
    } else if (r.tool === 'web_fetch') {
      const res = sh(`curl -sL ${JSON.stringify(r.url)} | python3 -c 'import sys,re,html; t=re.sub(r"<(script|style)[^>]*>.*?</script>","",sys.stdin.read(),flags=re.S); t=re.sub(r"<[^>]+>"," ",t); print(re.sub(r"\s+"," ",html.unescape(t)).strip()[:5000])'`, cwd);
      out.content = res.out;
    } else if (r.tool === 'git_status') {
      out.output = sh('git status -s && echo "---" && git diff --stat', cwd).out;
    } else if (r.tool === 'init_agent_md') {
      const parts = [];
      for (const name of ['CLAUDE.md', 'AGENTS.md', 'AGENT.md']) { const f = rp(cwd, name); if (fs.existsSync(f)) parts.push(`--- ${name} ---\n` + fs.readFileSync(f, 'utf8')); }
      if (!parts.length) { const f = rp(cwd, 'AGENT.md'); fs.writeFileSync(f, '# Workspace Memory (AGENT.md)\n\n## Commands\n- Build: \n- Test: \n\n## Rules\n- \n'); parts.push(fs.readFileSync(f, 'utf8')); }
      out.content = parts.join('\n\n'); out.status = 'Workspace memory loaded';
    } else if (r.tool === 'sandbox') {
      const url = r.url || 'http://127.0.0.1:4173', cmd = r.command || 'python3 -m http.server 4173';
      const chromeBin = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
      const script = `(${cmd}) >/tmp/la_sb.log 2>&1 & PID=$!; trap "kill $PID 2>/dev/null || true" EXIT; for i in $(seq 1 25); do curl -s ${JSON.stringify(url)} >/dev/null && break; sleep 0.3; done; "${chromeBin}" --headless --disable-gpu --virtual-time-budget=3000 --dump-dom ${JSON.stringify(url)} 2>/tmp/la_chrome.err | head -c 4000; echo "\n--- SERVER LOG ---"; tail -n 20 /tmp/la_sb.log`;
      const res = sh(script, cwd, r.timeout || 25000);
      if (res.ok) out.sandbox_output = res.out; else out.error = res.out;
    } else if (r.tool === 'sandbox') {
      const port = r.port || 4173, route = r.route || '/', url = r.url || `http://127.0.0.1:${port}${route}`, cmd = r.command || `python3 -m http.server ${port} --bind 127.0.0.1 --directory ${JSON.stringify(cwd)}`;
      const chromeBin = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
      const script = `rm -f /tmp/la_sb.png /tmp/la_sb.jpg; (${cmd}) >/tmp/la_sb.log 2>&1 & PID=$!; trap "kill $PID 2>/dev/null || true" EXIT; for i in $(seq 1 25); do curl -s ${JSON.stringify(url)} >/dev/null && break; sleep 0.3; done; "${chromeBin}" --headless=new --user-data-dir=/tmp/la_chrome_prof --no-first-run --no-default-browser-check --disable-gpu --window-size=1280,800 --virtual-time-budget=3000 --screenshot=/tmp/la_sb.png ${JSON.stringify(url)} 2>/dev/null; sips -Z 640 -s format jpeg -s formatOptions 75 /tmp/la_sb.png --out /tmp/la_sb.jpg >/dev/null 2>&1 || true; "${chromeBin}" --headless --disable-gpu --virtual-time-budget=3000 --dump-dom ${JSON.stringify(url)} 2>/tmp/la_chrome.err | head -c 3500; echo "\n--- SERVER LOG ---"; tail -n 15 /tmp/la_sb.log`;
      const res = sh(script, cwd, r.timeout || 25000);
      if (res.ok) { out.sandbox_output = res.out; if (fs.existsSync('/tmp/la_sb.jpg')) out.screenshot_b64 = fs.readFileSync('/tmp/la_sb.jpg').toString('base64'); } else out.error = res.out;
    }
  } catch (e) { out.error = e.message; }
  if (r._id) out._id = r._id;
  const b = Buffer.from(JSON.stringify(out)), h = Buffer.alloc(4); h.writeUInt32LE(b.length, 0); process.stdout.write(Buffer.concat([h, b]));
});