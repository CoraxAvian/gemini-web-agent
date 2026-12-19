let port = null, seq = 0, pending = new Map(), lastSig = '';
function getPort() {
  if (port) return port;
  port = chrome.runtime.connectNative("com.local.ai_agent");
  port.onMessage.addListener(m => {
    const c = pending.get(m._id);
    if (c) { pending.delete(m._id); delete m._id; c(m); }
  });
  port.onDisconnect.addListener(() => {
    pending.forEach(c => c({ error: "Host disconnected" }));
    pending.clear();
    port = null;
  });
  return port;
}
async function reinjectTabs() {
  const tabs = await chrome.tabs.query({});
  for (const t of tabs) {
    if (t.url && /google\.com|chatgpt\.com|claude\.ai/.test(t.url)) {
      chrome.scripting.executeScript({ target: { tabId: t.id }, files: ["content.js"] }).catch(() => {});
    }
  }
}
chrome.runtime.onInstalled.addListener(reinjectTabs);
chrome.runtime.onStartup.addListener(reinjectTabs);
setInterval(async () => {
  try {
    const txt = await (await fetch(chrome.runtime.getURL("content.js"), { cache: "no-store" })).text();
    if (!lastSig) { lastSig = txt; return; }
    if (txt !== lastSig) chrome.runtime.reload();
  } catch {}
}, 1000);
chrome.runtime.onMessage.addListener((m, s, r) => {
  if (m.type === "EXEC_TOOL") {
    const id = ++seq;
    pending.set(id, r);
    getPort().postMessage({ ...m.payload, _id: id });
    return true;
  }
});
