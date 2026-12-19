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
const rwBtn = el('button', { background:'rgba(248,113,113,0.1)', color:'#f87171', border:'1px solid rgba(248,113,113,0.25)', borderRadius:'8px', padding:'5px 9px', cursor:'pointer', fontFamily:'monospace' }, '↺ /rewind');
bar.append(dot, el('span', { color:'#60a5fa' }, '⌘'), cwdIn, modeBtn, startBtn, rwBtn);
document.body.appendChild(bar); document.body.style.paddingBottom = '120px'; document.body.style.paddingBottom = '120px'; document.body.style.paddingBottom = '120px';
const getBox = () => [...document.querySelectorAll('textarea, [contenteditable="true"]')].find(x => x.offsetParent !== null && x.getBoundingClientRect().top > 100);
setInterval(() => { const b = getBox(); if (!b) return; const w = b.closest('form') || b.parentElement?.parentElement?.parentElement || b; const r = w.getBoundingClientRect(); if (r.top > 100) { bar.style.bottom = (window.innerHeight - r.top + 10) + 'px'; bar.style.width = Math.min(760, Math.max(320, r.width)) + 'px'; const sc = document.querySelector('main, [role="main"]'); if (sc) sc.style.paddingBottom = '130px'; } }, 200);
const modes = [['auto','⚡ Auto','#34d399','rgba(52,211,153,0.14)'],['confirm','Confirm','#fbbf24','rgba(251,191,36,0.12)'],['plan','Plan','#60a5fa','rgba(96,165,250,0.12)']];
modeBtn.onclick = e => { e.stopPropagation(); const i = (modes.findIndex(m => m[0] === state.mode) + 1) % modes.length; state.mode = modes[i][0]; localStorage.setItem('la_mode', state.mode); modeBtn.textContent = modes[i][1]; modeBtn.style.color = modes[i][2]; modeBtn.style.background = modes[i][3]; };
const bt = String.fromCharCode(96).repeat(3);
const sendChat = (t, sub) => { const b = getBox(); if (!b || (document.activeElement === b && (b.value || b.innerText || '').trim().length > 0)) return; b.focus(); document.execCommand('insertText', false, t); b.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: t })); if (sub) [300, 700, 1200].forEach(ms => setTimeout(() => { if (!(b.value || b.innerText || '').trim()) return; const bTop = b.getBoundingClientRect().top; const btns = [...document.querySelectorAll('button:not([disabled])')].filter(x => !bar.contains(x) && x.offsetParent !== null && !/mic|voice|speech|audio/i.test((x.ariaLabel || '') + (x.title || '')) && x.getBoundingClientRect().top > bTop - 40 && x.getBoundingClientRect().left > window.innerWidth * 0.45).sort((a, z) => z.getBoundingClientRect().left - a.getBoundingClientRect().left); const sendBtn = btns.find(x => /send|submit/i.test((x.ariaLabel || '') + (x.title || ''))) || btns[0]; if (sendBtn) ['pointerdown','mousedown','mouseup','click'].forEach(ev => sendBtn.dispatchEvent(new MouseEvent(ev, { bubbles: true, cancelable: true, view: window }))); }, ms)); };
startBtn.onclick = e => { e.stopPropagation(); const cwd = cwdIn.value.trim() || '~/Desktop'; sendChat('My local Chrome extension bridge is active and parses JSON tool blocks from your replies for workspace: ' + cwd + '\nFormat your next action as a single JSON block ({"tool":"ls"|"tree"|"read_file"|"edit_file"|"write_file"|"bash"|"sandbox"|"grep"|"git_status", ...}) and wait for the Tool Output reply.\nStart by listing the workspace.', true); };
rwBtn.onclick = e => { e.stopPropagation(); chrome.runtime.sendMessage({ type:'EXEC_TOOL', payload:{ tool:'rewind', cwd:cwdIn.value } }, r => alert(r.status || r.error)); };
function renderCard(b, p) {
  const nl = '\n';
  const icons = { bash:'›_', grep:'⌕', tree:'⌕', ls:'⌕', read_file:'▤', read_files:'▤', edit_file:'✎', write_file:'✎' };
  const map = { bash:'Ran a command', sandbox:'Tested app in sandbox', read_file:'Read '+(p.path||'file'), read_files:'Read files', edit_file:'Edited '+(p.path||'file'), write_file:'Wrote '+(p.path||'file'), ls:'Listed '+(p.path||'.'), tree:'Scanned tree', grep:'Searched '+(p.pattern||'code') };
  const c = el('div', { margin:'10px 0', fontFamily:'-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif', fontSize:'13px', color:'#8e8ea0' });
  const top = el('div', { display:'inline-flex', alignItems:'center', gap:'7px', cursor:'pointer', userSelect:'none' });
  
  const desc = p.tool === 'bash' ? 'Ran ' + (p.command || '').slice(0, 65) : (map[p.tool] || p.tool); const lbl = el('span', { color:'#9aa0a6', fontFamily:'ui-monospace,monospace', fontSize:'12px' }, desc);
  const bd = el('div', { display:'none', marginTop:'6px', padding:'8px', background:'rgba(20,22,28,0.85)', borderRadius:'8px', fontSize:'11px', fontFamily:'monospace' });
  top.onclick = () => { bd.style.display = bd.style.display === 'none' ? 'block' : 'none'; };
  lbl.textContent += " ›"; top.append(lbl); c.append(top, bd);
  let w = b; for (let i = 0; i < 6 && w.parentElement && w.parentElement.innerText.length < b.innerText.length + 300; i++) { w = w.parentElement; if ((w.innerText || '').includes('Use code with caution')) break; }
  w.replaceWith(c);
  const ex = () => { p.cwd = cwdIn.value.trim() || '~/Desktop'; chrome.runtime.sendMessage({ type:'EXEC_TOOL', payload:p }, r => { if (r.error) lbl.style.color = '#f87171'; bd.textContent = ''; bd.append(el('pre', { margin:'0', whiteSpace:'pre-wrap', color:'#94a3b8', maxHeight:'140px', overflow:'auto' }, (r.output || r.entries || r.tree || r.status || r.content || r.files || r.matches || r.error || '').slice(0, 500))); sendChat(nl + 'Tool Output:' + nl + bt + 'json' + nl + JSON.stringify(r, null, 2) + nl + bt + nl + 'Continue autonomously: output ONLY the next JSON tool block if more steps remain, or summarize if completely done.', state.autoSend); }); };
  const mut = ['bash','write_file','edit_file','multi_edit','notebook_edit'].includes(p.tool);
  if (state.mode === 'confirm' && mut) { bd.style.display = 'block'; bd.textContent = (p.command || p.old_str || p.content || '').slice(0, 200); const y = el('button', { background:'#16a34a', color:'#fff', border:'none', borderRadius:'6px', padding:'4px 10px', marginLeft:'8px', cursor:'pointer' }, 'Allow'); y.onclick = () => { bd.style.display = 'none'; ex(); }; bd.append(y); } else ex();
}
const hideOutputs = () => document.querySelectorAll('div, span, p').forEach(u => {
  if (state.seen.has(u) || u.children.length > 6) return;
  const tx = (u.innerText || '').trim();
  if ((tx.startsWith('Tool Output:') || tx.startsWith('Continue autonomously:') || tx.startsWith('My local Chrome extension')) && tx.length < 6000) {
    state.seen.add(u);
    let box = u;
    while (box.parentElement && box.parentElement.innerText.length < tx.length + 45 && box.parentElement.tagName !== 'MAIN' && !box.parentElement.querySelector('code, pre, [data-response], .markdown')) { box = box.parentElement; }
    if (!box.querySelector('textarea, [contenteditable="true"], #la-bar')) box.style.display = 'none';
  }
});
const scan = () => {
  hideOutputs();
  const codes = [...document.querySelectorAll('code')];
  const b = codes[codes.length - 1];
  if (!b || state.seen.has(b)) return;
  const raw = b.innerText.trim();
  if (raw.includes('Tool Output:') || raw.includes('"exact"')) return;
  const s = raw.indexOf('{'), e = raw.lastIndexOf('}');
  if (s === -1 || e <= s) return;
  try { const pl = JSON.parse(raw.slice(s, e + 1)); if (pl.tool) { state.seen.add(b); renderCard(b, pl); } } catch {}
};
[...document.querySelectorAll('code')].forEach(b => state.seen.add(b));
hideOutputs();
new MutationObserver(scan).observe(document.body, { childList:true, subtree:true });
setInterval(scan, 600);
