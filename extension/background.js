const sessions = new Map();
function getSession(tabId) {
  const key = tabId ?? 'default';
  if (sessions.has(key)) return sessions.get(key);
  const port = chrome.runtime.connectNative("com.local.ai_agent");
  const s = { port, seq: 0, pending: new Map() };
  port.onMessage.addListener(m => {
    const c = s.pending.get(m._id);
    if (c) { s.pending.delete(m._id); delete m._id; c(m); }
  });
  port.onDisconnect.addListener(() => {
    s.pending.forEach(c => c({ error: "Host disconnected" }));
    s.pending.clear();
    sessions.delete(key);
  });
  sessions.set(key, s);
  return s;
}
chrome.tabs.onRemoved.addListener(tabId => {
  const s = sessions.get(tabId);
  if (s) { try { s.port.disconnect(); } catch {} sessions.delete(tabId); }
});
chrome.runtime.onMessage.addListener((m, sender, r) => {
  if (m.type === "EXEC_TOOL") {
    const s = getSession(sender.tab?.id);
    const id = ++s.seq;
    s.pending.set(id, r);
    s.port.postMessage({ ...m.payload, _id: id });
    return true;
  }
});
