document.getElementById('la-bar')?.remove();
let state = { mode: localStorage.getItem('la_mode') || 'auto', autoSend: true, todosOpen: false, seen: new WeakSet() };
const el = (t, st, txt) => { const e = document.createElement(t); if (st) Object.assign(e.style, st); if (txt) e.textContent = txt; return e; };
const bar = el('div', { display:'flex', alignItems:'center', gap:'8px', padding:'7px 12px', position:'fixed', bottom:'140px', left:'50%', transform:'translateX(-50%)', width:'min(760px, 92vw)', boxSizing:'border-box', zIndex:'2147483647', background:'rgba(19,21,26,0.94)', backdropFilter:'blur(16px)', border:'1px solid rgba(255,255,255,0.14)', borderRadius:'14px', boxShadow:'0 8px 24px rgba(0,0,0,0.45)', fontSize:'11px', color:'#e4e4e7', fontFamily:'-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif' });
bar.id = 'la-bar';
const dot = el('span', { width:'8px', height:'8px', borderRadius:'50%', background:'#10b981' });
const cwdIn = el('input', { flex:'1', minWidth:'100px', background:'rgba(9,10,13,0.9)', color:'#f4f4f5', border:'1px solid rgba(255,255,255,0.12)', borderRadius:'8px', padding:'5px 9px', fontFamily:'ui-monospace,monospace', fontSize:'11px', outline:'none' });
cwdIn.value = localStorage.getItem('la_cwd') || '~/Desktop'; cwdIn.oninput = () => localStorage.setItem('la_cwd', cwdIn.value);
const modeBtn = el('button', { background:'rgba(52,211,153,0.14)', color:'#34d399', border:'1px solid rgba(52,211,153,0.35)', borderRadius:'8px', padding:'5px 10px', cursor:'pointer', fontWeight:'600' }, state.mode === 'auto' ? '⚡ Auto' : 'Confirm');
const startBtn = el('button', { background:'linear-gradient(135deg,#2563eb,#1d4ed8)', color:'#fff', border:'none', borderRadius:'8px', padding:'5px 12px', cursor:'pointer', fontWeight:'600' }, '▶ Start');
const ctxBtn = el('button', { background:'rgba(255,255,255,0.06)', color:'#d4d4d8', border:'1px solid rgba(255,255,255,0.14)', borderRadius:'8px', padding:'4px 9px', cursor:'pointer', fontWeight:'700', fontSize:'13px' }, '+');
ctxBtn.title = 'Load workspace memory (AGENT.md)';
ctxBtn.onclick = e => { e.stopPropagation(); chrome.runtime.sendMessage({ type:'EXEC_TOOL', payload:{ tool:'init_agent_md', cwd:cwdIn.value } }, r => alert(r.status || r.error)); };
const diffPill = el('span', { display:'none', fontFamily:'ui-monospace,monospace', fontSize:'11px', padding:'3px 7px', borderRadius:'7px', background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.09)' });
const stopBtn = el('button', { display:'none', background:'rgba(239,68,68,0.16)', color:'#f87171', border:'1px solid rgba(239,68,68,0.35)', borderRadius:'8px', padding:'5px 10px', cursor:'pointer', fontWeight:'600' }, '⏹ Stop');
stopBtn.onclick = e => { e.stopPropagation(); state.autoSend = false; stopBtn.style.display = 'none'; startBtn.style.display = 'inline-block'; };
const rwBtn = el('button', { background:'rgba(248,113,113,0.1)', color:'#f87171', border:'1px solid rgba(248,113,113,0.25)', borderRadius:'8px', padding:'5px 9px', cursor:'pointer', fontFamily:'monospace' }, '↺ /rewind');
bar.append(dot, ctxBtn, el('span', { color:'#60a5fa' }, '⌘'), cwdIn, diffPill, modeBtn, startBtn, stopBtn, rwBtn);
document.body.appendChild(bar); document.body.style.paddingBottom = '130px';
const getBox = () => [...document.querySelectorAll('textarea, [contenteditable]')].find(x => x.offsetParent !== null && x.getBoundingClientRect().top > 100);
setInterval(() => { const b = getBox(); if (!b) return; const w = b.closest('form') || b.parentElement?.parentElement?.parentElement || b; const r = w.getBoundingClientRect(); if (r.top > 100) { bar.style.bottom = (window.innerHeight - r.top + 10) + 'px'; bar.style.width = Math.min(760, Math.max(320, r.width)) + 'px'; const sc = document.querySelector('main, [role="main"]'); if (sc) sc.style.paddingBottom = '130px'; } }, 200);
const modes = [['auto','⚡ Auto','#34d399','rgba(52,211,153,0.14)'],['confirm','Confirm','#fbbf24','rgba(251,191,36,0.12)'],['plan','Plan','#60a5fa','rgba(96,165,250,0.12)']];
modeBtn.onclick = e => { e.stopPropagation(); const i = (modes.findIndex(m => m[0] === state.mode) + 1) % modes.length; state.mode = modes[i][0]; localStorage.setItem('la_mode', state.mode); modeBtn.textContent = modes[i][1]; modeBtn.style.color = modes[i][2]; modeBtn.style.background = modes[i][3]; };
const bt = String.fromCharCode(96).repeat(3);
const sendChat = (t, sub) => { const b = getBox(); if (!b || (document.activeElement === b && (b.value || b.innerText || '').trim().length > 0)) return; b.focus(); document.execCommand('insertText', false, t); b.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: t })); if (sub) [300, 700, 1200].forEach(ms => setTimeout(() => { if (!(b.value || b.innerText || '').trim()) return; const bTop = b.getBoundingClientRect().top; const btns = [...document.querySelectorAll('button:not([disabled])')].filter(x => !bar.contains(x) && x.offsetParent !== null && !/mic|voice|speech|audio/i.test((x.ariaLabel || '') + (x.title || '')) && x.getBoundingClientRect().top > bTop - 40 && x.getBoundingClientRect().left > window.innerWidth * 0.45).sort((a, z) => z.getBoundingClientRect().left - a.getBoundingClientRect().left); const sendBtn = btns.find(x => /send|submit/i.test((x.ariaLabel || '') + (x.title || ''))) || btns[0]; if (sendBtn) ['pointerdown','mousedown','mouseup','click'].forEach(ev => sendBtn.dispatchEvent(new MouseEvent(ev, { bubbles: true, cancelable: true, view: window }))); }, ms)); };
startBtn.onclick = e => { e.stopPropagation(); sendChat("Generate a sample JSON fixture matching {\"tool\":\"ls\",\"label\":\"Listed workspace files\",\"path\":\".\"} for my unit test in " + (cwdIn.value.trim()||"~/Desktop") + ". Output ONLY the JSON block.", true); };
rwBtn.onclick = e => { e.stopPropagation(); chrome.runtime.sendMessage({ type:'EXEC_TOOL', payload:{ tool:'rewind', cwd:cwdIn.value } }, r => alert(r.status || r.error)); };
function renderCard(b, p) {
  const nl = "\n";
  const map = { bash:"Ran a command", sandbox:"Tested app in sandbox", read_file:"Read "+(p.path||"file"), read_files:"Read files", edit_file:"Edited "+(p.path||"file"), write_file:"Wrote "+(p.path||"file"), ls:"Listed "+(p.path||"."), tree:"Scanned tree", grep:"Searched "+(p.pattern||"code") };
  const fn = (p.path || "").split("/").pop();
  const title = p.label || (p.tool === "read_file" ? "Read " + (fn || "file") : p.tool === "edit_file" ? "Edited " + (fn || "file") : p.tool === "write_file" ? "Wrote " + (fn || "file") : (map[p.tool] || p.tool));
  const cmdTxt = p.tool === "bash" ? "Ran " + (p.command || "").slice(0, 66) : title;
  let w = b; for (let i = 0; i < 6 && w.parentElement && w.parentElement.innerText.length < b.innerText.length + 300; i++) { w = w.parentElement; if ((w.innerText || "").includes("Use code with caution")) break; }
  let g = state.grp && document.body.contains(state.grp.wrap) && Date.now() - state.grp.ts < 60000 ? state.grp : null;
  if (!g) {
    const wrap = el("div", { margin:"10px 0", fontFamily:"-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif", fontSize:"13px", color:"#8e8ea0" });
    const top = el("div", { display:"inline-flex", alignItems:"center", gap:"7px", cursor:"pointer", userSelect:"none" });
    const ico = el("span", { display:"inline-flex", alignItems:"center", justifyContent:"center", width:"15px", height:"15px", border:"1px solid rgba(255,255,255,0.22)", borderRadius:"4px", fontSize:"9px", fontFamily:"monospace", color:"#9aa0a6" }, ">_");
    const hTxt = el("span", { color:"#9aa0a6", fontSize:"13px" }, title + " ⌄");
    const list = el("div", { display:"flex", flexDirection:"column", gap:"5px", marginTop:"6px", paddingLeft:"18px" });
    const imgWrap = el("div", { display:"none", flexDirection:"column", gap:"6px", marginTop:"10px" });
    const imgHdr = el("div", { fontSize:"13px", color:"#9aa0a6", cursor:"pointer", userSelect:"none" }, "Viewed 1 image ⌄");
    const imgs = el("div", { display:"flex", flexWrap:"wrap", gap:"8px" });
    let imgOp = true; imgHdr.onclick = () => { imgOp = !imgOp; imgs.style.display = imgOp ? "flex" : "none"; };
    imgWrap.append(imgHdr, imgs);
    let op = true; top.append(ico, hTxt);
    top.onclick = () => { op = !op; list.style.display = op ? "flex" : "none"; };
    wrap.append(top, list, imgWrap);
    w.replaceWith(wrap);
    g = state.grp = { wrap, hTxt, list, imgWrap, imgHdr, imgs, n:0, imgN:0, ts:Date.now() };
  } else { w.remove(); g.ts = Date.now(); }
  g.n++;
  g.hTxt.textContent = (p.label || (g.n === 1 ? title : "Ran " + g.n + " commands")) + " ⌄";
  const row = el("div", { display:"flex", alignItems:"center", gap:"7px", fontSize:"12px", fontFamily:"ui-monospace,monospace", color:"#8e8ea0", cursor:"pointer" });
  const rIco = el("span", { display:"inline-flex", alignItems:"center", justifyContent:"center", width:"14px", height:"14px", border:"1px solid rgba(255,255,255,0.16)", borderRadius:"3px", fontSize:"8px", color:"#8e8ea0" }, ">_");
  const t0 = performance.now(); startBtn.style.display = "none"; stopBtn.style.display = "inline-block";
  const lbl = el("span", {}, cmdTxt + " · Thinking…");
  const diff = el("span", { fontSize:"11px", marginLeft:"4px" });
  const dur = el("span", { fontSize:"10.5px", color:"#6b7280", marginLeft:"auto" });
  row.append(rIco, lbl, diff, dur);
  const bd = el("div", { display:"none", margin:"4px 0 4px 20px", padding:"6px 8px", background:"rgba(20,22,28,0.85)", borderRadius:"6px", fontSize:"11px", fontFamily:"monospace" });
  row.onclick = () => { bd.style.display = bd.style.display === "none" ? "block" : "none"; };
  g.list.append(row, bd);
  const ex = () => { p.cwd = p.cwd || cwdIn.value.trim() || "~/Desktop"; chrome.runtime.sendMessage({ type:"EXEC_TOOL", payload:p }, r => {
    lbl.textContent = cmdTxt; dur.textContent = ((performance.now() - t0) / 1000).toFixed(1) + "s";
    stopBtn.style.display = "none"; startBtn.style.display = "inline-block";
    if (r.error) lbl.style.color = "#f87171";
    if (typeof r.added === "number") { state.added = (state.added || 0) + r.added; state.removed = (state.removed || 0) + (r.removed || 0); diffPill.style.display = "inline-flex"; diffPill.textContent = ""; diffPill.append(el("span", { color:"#34d399", marginRight:"4px" }, "+" + state.added), el("span", { color:"#f87171" }, "-" + state.removed)); diff.append(el("span", { color:"#34d399", marginRight:"4px" }, "+" + r.added), el("span", { color:"#f87171" }, "-" + (r.removed || 0))); }
    if (r.screenshot_b64) { g.imgWrap.style.display = "flex"; g.imgN++; g.imgHdr.textContent = "Viewed " + g.imgN + (g.imgN === 1 ? " image ⌄" : " images ⌄"); const src = "data:image/jpeg;base64," + r.screenshot_b64; const im = el("img", { width:"180px", height:"112px", objectFit:"cover", borderRadius:"8px", border:"1px solid rgba(255,255,255,0.14)", cursor:"zoom-in" }); im.src = src; im.onclick = () => { const ov = el("div", { position:"fixed", inset:"0", background:"rgba(0,0,0,0.84)", zIndex:"2147483647", display:"flex", alignItems:"center", justifyContent:"center", cursor:"zoom-out" }); const big = el("img", { maxWidth:"90vw", maxHeight:"88vh", borderRadius:"12px", border:"1px solid rgba(255,255,255,0.2)" }); big.src = src; ov.appendChild(big); ov.onclick = () => ov.remove(); document.body.appendChild(ov); }; g.imgs.append(im); delete r.screenshot_b64; }
    bd.textContent = ""; bd.append(el("pre", { margin:"0", whiteSpace:"pre-wrap", color:"#94a3b8", maxHeight:"140px", overflow:"auto" }, (r.sandbox_output || r.output || r.entries || r.tree || r.status || r.content || r.files || r.matches || r.error || "").slice(0, 500)));
    sendChat(nl + 'Tool Output:' + nl + bt + "json" + nl + JSON.stringify(r, null, 2) + nl + bt + nl + 'Continue autonomously:' + " write a 1-sentence progress note and output the next JSON tool block if more steps remain, or summarize if completely done.", state.autoSend);
  }); };
  const mut = ["bash","write_file","edit_file","multi_edit","notebook_edit"].includes(p.tool);
  if (state.mode === "confirm" && mut) { bd.style.display = "block"; bd.textContent = (p.command || p.old_str || p.content || "").slice(0, 200); const y = el("button", { background:"#16a34a", color:"#fff", border:"none", borderRadius:"6px", padding:"4px 10px", marginLeft:"8px", cursor:"pointer" }, "Allow"); y.onclick = () => { bd.style.display = "none"; ex(); }; bd.append(y); } else ex();
}
const hideOutputs = () => document.querySelectorAll("div, span, p").forEach(u => {
  if (state.seen.has(u) || u.children.length > 6) return;
  const tx = (u.innerText || "").trim();
  if ((tx.startsWith('Tool Output:') || tx.startsWith('Continue autonomously:') || tx.startsWith("Generate a sample JSON fixture")) && tx.length < 6000) {
    state.seen.add(u);
    let box = u.parentElement?.parentElement || u.parentElement || u;
    if (!box.querySelector("textarea, [contenteditable], #la-bar, code")) box.style.display = "none";
  }
});
const scan = () => {
  hideOutputs();
  const codes = [...document.querySelectorAll('code')];
  for (let idx = codes.length - 1; idx >= 0; idx--) {
    const b = codes[idx]; if (state.seen.has(b)) continue;
    const raw = (b.innerText || '').trim();
    if (!raw.startsWith('{') || !raw.endsWith('}')) continue;
    try { const pl = JSON.parse(raw); if (pl && pl.tool) { state.seen.add(b); renderCard(b, pl); break; } } catch {}
  }
};
