// Injected by the extension before the link check: lets the page-side script ask the
// background to verify external URLs. Absent when a script is pasted into the console.
window.__qaCheckUrl = (url) =>
  new Promise((resolve) => {
    try {
      chrome.runtime.sendMessage({ type: 'check-url', url }, (r) => {
        if (chrome.runtime.lastError) resolve({ error: 'bridge' });
        else resolve(r || { error: 'no response' });
      });
    } catch {
      resolve({ error: 'bridge' });
    }
  });

// Lets the page-side Language check run grammar through the background (not blocked by the
// page's CSP, no local-network prompt). Absent in the console, where the script fetches directly.
window.__qaGrammar = (endpoint, language, text) =>
  new Promise((resolve) => {
    try {
      chrome.runtime.sendMessage({ type: 'lt-check', endpoint, language, text }, (r) => {
        if (chrome.runtime.lastError) resolve({ error: 'bridge' });
        else resolve(r || { error: 'no response' });
      });
    } catch {
      resolve({ error: 'bridge' });
    }
  });
