/*
 * Link check for any web page
 * Version 1.0, 27 November 2026
 *
 * How to use: install the QA Page Checks extension, open any page, click the
 * extension icon and pick this check. (You can also paste this whole script into the
 * browser console, F12 or Cmd+Option+I on a Mac, and press Enter.) It checks every link on the page.
 *
 * Red solid outline     = broken: error status, unreachable, or a missing anchor
 * Amber dashed outline  = worth a look: redirect, other language, vague link text, goes nowhere
 * Blue dotted outline   = external link: browsers do not let a script check it, so open it yourself
 * "Copy results" copies one line per issue, starting with this page's link.
 *
 * It only reads: it sends the same requests your browser would send when you click.
 */
(async () => {
  // ---------- settings you can change ----------
  const CONFIG = {
    content: '', // CSS selector to limit the check, for example 'main'. Empty = whole page.
    checkLanguage: true, // flag links to pages in another language
    concurrency: 4, // requests at the same time; keep it low to be polite
    timeoutMs: 15000,
  };

  if (window.__lkClear) window.__lkClear();
  const OWN = '__lkClear';

  function flashCopied(btn) {
    if (!btn) return;
    var b = btn.closest?.('button') || btn;
    b.classList.add('pz-copied');
    setTimeout(() => {
      b.classList.remove('pz-copied');
    }, 1100);
  }
  [
    '__lcClear',
    '__lkClear',
    '__ccClear',
    '__a11yClear',
    '__toClear',
    '__lmClear',
    '__srClear',
    '__zmClear',
    '__seoClear',
    '__perfClear',
    '__cbClear',
  ].forEach((f) => {
    if (f !== OWN && window[f])
      try {
        window[f]();
      } catch {}
  });
  const root = (CONFIG.content && document.querySelector(CONFIG.content)) || document.body;
  const here = location.origin + location.pathname;
  const pageLang = (document.documentElement.lang || '').toLowerCase().slice(0, 2);
  const VAGUE = [
    'here',
    'click here',
    'read more',
    'more',
    'link',
    'this link',
    'hier',
    'hier klicken',
    'mehr',
    'weiterlesen',
    'ici',
    'qui',
  ];

  // ---------- styles and panel ----------
  const style = document.createElement('style');
  style.id = 'lk-style';
  style.textContent = `
    .lk-err{outline:2px solid #d62828 !important;outline-offset:2px;background:rgba(214,40,40,.10)}
    .lk-warn{outline:2px dashed #e08a00 !important;outline-offset:2px;background:rgba(224,138,0,.10)}
    .lk-ext{outline:2px dotted #2f6fe0 !important;outline-offset:2px}
    #lk-panel{position:fixed;right:12px;bottom:12px;z-index:2147483647;width:420px;max-height:64vh;overflow:auto;background:#fff;color:#222;border:1px solid #ccc;border-radius:8px;box-shadow:0 4px 18px rgba(0,0,0,.25);font:13px/1.4 system-ui,sans-serif}
    #lk-panel header{display:flex;gap:6px;justify-content:space-between;align-items:center;padding:8px 10px;border-bottom:1px solid #eee;position:sticky;top:0;background:#fff}
    #lk-panel header div{display:flex;gap:6px}
    #lk-panel button{cursor:pointer;border:1px solid #bbb;background:#f6f6f6;border-radius:4px;padding:2px 8px;font:inherit;color:#222}
    #lk-panel h4{margin:10px 10px 4px;font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:#555}
    #lk-panel ol{margin:0;padding:0 10px 6px 28px}#lk-panel li{margin:6px 0;cursor:pointer;overflow-wrap:anywhere;border-radius:4px;padding:2px 6px;margin-left:-6px}#lk-panel li:hover{background:#f3f3f3}#lk-panel li.lk-active{background:#f3e3ff;outline:2px solid #8e2fd0}
    .lk-target{outline:3px solid #8e2fd0 !important;outline-offset:2px;box-shadow:0 0 14px 4px rgba(142,47,208,.55) !important;border-radius:3px;animation:lk-pulse 1.6s ease-out}
    @keyframes lk-pulse{0%{box-shadow:0 0 0 3px #8e2fd0,0 0 0 10px rgba(142,47,208,.45)}100%{box-shadow:0 0 0 3px #8e2fd0,0 0 0 10px rgba(142,47,208,0)}}
    #lk-panel .sum{padding:8px 10px 0;font-weight:600}#lk-panel .meta{padding:6px 10px;color:#666;border-bottom:1px solid #eee}#lk-panel .t{font-weight:600}
    @media (prefers-color-scheme: dark) {
      #lk-panel li.lk-active{background:#2f2640 !important;outline-color:#a855f7 !important}
      #lk-panel li.lk-active *{color:#e6edf1 !important}
      #lk-panel{background:#2c2c2c !important;color:#e6edf1 !important;border-color:#454545 !important}
      #lk-panel *{border-color:#3a3a3a}
      #lk-panel header{background:#2c2c2c !important;border-bottom-color:#3a3a3a !important}
      #lk-panel strong,#lk-panel b,#lk-panel .cur,#lk-panel li,#lk-panel label,#lk-panel td,#lk-panel th,#lk-panel p,#lk-panel div,#lk-panel span{color:#e6edf1}
      #lk-panel h4,#lk-panel .meta,#lk-panel .sub,#lk-panel .hint,#lk-panel .nm,#lk-panel .muted,#lk-panel .note,#lk-panel .res .n{color:#9fb0bc !important}
      #lk-panel .meta b,#lk-panel .cur,#lk-panel li b{color:#e6edf1 !important}
      #lk-panel button{background:#383838 !important;border-color:#3a4854 !important;color:#e6edf1 !important}
      #lk-panel li:hover,#lk-panel .hd:hover,#lk-panel li.jump:hover{background:#222c35 !important}
      #lk-panel pre,#lk-panel code{background:#232323 !important;color:#e6edf1 !important}
      #lk-panel .was{color:#f27f73 !important}
      #lk-panel .spoken{background:#2a2440 !important;color:#cdbdf2 !important}
      #lk-panel .flag{background:#3a2a15 !important;color:#e3b250 !important}
      #lk-panel .flag.loop,#lk-panel .flag.trap-live,#lk-panel .flag.clip{background:#3a1f1c !important;color:#f27f73 !important}
      #lk-panel .ok{color:#62cc93 !important}
      #lk-panel .sc a,#lk-panel a{color:#86a6ff !important}
    }
  `;
  document.head.appendChild(style);
  const panel = document.createElement('div');
  panel.id = 'lk-panel';
  panel.innerHTML =
    '<header><strong>Link analysis</strong><div><button type="button" data-a="copy" disabled>Copy results</button><button type="button" data-a="clear">Clear</button></div></header><div class="sum">Checking links…</div><div class="meta"></div><div class="body"></div>';
  document.body.appendChild(panel);
  ((panel) => {
    if (!panel) return;
    var hdr = panel.querySelector('header');
    if (!hdr) return;
    var acts = hdr.querySelector('div') || hdr;
    var MIN =
      '<svg width="15" height="15" viewBox="0 -960 960 960" fill="currentColor"><path d="M420-378.23 162.46-120.69q-8.31 8.3-20.69 8.11-12.38-.19-20.69-8.5t-8.31-20.95q0-12.64 8.31-20.82L378.23-420H210q-12.75 0-21.37-8.63-8.63-8.63-8.63-21.38 0-12.76 8.63-21.37Q197.25-480 210-480h233.85q15.36 0 25.76 10.39Q480-459.21 480-443.85V-210q0 12.75-8.63 21.37-8.63 8.63-21.38 8.63-12.76 0-21.37-8.63Q420-197.25 420-210v-168.23ZM581.77-540H750q12.75 0 21.37 8.63 8.63 8.63 8.63 21.38 0 12.76-8.63 21.37Q762.75-480 750-480H516.15q-15.36 0-25.76-10.39Q480-500.79 480-516.15V-750q0-12.75 8.63-21.37 8.63-8.63 21.38-8.63 12.76 0 21.37 8.63Q540-762.75 540-750v168.23l257.54-257.54q8.18-8.3 20.82-8.3t20.95 8.3q8.3 8.31 8.3 20.95 0 12.64-8.3 20.82L581.77-540Z"/></svg>';
    var XIC =
      '<svg width="15" height="15" viewBox="0 -960 960 960" fill="currentColor"><path d="M480-437.85 277.08-234.92q-8.31 8.3-20.89 8.5-12.57.19-21.27-8.5-8.69-8.7-8.69-21.08 0-12.38 8.69-21.08L437.85-480 234.92-682.92q-8.3-8.31-8.5-20.89-.19-12.57 8.5-21.27 8.7-8.69 21.08-8.69 12.38 0 21.08 8.69L480-522.15l202.92-202.93q8.31-8.3 20.89-8.5 12.57-.19 21.27 8.5 8.69 8.7 8.69 21.08 0 12.38-8.69 21.08L522.15-480l202.93 202.92q8.3 8.31 8.5 20.89.19 12.57-8.5 21.27-8.7 8.69-21.08 8.69-12.38 0-21.08-8.69L480-437.85Z"/></svg>';
    var EXP =
      '<svg width="15" height="15" viewBox="0 -960 960 960" fill="currentColor"><path d="M176.16-140q-15.37 0-25.76-10.4-10.4-10.39-10.4-25.76V-410q0-12.75 8.63-21.38 8.63-8.62 21.38-8.62 12.76 0 21.37 8.62Q200-422.75 200-410v168.23L718.23-760H550q-12.75 0-21.38-8.63-8.62-8.63-8.62-21.38 0-12.76 8.62-21.37Q537.25-820 550-820h233.84q15.37 0 25.76 10.4 10.4 10.39 10.4 25.76V-550q0 12.75-8.63 21.38-8.63 8.62-21.38 8.62-12.76 0-21.37-8.62Q760-537.25 760-550v-168.23L241.77-200H410q12.75 0 21.38 8.63 8.62 8.63 8.62 21.38 0 12.76-8.62 21.37Q422.75-140 410-140H176.16Z"/></svg>';
    // find the existing close/clear button in the header
    var closeBtn = acts.querySelector('button[data-a="clear"]') || acts.querySelector('button[data-a="close"]');
    // build a tight icon group on the right
    var grp = document.createElement('span');
    grp.className = 'pz-grp';
    grp.style.cssText = 'display:inline-flex;gap:2px;align-items:center;margin-left:8px';
    var min = document.createElement('button');
    min.type = 'button';
    min.className = 'pz-ic';
    min.setAttribute('aria-label', 'Minimise');
    min.innerHTML = MIN;
    var xb = document.createElement('button');
    xb.type = 'button';
    xb.className = 'pz-ic';
    xb.setAttribute('aria-label', 'Close');
    xb.innerHTML = XIC;
    grp.appendChild(min);
    grp.appendChild(xb);
    // copy button -> icon only, joined into the group (left of minimise)
    var COPY =
      '<svg width="15" height="15" viewBox="0 -960 960 960" fill="currentColor"><path d="M362.31-260Q332-260 311-281q-21-21-21-51.31v-455.38Q290-818 311-839q21-21 51.31-21h335.38Q728-860 749-839q21 21 21 51.31v455.38Q770-302 749-281q-21 21-51.31 21H362.31Zm0-60h335.38q4.62 0 8.46-3.85 3.85-3.84 3.85-8.46v-455.38q0-4.62-3.85-8.46-3.84-3.85-8.46-3.85H362.31q-4.62 0-8.46 3.85-3.85 3.84-3.85 8.46v455.38q0 4.62 3.85 8.46 3.84 3.85 8.46 3.85Zm-140 200Q192-120 171-141q-21-21-21-51.31v-485.38q0-12.77 8.62-21.39 8.61-8.61 21.38-8.61t21.39 8.61q8.61 8.62 8.61 21.39v485.38q0 4.62 3.85 8.46 3.84 3.85 8.46 3.85h365.38q12.77 0 21.39 8.61 8.61 8.62 8.61 21.39 0 12.77-8.61 21.38-8.62 8.62-21.39 8.62H222.31ZM350-320v-480 480Z"/></svg>';
    var copyBtn = acts.querySelector('button[data-a="copy"]');
    if (copyBtn) {
      copyBtn.setAttribute('aria-label', (copyBtn.textContent || 'Copy').trim());
      copyBtn.title = (copyBtn.textContent || 'Copy').trim();
      copyBtn.innerHTML = COPY;
      copyBtn.className = (copyBtn.className ? copyBtn.className + ' ' : '') + 'pz-ic';
      grp.insertBefore(copyBtn, min);
    }

    // icon button style (works light & dark)
    var st = document.createElement('style');
    st.textContent =
      '.pz-ic{cursor:pointer;border:0 !important;background:none !important;color:inherit;opacity:.75;border-radius:5px;padding:3px;display:inline-flex;align-items:center;line-height:0;box-shadow:none !important}.pz-ic svg *{fill:currentColor !important}.pz-ic:hover{opacity:1;background:rgba(255,255,255,.12)}#lk-panel .pz-copied,#lk-panel .pz-copied *{color:#39b36a !important;stroke:#39b36a !important;opacity:1 !important}';
    (document.head || document.documentElement).appendChild(st);
    // the X closes: reuse the existing close handler if present, else remove panel
    xb.addEventListener('click', (e) => {
      e.stopPropagation();
      if (closeBtn) {
        closeBtn.click();
      } else {
        panel.remove();
      }
    });
    if (closeBtn) closeBtn.style.display = 'none';
    acts.appendChild(grp);
    // minimise toggles the body
    var collapsed = false;
    min.addEventListener('click', (e) => {
      e.stopPropagation();
      collapsed = !collapsed;
      [].slice.call(panel.children).forEach((c) => {
        if (c !== hdr) {
          if (collapsed) {
            c.dataset._disp = c.style.display || '';
            c.style.display = 'none';
          } else {
            c.style.display = c.dataset._disp || '';
          }
        }
      });
      min.innerHTML = collapsed ? EXP : MIN;
      min.setAttribute('aria-label', collapsed ? 'Expand' : 'Minimise');
    });
    // drag by the header
    hdr.style.cursor = 'move';
    hdr.style.userSelect = 'none';
    var dragging = false,
      sx = 0,
      sy = 0,
      ox = 0,
      oy = 0;
    hdr.addEventListener('mousedown', (e) => {
      if (e.target.closest('button')) return;
      dragging = true;
      var r = panel.getBoundingClientRect();
      panel.style.right = 'auto';
      panel.style.bottom = 'auto';
      panel.style.left = r.left + 'px';
      panel.style.top = r.top + 'px';
      sx = e.clientX;
      sy = e.clientY;
      ox = r.left;
      oy = r.top;
      e.preventDefault();
    });
    window.addEventListener('mousemove', (e) => {
      if (!dragging) return;
      var nx = Math.max(0, Math.min(window.innerWidth - 60, ox + e.clientX - sx));
      var ny = Math.max(0, Math.min(window.innerHeight - 30, oy + e.clientY - sy));
      panel.style.left = nx + 'px';
      panel.style.top = ny + 'px';
    });
    window.addEventListener('mouseup', () => {
      dragging = false;
    });
  })(panel);

  window.__lkClear = () => {
    document.querySelectorAll('.lk-target').forEach((el) => el.classList.remove('lk-target'));
    document
      .querySelectorAll('.lk-err,.lk-warn,.lk-ext')
      .forEach((el) => el.classList.remove('lk-err', 'lk-warn', 'lk-ext'));
    document.getElementById('lk-panel')?.remove();
    document.getElementById('lk-style')?.remove();
    delete window.__lkClear;
  };
  panel.querySelector('[data-a="clear"]').addEventListener('click', () => window.__lkClear());

  // ---------- collect links ----------
  const anchors = [...root.querySelectorAll('a[href], area[href]')].filter((a) => !a.closest('#lk-panel'));
  const text = (a) =>
    (a.textContent || a.getAttribute('aria-label') || a.getAttribute('title') || a.querySelector('img')?.alt || '')
      .replace(/\s+/g, ' ')
      .trim();
  const issues = [];
  const add = (a, level, what, target) => {
    issues.push({ a, level, what, target, label: text(a) || '(no text)' });
    a.classList.add(level === 'error' ? 'lk-err' : level === 'warn' ? 'lk-warn' : 'lk-ext');
  };

  // links with the same text but different destinations
  const byText = new Map();
  const internal = new Map();
  const external = new Map();
  const meta0 = panel.querySelector('.meta'); // url -> [anchors]
  anchors.forEach((a) => {
    const raw = (a.getAttribute('href') || '').trim(),
      t = text(a),
      lower = t.toLowerCase();
    if (!t && !a.querySelector('img[alt]:not([alt=""])'))
      add(a, 'error', 'Link has no text a screen reader can announce', raw);
    else if (VAGUE.includes(lower)) add(a, 'warn', 'Link text should say where it goes', raw);
    if (!raw || raw === '#' || /^javascript:/i.test(raw)) {
      const actsViaScript =
        a.hasAttribute('onclick') ||
        a.getAttribute('role') === 'button' ||
        [...a.attributes].some((at) =>
          /^(?:ng-click|@click|v-on:click|data-action|data-bs-|data-toggle|data-download|wire:click|hx-)/i.test(
            at.name,
          ),
        ) ||
        /\b(download|export|print|copy|open|save|upload|generate|create|add|remove|delete|submit|send|toggle|show|hide|next|previous|close|herunterladen|exportieren|drucken|kopieren)\b/i.test(
          (a.getAttribute('aria-label') || '') + ' ' + text(a),
        );
      if (actsViaScript)
        add(
          a,
          'warn',
          'Does something on click but is a link (href="#"). For an action, a <button> is clearer and better for screen readers',
          raw || '(empty)',
        );
      else add(a, 'warn', 'Link goes nowhere', raw || '(empty)');
      return;
    }
    if (/^mailto:/i.test(raw)) {
      const addr = decodeURIComponent(raw.slice(7).split('?')[0]);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(addr)) add(a, 'error', 'Email link looks malformed', raw);
      return;
    }
    if (/^tel:/i.test(raw)) {
      if (!/^\+?[\d\s()./-]{6,}$/.test(raw.slice(4))) add(a, 'error', 'Phone link looks malformed', raw);
      return;
    }
    let url;
    try {
      url = new URL(raw, location.href);
    } catch {
      add(a, 'error', 'Link is not a valid address', raw);
      return;
    }
    if (raw.startsWith('#')) {
      const id = decodeURIComponent(raw.slice(1));
      if (id && !document.getElementById(id) && !document.getElementsByName(id).length)
        add(a, 'error', 'Anchor points to a section that does not exist on this page', raw);
      return;
    }
    if (lower && !VAGUE.includes(lower)) {
      const k = lower;
      const set = byText.get(k) || new Map();
      set.set(url.href.split('#')[0], a);
      byText.set(k, set);
    }
    if (url.protocol === 'http:' && location.protocol === 'https:')
      add(a, 'warn', 'Insecure link: use https', url.href);
    if (url.origin !== location.origin) {
      if (/^https?:$/.test(url.protocol)) {
        const k = url.href.split('#')[0];
        (external.get(k) || external.set(k, []).get(k)).push(a);
      }
      return;
    }
    const key = url.href;
    (internal.get(key) || internal.set(key, []).get(key)).push(a);
  });
  // Same text, different destinations. Report as ONE grouped item per text, and only when it is
  // likely a real ambiguity rather than a repeated navigation label. A text that appears many
  // times (a menu/index label) is treated as navigation and skipped unless the destinations are few.
  const dupGroups = [];
  byText.forEach((set, t) => {
    if (set.size < 2) return;
    const navLabel = set.size >= 5; // same label to 5+ pages reads as an index/menu, not an error
    if (navLabel) return;
    dupGroups.push({ text: t, count: set.size, anchors: [...set.values()] });
  });

  // ---------- optionally check external links (only when running inside the extension) ----------
  const extList = [...external.keys()];
  const extBridge = window.__qaCheckUrl; // the extension injects this; absent in the console
  if (extBridge && extList.length) {
    if (meta0) meta0.textContent = 'Checking ' + extList.length + ' external links via the extension…';
    const equeue = extList.slice();
    const eworker = async () => {
      while (equeue.length) {
        const href = equeue.shift(),
          as = external.get(href);
        let r;
        try {
          r = await extBridge(href);
        } catch {
          r = { error: 'bridge failed' };
        }
        as.forEach((a) => {
          if (!r || r.error)
            add(a, 'warn', 'External link could not be checked (' + (r?.error || 'no answer') + ')', href);
          else if (r.status >= 400) add(a, 'error', 'External ' + r.status + ' ' + (r.statusText || 'error'), href);
          else if (r.status >= 300 && r.status < 400)
            add(a, 'warn', 'External redirect to ' + (r.finalUrl || '?'), href);
          else add(a, 'ok-ext', 'External link works (' + r.status + ')', href);
        });
      }
    };
    await Promise.all(Array.from({ length: 4 }, eworker));
  } else {
    // console mode: the browser can't check other sites, so list them for manual review
    extList.forEach((href) =>
      external.get(href).forEach((a) => add(a, 'external', 'External link: open it to check', href)),
    );
  }

  // ---------- check internal links ----------
  const meta = panel.querySelector('.meta');
  const list = [...internal.keys()];
  let done = 0;
  const fetchOne = async (href) => {
    const ctrl = new AbortController(),
      timer = setTimeout(() => ctrl.abort(), CONFIG.timeoutMs);
    const base = href.split('#')[0],
      frag = href.includes('#') ? decodeURIComponent(href.split('#')[1]) : '';
    try {
      const res = await fetch(base, {
        method: 'GET',
        redirect: 'follow',
        credentials: 'same-origin',
        signal: ctrl.signal,
      });
      const out = {
        status: res.status,
        statusText: res.statusText,
        finalUrl: res.url,
        redirected: res.redirected,
        type: res.headers.get('content-type') || '',
      };
      if (/text\/html/i.test(out.type) && (frag || CONFIG.checkLanguage)) {
        const html = await res.text();
        const m = html.match(/<html[^>]*\blang=["']?([a-zA-Z-]+)/i);
        out.lang = m ? m[1].toLowerCase().slice(0, 2) : '';
        if (frag)
          out.anchorFound = new RegExp(
            '(?:id|name)=["\']' + frag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '["\']',
          ).test(html);
      }
      return out;
    } catch (e) {
      return {
        error:
          e.name === 'AbortError' ? 'No answer within ' + CONFIG.timeoutMs / 1000 + ' seconds' : 'Could not be reached',
      };
    } finally {
      clearTimeout(timer);
    }
  };
  const queue = list.slice();
  const worker = async () => {
    while (queue.length) {
      const href = queue.shift(),
        r = await fetchOne(href),
        as = internal.get(href);
      done++;
      meta.textContent = 'Checked ' + done + ' of ' + list.length + ' internal links…';
      as.forEach((a) => {
        if (r.error) add(a, 'error', r.error, href);
        else if (r.status >= 400) add(a, 'error', r.status + ' ' + (r.statusText || 'error'), href);
        else {
          if (r.anchorFound === false)
            add(a, 'error', 'The page exists, but the section #' + href.split('#')[1] + ' does not', href);
          if (r.redirected) {
            const fin = new URL(r.finalUrl);
            add(
              a,
              fin.pathname === '/' && new URL(href).pathname !== '/' ? 'error' : 'warn',
              fin.pathname === '/' && new URL(href).pathname !== '/'
                ? 'Redirects to the home page instead of the content'
                : 'Redirects to ' + r.finalUrl,
              href,
            );
          }
          const switcher =
            a.hasAttribute('hreflang') || /^(deutsch|english|français|francais|italiano|de|en|fr|it)$/i.test(text(a));
          if (CONFIG.checkLanguage && !switcher && pageLang && r.lang && r.lang !== pageLang)
            add(a, 'warn', 'Opens a page in another language (' + r.lang + ')', href);
        }
      });
    }
  };
  meta.textContent = 'Checking ' + list.length + ' internal links…';
  await Promise.all(Array.from({ length: Math.max(1, CONFIG.concurrency) }, worker));

  // ---------- results ----------
  const order = { error: 0, warn: 1, external: 2 };
  issues.sort(
    (x, y) =>
      order[x.level] - order[y.level] || (x.a.compareDocumentPosition(y.a) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1),
  );
  const n = (l) => issues.filter((x) => x.level === l).length;
  panel.querySelector('.sum').textContent =
    anchors.length +
    (anchors.length === 1 ? ' link: ' : ' links: ') +
    n('error') +
    ' broken, ' +
    (n('warn') + dupGroups.length) +
    ' to look at, ' +
    n('external') +
    ' external';
  meta.textContent =
    'Checked ' +
    list.length +
    ' internal links on this page' +
    (pageLang ? ' (page language: ' + pageLang + ')' : '') +
    '.';
  const body = panel.querySelector('.body');
  [
    ['error', 'Broken'],
    ['warn', 'Worth a look'],
    ['external', 'External, check by hand'],
    ['ok-ext', 'External, checked and working'],
  ].forEach(([lvl, title]) => {
    const items = issues.filter((x) => x.level === lvl);
    if (!items.length) return;
    const h = document.createElement('h4');
    h.textContent = title + ' (' + items.length + ')';
    body.appendChild(h);
    const ol = document.createElement('ol');
    items.forEach((x) => {
      const li = document.createElement('li');
      const t = document.createElement('span');
      t.className = 't';
      t.textContent = '“' + x.label + '” ';
      li.append(
        t,
        document.createTextNode(
          x.what + (x.target && lvl !== 'external' ? ': ' + x.target : lvl === 'external' ? ': ' + x.target : ''),
        ),
      );
      li.addEventListener('click', () => {
        document.querySelectorAll('#lk-panel li.lk-active').forEach((o) => o.classList.remove('lk-active'));
        li.classList.add('lk-active');
        document.querySelectorAll('.lk-target').forEach((o) => o.classList.remove('lk-target'));
        x.a.scrollIntoView({ behavior: 'smooth', block: 'center' });
        x.a.classList.add('lk-target');
        setTimeout(() => x.a.classList.remove('lk-target'), 1800);
      });
      ol.appendChild(li);
    });
    body.appendChild(ol);
  });
  if (dupGroups.length) {
    const h = document.createElement('h4');
    h.textContent = 'Repeated link text (' + dupGroups.length + ')';
    body.appendChild(h);
    const note = document.createElement('p');
    note.style.cssText = 'margin:2px 10px 4px;color:#666';
    note.textContent =
      'The same words link to different pages. Fine for a repeated menu; a problem when the text should tell them apart.';
    body.appendChild(note);
    const ol = document.createElement('ol');
    dupGroups
      .sort((a, b) => a.count - b.count)
      .forEach((g) => {
        const li = document.createElement('li');
        li.className = 'jump';
        const t = document.createElement('span');
        t.className = 't';
        t.textContent = '“' + g.text + '” ';
        li.append(
          t,
          document.createTextNode('leads to ' + g.count + ' different pages. Make each link say where it goes.'),
        );
        let i = 0;
        li.addEventListener('click', () => {
          document.querySelectorAll('#lk-panel li.lk-active').forEach((o) => o.classList.remove('lk-active'));
          li.classList.add('lk-active');
          document.querySelectorAll('.lk-target').forEach((o) => o.classList.remove('lk-target'));
          const a = g.anchors[i % g.anchors.length];
          i++;
          a.scrollIntoView({ behavior: 'smooth', block: 'center' });
          a.classList.add('lk-target');
          setTimeout(() => a.classList.remove('lk-target'), 1800);
        });
        ol.appendChild(li);
      });
    body.appendChild(ol);
  }
  if (!issues.length && !dupGroups.length) {
    const p = document.createElement('p');
    p.style.padding = '10px';
    p.textContent = 'No problems found on this page.';
    body.appendChild(p);
  }
  const copyBtn = panel.querySelector('[data-a="copy"]');
  copyBtn.disabled = false;
  copyBtn.addEventListener('click', async () => {
    const lines = issues
      .filter((x) => x.level !== 'external')
      .map(
        (x) =>
          (x.level === 'error' ? 'Error' : 'Style') +
          ': link “' +
          x.label +
          '” on ' +
          here +
          ' → ' +
          x.what +
          (x.target ? ', ' + x.target : ''),
      );
    dupGroups.forEach((g) =>
      lines.push(
        'Style: link text “' +
          g.text +
          '” on ' +
          here +
          ' → leads to ' +
          g.count +
          ' different pages; make each say where it goes',
      ),
    );
    const txt = lines.join('\n');
    try {
      await navigator.clipboard.writeText(txt);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = txt;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    flashCopied(copyBtn);
  });
  console.log(
    'Link check: ' +
      anchors.length +
      ' links, ' +
      n('error') +
      ' broken, ' +
      n('warn') +
      ' to look at, ' +
      n('external') +
      ' external.',
  );
})();
