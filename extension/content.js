let state = { mode: 'confirm', autoSend: true, todosOpen: false, seen: new WeakSet() };
const el = (t, st, txt) => {
  const e = document.createElement(t);
  if (st) Object.assign(e.style, st);
  if (txt) e.textContent = txt;
  return e;
};
document.head.appendChild(el('style', null,
  '.la-btn{transition:all .15s}.la-btn:hover{filter:brightness(1.2)}' +
  '@keyframes laP{0%,100%{opacity:1}50%{opacity:.4}}.la-run{animation:laP 1s infinite}'
));
const bar = el('div', {
  display:'flex', alignItems:'center', gap:'8px', padding:'7px 12px',
  position:'fixed', bottom:'140px', left:'50%', transform:'translateX(-50%)',
  width:'min(760px, 92vw)', boxSizing:'border-box', zIndex:'2147483647',
  background:'rgba(19,21,26,0.94)', backdropFilter:'blur(16px)',
  border:'1px solid rgba(255,255,255,0.14)', borderRadius:'14px',
  boxShadow:'0 8px 24px rgba(0,0,0,0.45)', fontSize:'11px', color:'#e4e4e7',
  fontFamily:'-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif'
});
const dot = el('span', { width:'8px', height:'8px', borderRadius:'50%', background:'#10b981' });
const cwdIn = el('input', {
  flex:'1', minWidth:'100px', background:'rgba(9,10,13,0.9)', color:'#f4f4f5',
  border:'1px solid rgba(255,255,255,0.12)', borderRadius:'8px', padding:'5px 9px',
  fontFamily:'ui-monospace,monospace', fontSize:'11px', outline:'none'
});
cwdIn.value = localStorage.getItem('la_cwd') || '~/Desktop';
cwdIn.oninput = () => localStorage.setItem('la_cwd', cwdIn.value);
const modeBtn = el('button', { background:'rgba(251,191,36,0.12)', color:'#fbbf24', border:'1px solid rgba(251,191,36,0.3)', borderRadius:'8px', padding:'5px 10px', cursor:'pointer', fontWeight:'600' }, 'Confirm');
const startBtn = el('button', { background:'linear-gradient(135deg,#2563eb,#1d4ed8)', color:'#fff', border:'none', borderRadius:'8px', padding:'5px 12px', cursor:'pointer', fontWeight:'600' }, '▶ Start');
const rwBtn = el('button', { background:'rgba(248,113,113,0.1)', color:'#f87171', border:'1px solid rgba(248,113,113,0.25)', borderRadius:'8px', padding:'5px 9px', cursor:'pointer', fontFamily:'monospace' }, '↺ /rewind');
const todoBtn = el('button', { background:'rgba(255,255,255,0.05)', color:'#a1a1aa', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'8px', padding:'5px 9px', cursor:'pointer' }, 'Tasks · 0');
const todoPop = el('div', { display:'none', position:'absolute', bottom:'46px', right:'0', width:'300px', background:'rgba(19,21,26,0.98)', border:'1px solid rgba(255,255,255,0.14)', borderRadius:'12px', padding:'12px', color:'#a1a1aa' }, 'No active tasks');
bar.append(dot, el('span', { color:'#60a5fa' }, '⌘'), cwdIn, modeBtn, startBtn, rwBtn, todoBtn, todoPop);
document.body.appendChild(bar);
const getBox = () => document.querySelector('textarea[placeholder*="Ask" i], textarea:not([aria-hidden="true"]), [contenteditable="true"]');
setInterval(() => { const b = getBox(); if (!b) return; const w = b.closest('form') || b.parentElement?.parentElement?.parentElement || b; const r = w.getBoundingClientRect(); if (r.top > 100) { bar.style.bottom = (window.innerHeight - r.top + 10) + 'px'; bar.style.width = Math.min(760, Math.max(320, r.width)) + 'px'; } }, 200); document.body.style.paddingBottom = '120px';
const getBox = () => [...document.querySelectorAll('textarea, [contenteditable="true"]')].find(x => x.offsetParent !== null && x.getBoundingClientRect().top > 100);
setInterval(() => { const b = getBox(); if (!b) return; const w = b.closest('form') || b.parentElement?.parentElement?.parentElement || b; const r = w.getBoundingClientRect(); if (r.top > 100) { bar.style.bottom = (window.innerHeight - r.top + 10) + 'px'; bar.style.width = Math.min(760, Math.max(320, r.width)) + 'px'; const sc = document.querySelector('main, [role="main"]'); if (sc) sc.style.paddingBottom = '130px'; } }, 200);
const modes = [['confirm','Confirm','#fbbf24','rgba(251,191,36,0.12)'],['auto','⚡ Auto','#34d399','rgba(52,211,153,0.14)'],['plan','Plan','#60a5fa','rgba(96,165,250,0.12)']];
modeBtn.onclick = e => { e.stopPropagation(); const i = (modes.findIndex(m => m[0] === state.mode) + 1) % modes.length; state.mode = modes[i][0]; modeBtn.textContent = modes[i][1]; modeBtn.style.color = modes[i][2]; modeBtn.style.background = modes[i][3]; };
todoBtn.onclick = e => { e.stopPropagation(); state.todosOpen = !state.todosOpen; todoPop.style.display = state.todosOpen ? 'block' : 'none'; };
const bt = String.fromCharCode(96).repeat(3);
const sendChat = (t, sub) => {
  const b = getBox(); if (!b) return; b.focus(); b.click();
  document.execCommand('insertText', false, t);
  b.dispatchEvent(new Event('input', { bubbles: true }));
  if (sub) [300, 700].forEach(ms => setTimeout(() => {
    if (!(b.value || b.innerText || '').trim()) return;
    const root = b.closest('form') || b.parentElement?.parentElement?.parentElement || document;
    const btns = [...root.querySelectorAll('button:not([disabled])')].filter(x => !bar.contains(x) && x.offsetParent !== null && x.getBoundingClientRect().left > window.innerWidth * 0.45).sort((a, z) => z.getBoundingClientRect().left - a.getBoundingClientRect().left);
    const sendBtn = btns.find(x => /send|submit/i.test((x.ariaLabel || '') + (x.title || ''))) || btns[0];
    if (sendBtn) ['pointerdown','mousedown','mouseup','click'].forEach(ev => sendBtn.dispatchEvent(new MouseEvent(ev, { bubbles: true, cancelable: true, view: window })));
    b.dispatchEvent(new KeyboardEvent('keydown', { key:'Enter', code:'Enter', keyCode:13, which:13, bubbles:true, cancelable:true }));
  }, ms));
};
const initSession = () => {
  const cwd = cwdIn.value.trim() || '~/Desktop';
  chrome.runtime.sendMessage({ type:'EXEC_TOOL', payload:{ tool:'init_agent_md', cwd } }, r => {
    const mem = r && r.content ? '\nWorkspace Memory:\n' + r.content : '';
    sendChat('You are an autonomous local software engineer in: ' + cwd + mem + '\nOutput ONLY a single JSON block to run tools and wait for Tool Output.\nTools: ls, tree, glob, grep, read_file, read_files, edit_file, multi_edit, write_file, notebook_edit, bash, git_status, web_fetch, todo_write.\nExplore the workspace first.', true);
  });
};
startBtn.onclick = e => { e.stopPropagation(); initSession(); };
rwBtn.onclick = e => { e.stopPropagation(); chrome.runtime.sendMessage({ type:'EXEC_TOOL', payload:{ tool:'rewind', cwd:cwdIn.value } }, r => alert(r.status || r.error)); };
function renderCard(b, p) {
  const nl = '\n';
  if (p.tool === 'todo_write' && Array.isArray(p.tasks)) {
    todoBtn.textContent = 'Tasks · ' + p.tasks.filter(t=>t.done).length + '/' + p.tasks.length;
    todoPop.textContent = ''; p.tasks.forEach(t => todoPop.append(el('div', { color:t.done?'#34d399':'#e4e4e7', marginBottom:'4px' }, (t.done?'☑ ':'☐ ') + t.text)));
    b.remove(); sendChat(nl + 'Tool Output:' + nl + bt + 'json' + nl + '{"status":"Todo updated"}' + nl + bt + nl + 'Continue autonomously: output ONLY the next JSON tool block if more steps remain, or summarize if completely done.', state.autoSend); return;
  }
  const map = { bash:'Ran a command', read_file:'Read '+(p.path||'file'), read_files:'Read files', edit_file:'Edited '+(p.path||'file'), write_file:'Wrote '+(p.path||'file'), ls:'Listed '+(p.path||'.'), tree:'Scanned tree', grep:'Searched '+(p.pattern||'code') };
  const c = el('div', { margin:'6px 0', fontFamily:'system-ui,sans-serif', fontSize:'13px', color:'#9aa0a6' });
  const top = el('div', { display:'inline-flex', alignItems:'center', gap:'6px', cursor:'pointer', userSelect:'none' });
  const bg = el('span', { color:'#fbbf24', fontSize:'11px' }, '· pending');
  const bd = el('div', { display:'none', marginTop:'6px', padding:'8px', background:'rgba(20,22,28,0.85)', borderRadius:'8px', fontSize:'11px', fontFamily:'monospace' });
  top.onclick = () => { bd.style.display = bd.style.display === 'none' ? 'block' : 'none'; };
  top.append(el('span', { color:'#9aa0a6' }, (map[p.tool] || p.tool) + ' ›'), bg); c.append(top, bd);
  let w = b; for (let i = 0; i < 6 && w.parentElement && w.parentElement.innerText.length < b.innerText.length + 300; i++) { w = w.parentElement; if ((w.innerText || '').includes('Use code with caution')) break; }
  w.replaceWith(c);
  const ex = () => {
    p.cwd = cwdIn.value.trim() || '~/Desktop'; bg.textContent = '· running'; bg.className = 'la-run';
    chrome.runtime.sendMessage({ type:'EXEC_TOOL', payload:p }, r => {
      bg.className = ''; bg.textContent = r.error ? '· failed' : ''; bg.style.color = '#f87171';
      bd.textContent = ''; bd.append(el('pre', { margin:'0', whiteSpace:'pre-wrap', color:'#94a3b8', maxHeight:'140px', overflow:'auto' }, (r.output || r.entries || r.tree || r.status || r.content || r.files || r.matches || r.error || '').slice(0, 500)));
      sendChat(nl + 'Tool Output:' + nl + bt + 'json' + nl + JSON.stringify(r, null, 2) + nl + bt + nl + 'Continue autonomously: output ONLY the next JSON tool block if more steps remain, or summarize if completely done.', state.autoSend);
    });
  };
  const mut = ['bash','write_file','edit_file','multi_edit','notebook_edit'].includes(p.tool);
  if (state.mode === 'confirm' && mut) {
    bd.style.display = 'block'; bd.textContent = (p.command || p.old_str || p.content || '').slice(0, 200);
    const y = el('button', { background:'#16a34a', color:'#fff', border:'none', borderRadius:'6px', padding:'4px 10px', marginLeft:'8px', cursor:'pointer' }, 'Allow');
    y.onclick = () => { bd.style.display = 'none'; ex(); }; bd.append(y);
  } else ex();
}
state.seen = new WeakSet();
const scan = () => { if (document.querySelector('button[aria-label*="Stop" i]')) return; document.querySelectorAll('code').forEach(b => {
  const raw = b.innerText.trim();
  if (state.seen.has(b) || raw.includes('Tool Output:') || raw.includes('"exact"')) return;
  const s = raw.indexOf('{'), e = raw.lastIndexOf('}');
  if (s === -1 || e <= s) return;
  try { const pl = JSON.parse(raw.slice(s, e + 1)); if (pl.tool) { state.seen.add(b); renderCard(b, pl); } } catch {}
});
[...document.querySelectorAll('code')].slice(0, -1).forEach(b => state.seen.add(b));
new MutationObserver(scan).observe(document.body, { childList:true, subtree:true });
setInterval(scan, 600);
