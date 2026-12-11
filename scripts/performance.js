/*
 * Performance for web pages (browser timing, no server, no API key)
 * Version 1.0, 28 November 2026
 *
 * Reads the browser's own Performance API for the page you are on: load timings, Core Web Vitals
 * (LCP, CLS), the heaviest resources, and counts by type. No key, no external service, works on
 * any page including behind a login. It measures what you actually loaded, not what a tool sees
 * from outside.
 *
 * How to use: install the QA Page Checks extension, open any page, click the
 * extension icon and pick this check. (You can also paste this whole script into the
 * browser console, F12 or Cmd+Option+I on a Mac, and press Enter.) For the truest numbers, reload the page first so
 * the full navigation is measured, then run the script.
 */
(() => {
  if (window.__perfClear) window.__perfClear();
  const OWN = '__perfClear';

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
  const ms = (n) => (n == null ? '—' : n < 1000 ? Math.round(n) + ' ms' : (n / 1000).toFixed(2) + ' s');
  const kb = (n) =>
    n == null
      ? '—'
      : n < 1024
        ? Math.round(n) + ' B'
        : n < 1048576
          ? (n / 1024).toFixed(1) + ' KB'
          : (n / 1048576).toFixed(2) + ' MB';

  const nav = performance.getEntriesByType('navigation')[0];
  const paints = performance.getEntriesByType('paint');
  const fcp = paints.find((p) => p.name === 'first-contentful-paint')?.startTime;

  const rows = [];
  const add = (label, value, status, hint) => rows.push({ label, value, status, hint });
  const band = (v, good, poor) => (v == null ? '' : v <= good ? 'ok' : v <= poor ? 'warn' : 'fail');

  if (nav) {
    const ttfb = nav.responseStart - nav.requestStart;
    const dom = nav.domContentLoadedEventEnd - nav.startTime;
    const load = nav.loadEventEnd - nav.startTime;
    add(
      'Time to first byte',
      ms(ttfb),
      band(ttfb, 200, 600),
      'Server response time. Over ~600 ms suggests a slow backend.',
    );
    add(
      'First contentful paint',
      ms(fcp),
      band(fcp, 1800, 3000),
      'When the first text or image appears. Good under 1.8 s.',
    );
    add('DOM content loaded', ms(dom), band(dom, 2000, 4000), 'When the HTML is parsed and ready.');
    add('Page load', ms(load), band(load, 3000, 6000), 'When everything, including images and scripts, finished.');
    add(
      'Transfer size',
      kb(nav.transferSize),
      band(nav.transferSize, 1048576, 3145728),
      'Bytes over the network for the document.',
    );
  } else {
    add(
      'Navigation timing',
      'not available',
      'warn',
      'Reload the page, then run the script, so the navigation is measured.',
    );
  }

  // LCP and CLS come from buffered PerformanceObservers. Using getEntriesByType for
  // these two entry types is deprecated (the browser warns), and the observers with
  // buffered:true already deliver the entries recorded before the script ran.
  let lcp = null,
    cls = 0;
  let lcpObs, clsObs;
  try {
    lcpObs = new PerformanceObserver((l) => {
      const es = l.getEntries();
      lcp = es[es.length - 1].startTime;
      refreshVitals();
    });
    lcpObs.observe({ type: 'largest-contentful-paint', buffered: true });
  } catch {}
  try {
    clsObs = new PerformanceObserver((l) => {
      l.getEntries().forEach((e) => {
        if (!e.hadRecentInput) cls += e.value;
      });
      refreshVitals();
    });
    clsObs.observe({ type: 'layout-shift', buffered: true });
  } catch {}

  // resources
  const res = performance.getEntriesByType('resource');
  const byType = {};
  res.forEach((r) => {
    const t = r.initiatorType || 'other';
    byType[t] = byType[t] || { n: 0, bytes: 0 };
    byType[t].n++;
    byType[t].bytes += r.transferSize || 0;
  });
  const heavy = res
    .filter((r) => r.transferSize)
    .sort((a, b) => b.transferSize - a.transferSize)
    .slice(0, 8);

  // ---------- panel ----------
  const style = document.createElement('style');
  style.id = 'perf-style';
  style.textContent = `
    #perf-panel{position:fixed;right:12px;bottom:12px;z-index:2147483647;width:420px;max-height:84vh;overflow:auto;background:#fff;color:#222;border:1px solid #ccc;border-radius:8px;box-shadow:0 4px 18px rgba(0,0,0,.25);font:13px/1.45 system-ui,sans-serif}
    #perf-panel header{display:flex;gap:6px;justify-content:space-between;align-items:center;padding:8px 10px;border-bottom:1px solid #eee;position:sticky;top:0;background:#fff}
    #perf-panel button{cursor:pointer;border:1px solid #bbb;background:#f6f6f6;border-radius:4px;padding:3px 9px;font:inherit;color:#222}
    #perf-panel h4{margin:12px 10px 2px;font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:#555}
    #perf-panel ul{list-style:none;margin:0;padding:2px 10px 6px}
    #perf-panel li{display:flex;gap:8px;align-items:baseline;padding:6px 0;border-top:1px solid #eee}
    #perf-panel li:first-child{border-top:0}
    #perf-panel .dot{width:9px;height:9px;border-radius:50%;flex:none;position:relative;top:3px}
    #perf-panel .dot.ok{background:#1b7a4a}#perf-panel .dot.warn{background:#a86a00}#perf-panel .dot.fail{background:#c2362b}
    #perf-panel .label{font-weight:600;flex:1}
    #perf-panel .value{font-variant-numeric:tabular-nums}
    #perf-panel .hint{color:#777;font-size:12px;margin:2px 0 0 17px}
    #perf-panel .res{font-size:12px;color:#444;overflow-wrap:anywhere}
    #perf-panel .res .sz{color:#111;font-weight:600;float:right}
    @media (prefers-color-scheme: dark){
      #perf-panel{background:#2c2c2c;color:#e6edf1;border-color:#454545}
      #perf-panel header{background:#2c2c2c;border-bottom-color:#3a3a3a}
      #perf-panel button{background:#383838;border-color:#3a4854;color:#e6edf1}
      #perf-panel h4,#perf-panel .hint,#perf-panel .res{color:#9fb0bc}#perf-panel .res .sz{color:#e6edf1}
      #perf-panel li{border-top-color:#3a3a3a}
    }`;
  document.head.appendChild(style);
  const panel = document.createElement('div');
  panel.id = 'perf-panel';
  const here = location.origin + location.pathname;
  panel.innerHTML =
    '<header><strong>Performance</strong><div><button type="button" data-a="copy">Copy results</button><button type="button" data-a="clear">Close</button></div></header><div id="perf-body"></div>';
  const body = panel.querySelector('#perf-body');

  const vitalsUl = document.createElement('ul');
  vitalsUl.id = 'perf-vitals';
  function refreshVitals() {
    vitalsUl.replaceChildren();
    const v = [
      ['Largest contentful paint', ms(lcp), band(lcp, 2500, 4000), 'The main content’s paint. Good under 2.5 s.'],
      ['Cumulative layout shift', cls.toFixed(3), band(cls, 0.1, 0.25), 'How much the layout jumps. Good under 0.1.'],
    ];
    v.forEach(([l, val, st, hint]) => {
      const li = document.createElement('li');
      li.innerHTML =
        '<span class="dot ' + (st || 'warn') + '"></span><span class="label"></span><span class="value"></span>';
      li.querySelector('.label').textContent = l;
      li.querySelector('.value').textContent = val;
      li.title = hint;
      vitalsUl.appendChild(li);
    });
  }

  const section = (title, node) => {
    const h = document.createElement('h4');
    h.textContent = title;
    body.append(h, node);
  };
  const timingUl = document.createElement('ul');
  rows.forEach((r) => {
    const li = document.createElement('li');
    li.innerHTML =
      '<span class="dot ' + (r.status || 'warn') + '"></span><span class="label"></span><span class="value"></span>';
    li.querySelector('.label').textContent = r.label;
    li.querySelector('.value').textContent = r.value;
    li.title = r.hint || '';
    timingUl.appendChild(li);
  });
  section('Load timing', timingUl);
  section('Core Web Vitals', vitalsUl);
  refreshVitals();

  const typesUl = document.createElement('ul');
  Object.entries(byType)
    .sort((a, b) => b[1].bytes - a[1].bytes)
    .forEach(([t, d]) => {
      const li = document.createElement('li');
      li.innerHTML = '<span class="label"></span><span class="value"></span>';
      li.querySelector('.label').textContent = t + ' (' + d.n + ')';
      li.querySelector('.value').textContent = kb(d.bytes);
      typesUl.appendChild(li);
    });
  section('By resource type', typesUl);

  const heavyUl = document.createElement('ul');
  heavy.forEach((r) => {
    const li = document.createElement('li');
    const d = document.createElement('div');
    d.className = 'res';
    const name = r.name.split('/').pop().split('?')[0] || r.name;
    d.innerHTML = '<span class="sz"></span>' + name;
    d.querySelector('.sz').textContent = kb(r.transferSize);
    li.appendChild(d);
    heavyUl.appendChild(li);
  });
  if (!heavy.length) heavyUl.innerHTML = '<li>No sized resources recorded.</li>';
  section('Heaviest resources', heavyUl);

  panel.querySelector('[data-a="clear"]').addEventListener('click', () => window.__perfClear());
  panel.querySelector('[data-a="copy"]').addEventListener('click', async (e) => {
    const lines = ['Performance — ' + here];
    rows.forEach((r) => lines.push(r.label + ': ' + r.value));
    lines.push('LCP: ' + ms(lcp), 'CLS: ' + cls.toFixed(3));
    lines.push(
      'Heaviest: ' +
        heavy
          .slice(0, 5)
          .map((r) => r.name.split('/').pop().split('?')[0] + ' ' + kb(r.transferSize))
          .join(', '),
    );
    const text = lines.join('\n');
    try {
      await navigator.clipboard.writeText(text);
      flashCopied(e.currentTarget || e.target);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      flashCopied(e.currentTarget || e.target);
    }
  });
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
      '.pz-ic{cursor:pointer;border:0 !important;background:none !important;color:inherit;opacity:.75;border-radius:5px;padding:3px;display:inline-flex;align-items:center;line-height:0;box-shadow:none !important}.pz-ic svg *{fill:currentColor !important}.pz-ic:hover{opacity:1;background:rgba(255,255,255,.12)}#perf-panel .pz-copied,#perf-panel .pz-copied *{color:#39b36a !important;stroke:#39b36a !important;opacity:1 !important}';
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

  setTimeout(refreshVitals, 800);

  window.__perfClear = () => {
    try {
      lcpObs?.disconnect();
      clsObs?.disconnect();
    } catch {}
    document.getElementById('perf-panel')?.remove();
    document.getElementById('perf-style')?.remove();
    delete window.__perfClear;
  };
  console.log(
    'Performance: load ' +
      (nav ? ms(nav.loadEventEnd - nav.startTime) : 'n/a') +
      '. Reload first for the truest numbers.',
  );
})();
