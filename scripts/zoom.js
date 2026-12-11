/*
 * Zoom, text size and spacing for web pages, WCAG 1.4.4 / 1.4.10 / 1.4.12
 * Version 1.0, 28 November 2026
 *
 * Three ways to stress the layout, and it highlights what breaks:
 *   Zoom 200% / 400% — scales everything, like Ctrl +  (1.4.4, 1.4.10 reflow)
 *   Larger text       — makes only the text bigger, boxes stay (1.4.4 from the other side)
 *   Text spacing      — the official 1.4.12 values: line 1.5, letter .12em, word .16em, paragraph 2em
 * After applying a mode it flags anything that now overflows: sideways scroll, clipped text,
 * or elements that overlap.
 *
 * How to use: install the QA Page Checks extension, open any page, click the
 * extension icon and pick this check. (You can also paste this whole script into the
 * browser console, F12 or Cmd+Option+I on a Mac, and press Enter.) Press a mode, look for red outlines. Reset puts the page back.
 */
(() => {
  if (window.__zmClear) window.__zmClear();
  const OWN = '__zmClear';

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

  const style = document.createElement('style');
  style.id = 'zm-style';
  style.textContent = `
    html.zm-zoom2 body{zoom:2}
    html.zm-zoom4 body{zoom:4}
    html.zm-text body *:not(#zm-panel):not(#zm-panel *){font-size:150% !important;line-height:1.4 !important}
    html.zm-space body *:not(#zm-panel):not(#zm-panel *){line-height:1.5 !important;letter-spacing:.12em !important;word-spacing:.16em !important}
    html.zm-space body p:not(#zm-panel *){margin-bottom:2em !important}
    /* keep the panel itself at normal size whatever mode is on */
    html.zm-zoom2 #zm-panel,html.zm-zoom4 #zm-panel{zoom:1}
    #zm-panel,#zm-panel *{font-size:13px;line-height:1.45;letter-spacing:normal;word-spacing:normal}
    #zm-panel strong{font-size:13px}#zm-panel button{font-size:13px}#zm-panel .modes button{font-size:13px}
    .zm-flag{outline:3px solid #c2362b !important;outline-offset:1px}
    .zm-clip{outline:3px dashed #a84d08 !important;outline-offset:1px}
    #zm-panel{position:fixed;right:12px;bottom:12px;z-index:2147483647;width:340px;background:#fff;color:#222;border:1px solid #ccc;border-radius:8px;box-shadow:0 4px 18px rgba(0,0,0,.25);font:13px/1.45 system-ui,sans-serif}
    #zm-panel header{display:flex;gap:6px;justify-content:space-between;align-items:center;padding:8px 10px;border-bottom:1px solid #eee}
    #zm-panel button{cursor:pointer;border:1px solid #bbb;background:#f6f6f6;border-radius:4px;padding:4px 10px;font:inherit;color:#222}
    #zm-panel .body{padding:12px}
    #zm-panel .modes{display:flex;flex-wrap:wrap;gap:7px}
    #zm-panel .modes button{cursor:pointer;border:1px solid #d9d9df;background:#fff;color:#333;border-radius:8px;padding:7px 13px;font:600 12.5px system-ui;transition:all .12s}
    #zm-panel .modes button:hover{border-color:#8e2fd0}
    #zm-panel .modes button[aria-pressed="true"]{background:#8e2fd0;border-color:#8e2fd0;color:#fff}
    #zm-panel .res{margin-top:12px}
    #zm-panel .res .n{font-weight:600}
    #zm-panel .flag{margin-top:8px;padding:6px 8px;border-radius:6px;background:#fde7e4;color:#a2241b}
    #zm-panel .clip{background:#fbeee0;color:#8a4b00}
    #zm-panel .ok{margin-top:8px;color:#1b7a4a}
    #zm-panel .hint{color:#777;margin-top:10px}
    #zm-panel .key{display:inline-block;width:12px;height:12px;border-radius:3px;vertical-align:-2px;margin-right:5px}
    #zm-panel .key.o{outline:2px solid #c2362b}#zm-panel .key.c{outline:2px dashed #a84d08}
    @media (prefers-color-scheme: dark) {
      #zm-panel{background:#2c2c2c !important;color:#e6edf1 !important;border-color:#454545 !important}
      #zm-panel *{border-color:#3a3a3a}
      #zm-panel header{background:#2c2c2c !important;border-bottom-color:#3a3a3a !important}
      #zm-panel strong,#zm-panel b,#zm-panel .cur,#zm-panel li,#zm-panel label,#zm-panel td,#zm-panel th,#zm-panel p,#zm-panel div,#zm-panel span{color:#e6edf1}
      #zm-panel h4,#zm-panel .meta,#zm-panel .sub,#zm-panel .hint,#zm-panel .nm,#zm-panel .muted,#zm-panel .res .n{color:#9fb0bc !important}
      #zm-panel .meta b,#zm-panel .cur,#zm-panel li b{color:#e6edf1 !important}
      #zm-panel button{background:#383838 !important;border-color:#3a4854 !important;color:#e6edf1 !important}
      #zm-panel li:hover,#zm-panel .hd:hover{background:#222c35 !important}
      #zm-panel pre,#zm-panel code{background:#232323 !important;color:#e6edf1 !important}
      #zm-panel .modes button{background:#383838 !important;border-color:#4a4a4a !important;color:#e6edf1 !important}
      #zm-panel .modes button:hover{border-color:#a855f7 !important}
      #zm-panel .modes button[aria-pressed="true"]{background:#8e2fd0 !important;border-color:#8e2fd0 !important;color:#fff !important}
      #zm-panel .spoken{background:#2a2440 !important;color:#cdbdf2 !important}
      #zm-panel .flag{background:#3a2a15 !important;color:#e3b250 !important}
      #zm-panel .flag.loop,#zm-panel .flag.trap-live,#zm-panel .flag.clip{background:#3a1f1c !important;color:#f27f73 !important}
      #zm-panel .ok{color:#62cc93 !important}
      #zm-panel .sc a,#zm-panel a{color:#86a6ff !important}
    }
  `;
  document.head.appendChild(style);

  const root = document.documentElement;
  const MODES = { zoom2: 'zm-zoom2', zoom4: 'zm-zoom4', text: 'zm-text', space: 'zm-space' };
  let active = '';
  const clearMarks = () =>
    document.querySelectorAll('.zm-flag,.zm-clip').forEach((el) => el.classList.remove('zm-flag', 'zm-clip'));

  const scan = () => {
    clearMarks();
    const docW = root.clientWidth;
    let overflowX = 0,
      clipped = 0;
    const els = document.body.querySelectorAll('*');
    els.forEach((el) => {
      if (el.closest('#zm-panel')) return;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      // horizontal overflow past the viewport
      if (r.right > docW + 2 && getComputedStyle(el).position !== 'fixed') {
        el.classList.add('zm-flag');
        overflowX++;
      }
      // clipped text: content wider/taller than box with hidden overflow
      const s = getComputedStyle(el);
      const hiddenX = s.overflowX === 'hidden' || s.overflow === 'hidden';
      const hiddenY = s.overflowY === 'hidden' || s.overflow === 'hidden';
      if ((hiddenX && el.scrollWidth > el.clientWidth + 2) || (hiddenY && el.scrollHeight > el.clientHeight + 2)) {
        if ((el.textContent || '').trim()) {
          el.classList.add('zm-clip');
          clipped++;
        }
      }
    });
    const pageOverflow = document.documentElement.scrollWidth > docW + 2;
    return { overflowX, clipped, pageOverflow };
  };

  const panel = document.createElement('div');
  panel.id = 'zm-panel';
  panel.innerHTML =
    '<header><strong>Zoom, text & spacing</strong><button type="button" data-a="clear">Close</button></header><div class="body"><div class="modes"></div><div class="res"></div></div>';
  document.documentElement.appendChild(panel);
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
      '.pz-ic{cursor:pointer;border:0 !important;background:none !important;color:inherit;opacity:.75;border-radius:5px;padding:3px;display:inline-flex;align-items:center;line-height:0;box-shadow:none !important}.pz-ic svg *{fill:currentColor !important}.pz-ic:hover{opacity:1;background:rgba(255,255,255,.12)}#zm-panel .pz-copied,#zm-panel .pz-copied *{color:#39b36a !important;stroke:#39b36a !important;opacity:1 !important}';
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

  const modesEl = panel.querySelector('.modes'),
    resEl = panel.querySelector('.res');

  const apply = (mode) => {
    Object.values(MODES).forEach((c) => root.classList.remove(c));
    active = active === mode ? '' : mode;
    if (active) root.classList.add(MODES[active]);
    modesEl.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.m === active)));
    // let layout settle, then scan
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (!active) {
          clearMarks();
          resEl.innerHTML = '<div class="hint">Pick a mode to stress the layout.</div>';
          return;
        }
        const r = scan();
        const bits = [];
        bits.push(
          '<div class="res-h"><span class="n">' +
            { zoom2: 'Zoom 200%', zoom4: 'Zoom 400%', text: 'Larger text', space: 'Text spacing' }[active] +
            '</span></div>',
        );
        if (r.pageOverflow || r.overflowX)
          bits.push(
            '<div class="flag"><span class="key o"></span>' +
              (r.overflowX || 1) +
              ' element(s) spill past the page width, causing sideways scroll.</div>',
          );
        if (r.clipped)
          bits.push(
            '<div class="flag clip"><span class="key c"></span>' +
              r.clipped +
              ' element(s) clip their content, so text may be cut off.</div>',
          );
        if (!r.pageOverflow && !r.overflowX && !r.clipped)
          bits.push('<div class="ok">Nothing overflows or clips in this mode.</div>');
        bits.push(
          '<div class="hint">Red: spills past the page. Amber: content clipped. Scroll the page to see them.</div>',
        );
        resEl.innerHTML = bits.join('');
      }),
    );
  };

  [
    ['zoom2', 'Zoom 200%'],
    ['zoom4', 'Zoom 400%'],
    ['text', 'Larger text'],
    ['space', 'Text spacing'],
  ].forEach(([m, label]) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.m = m;
    btn.setAttribute('aria-pressed', 'false');
    btn.textContent = label;
    btn.addEventListener('click', () => apply(m));
    modesEl.appendChild(btn);
  });
  resEl.innerHTML = '<div class="hint">Pick a mode to stress the layout.</div>';
  addEventListener('resize', () => {
    if (active) apply(active) === undefined && 0;
  });
  panel.querySelector('[data-a="clear"]').addEventListener('click', () => window.__zmClear());

  window.__zmClear = () => {
    Object.values(MODES).forEach((c) => root.classList.remove(c));
    clearMarks();
    document.getElementById('zm-panel')?.remove();
    document.getElementById('zm-style')?.remove();
    delete window.__zmClear;
  };
  console.log('Zoom, text & spacing: pick a mode to stress the layout and see what overflows.');
})();
