let port = null, seq = 0, pending = new Map();
function getPort() {
  if (port) return port;
  port = chrome.runtime.connectNative('com.local.ai_agent');
  port.onMessage.addListener(msg => {
    const cb = pending.get(msg._id);
    if (cb) { pending.delete(msg._id); delete msg._id; cb(msg); }
  });
  port.onDisconnect.addListener(() => {
    const err = chrome.runtime.lastError?.message || 'Host disconnected';
    pending.forEach(cb => cb({ error: err }));
    pending.clear(); port = null;
  });
  return port;
}
chrome.runtime.onMessage.addListener((m, s, r) => {
  if (m.type === 'EXEC_TOOL') {
    const id = ++seq;
    pending.set(id, r);
    getPort().postMessage({ ...m.payload, _id: id });
    return true;
  }
});
