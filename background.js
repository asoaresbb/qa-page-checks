// Background service worker: lets the link check verify external URLs (content scripts can't).
// It responds to a message with a HEAD/GET to the URL and returns the status, no body kept.
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type !== 'check-url' || !msg.url) return;
  (async () => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 12000);
    try {
      let res;
      try {
        res = await fetch(msg.url, { method: 'HEAD', redirect: 'follow', signal: ctrl.signal });
      } catch {
        res = await fetch(msg.url, { method: 'GET', redirect: 'follow', signal: ctrl.signal });
      }
      sendResponse({ status: res.status, statusText: res.statusText, finalUrl: res.url, redirected: res.redirected });
    } catch (e) {
      sendResponse({ error: e && e.name === 'AbortError' ? 'timeout' : 'unreachable' });
    } finally {
      clearTimeout(timer);
    }
  })();
  return true; // async response
});

// Grammar: the Language check sends page text to LanguageTool's /v2/check endpoint
// (the public api.languagetool.org by default, or a self-hosted server). Doing the POST
// here (extension context) instead of from the page means the page's content security
// policy cannot block it, and a server on the local network does not trigger the
// browser's "access devices on your local network" prompt.
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type !== 'lt-check' || !/^https?:\/\//i.test(msg.endpoint || '')) return;
  (async () => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 45000); // German and French are heavier to analyse; give large pages room
    try {
      const res = await fetch(msg.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ language: msg.language, text: msg.text, level: 'default' }),
        signal: ctrl.signal,
      });
      if (!res.ok) {
        sendResponse({ error: 'HTTP ' + res.status });
        return;
      }
      sendResponse({ data: await res.json() });
    } catch (e) {
      sendResponse({ error: e && e.name === 'AbortError' ? 'timeout' : 'unreachable' });
    } finally {
      clearTimeout(timer);
    }
  })();
  return true;
});
