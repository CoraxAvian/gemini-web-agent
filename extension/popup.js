const t0 = performance.now();
chrome.runtime.sendNativeMessage('com.local.ai_agent', { tool: 'ls', path: '.' }, r => {
  const st = document.getElementById('st'), dot = document.getElementById('dot');
  if (r && !r.error) {
    const ms = Math.round(performance.now() - t0);
    st.textContent = `● Connected to Mac Host (${ms}ms)`;
    st.style.color = '#34d399';
  } else {
    st.textContent = '✕ ' + (r?.error || chrome.runtime.lastError?.message);
    st.style.color = '#f87171';
    dot.style.background = '#ef4444';
    dot.style.boxShadow = '0 0 8px #ef4444';
  }
});
