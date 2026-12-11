/*
 * Focus order check for web pages, WCAG 2.4.3 (focus order)
 * Version 1.0, 28 November 2026
 *
 * You press Tab; the script draws the path as you go. Each element the focus lands on gets the
 * next number, joined to the one before, so you see the real keyboard order on the page.
 * It flags a focus you can't see, and tells you when Tab has gone all the way round.
 *
 * How to use: install the QA Page Checks extension, open any page, click the
 * extension icon and pick this check. (You can also paste this whole script into the
 * browser console, F12 or Cmd+Option+I on a Mac, and press Enter.) Then click once on the page and press Tab, Tab, Tab…
 * Press R to clear the path and start again.
 *
 * A keyboard trap (focus stuck) shows up for real here: if Tab stops moving, that's the trap.
 */
(() => {
  if (window.__toClear) window.__toClear();
  const OWN = '__toClear';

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

  const SEL =
    'a[href],button,input,select,textarea,[tabindex],[contenteditable="true"],audio[controls],video[controls],summary';
  const steps = []; // {el, n, x, y}
  const seen = new Map(); // el -> first n
  let n = 0,
    firstEl = null,
    warnedLoop = false;

  const nameOf = (el) => {
    const lbl = el.getAttribute('aria-label');
    if (lbl?.trim()) return lbl.trim();
    const lb = el.getAttribute('aria-labelledby');
    if (lb) {
      const t = lb
        .split(/\s+/)
        .map((id) => document.getElementById(id)?.textContent || '')
        .join(' ')
        .trim();
      if (t) return t;
    }
    if (el.id) {
      const l = document.querySelector('label[for="' + CSS.escape(el.id) + '"]');
      if (l?.textContent.trim()) return l.textContent.trim();
    }
    const lc = el.closest('label');
    if (lc?.textContent.trim()) return lc.textContent.trim();
    const txt = (el.textContent || '').trim();
    if (txt) return txt.slice(0, 60);
    if (el.getAttribute('title')) return el.getAttribute('title');
    const img = el.querySelector?.('img[alt]');
    if (img?.alt.trim()) return img.alt.trim();
    if (el.getAttribute('placeholder')) return el.getAttribute('placeholder');
    return '';
  };
  const roleOf = (el) => el.getAttribute('role') || el.tagName.toLowerCase();
  const focusVisibleOn = (el) => {
    const s = getComputedStyle(el);
    const hasOutline = s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0;
    const hasRing = s.boxShadow && s.boxShadow !== 'none';
    return hasOutline || hasRing;
  };

  // ---------- overlay ----------
  const svgNS = 'http://www.w3.org/2000/svg';
  const style = document.createElement('style');
  style.id = 'to-style';
  style.textContent = `
    #to-svg{position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483646}
    #to-svg line{stroke:#1f4fd1;stroke-width:2.5;stroke-dasharray:5 5;opacity:.85}
    .to-badge{position:absolute;z-index:2147483646;min-width:26px;height:26px;padding:0 6px;border-radius:14px;background:#1f4fd1;color:#fff;font:700 14px/26px system-ui,sans-serif;text-align:center;pointer-events:none;box-shadow:0 1px 4px rgba(0,0,0,.4)}
    .to-badge.warn{background:#c2362b}
    .to-ring{position:absolute;z-index:2147483645;border:3px solid #1f4fd1;border-radius:4px;pointer-events:none;box-shadow:0 0 0 2px #fff}
    .to-ring.novis{border-color:#c2362b;border-style:dashed}
    #to-panel{position:fixed;right:12px;bottom:12px;z-index:2147483647;width:360px;background:#fff;color:#222;border:1px solid #ccc;border-radius:8px;box-shadow:0 4px 18px rgba(0,0,0,.25);font:13px/1.45 system-ui,sans-serif}
    #to-panel header{display:flex;gap:6px;justify-content:space-between;align-items:center;padding:8px 10px;border-bottom:1px solid #eee}
    #to-panel header strong{font-size:13px}
    #to-panel button{cursor:pointer;border:1px solid #bbb;background:#f6f6f6;border-radius:4px;padding:3px 9px;font:inherit;color:#222}
    #to-panel .body{padding:10px}
    #to-panel .cur{font-weight:600}
    #to-panel .sub{color:#555;margin-top:3px}
    #to-panel .flag{margin-top:8px;padding:6px 8px;border-radius:6px;background:#fbeee0;color:#8a4b00;font-weight:600}
    #to-panel .flag.loop{background:#fde7e4;color:#a2241b}
    #to-panel .hint{color:#777;margin-top:8px}
    @media (prefers-color-scheme: dark) {
      #to-panel{background:#2c2c2c !important;color:#e6edf1 !important;border-color:#454545 !important}
      #to-panel *{border-color:#3a3a3a}
      #to-panel header{background:#2c2c2c !important;border-bottom-color:#3a3a3a !important}
      #to-panel strong,#to-panel b,#to-panel .cur,#to-panel li,#to-panel label,#to-panel td,#to-panel th,#to-panel p,#to-panel div,#to-panel span{color:#e6edf1}
      #to-panel h4,#to-panel .meta,#to-panel .sub,#to-panel .hint,#to-panel .nm,#to-panel .muted,#to-panel .note,#to-panel .res .n{color:#9fb0bc !important}
      #to-panel .meta b,#to-panel .cur,#to-panel li b{color:#e6edf1 !important}
      #to-panel button{background:#383838 !important;border-color:#3a4854 !important;color:#e6edf1 !important}
      #to-panel li:hover,#to-panel .hd:hover,#to-panel li.jump:hover{background:#222c35 !important}
      #to-panel pre,#to-panel code{background:#232323 !important;color:#e6edf1 !important}
      #to-panel .was{color:#f27f73 !important}
      #to-panel .spoken{background:#2a2440 !important;color:#cdbdf2 !important}
      #to-panel .flag{background:#3a2a15 !important;color:#e3b250 !important}
      #to-panel .flag.loop,#to-panel .flag.trap-live,#to-panel .flag.clip{background:#3a1f1c !important;color:#f27f73 !important}
      #to-panel .ok{color:#62cc93 !important}
      #to-panel .sc a,#to-panel a{color:#86a6ff !important}
    }
  `;
  document.head.appendChild(style);
  const svg = document.createElementNS(svgNS, 'svg');
  svg.id = 'to-svg';
  document.body.appendChild(svg);
  const layer = document.createElement('div');
  layer.id = 'to-layer';
  layer.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:2147483646';
  document.body.appendChild(layer);

  const panel = document.createElement('div');
  panel.id = 'to-panel';
  panel.innerHTML =
    '<header><strong>Focus order</strong><div><button type="button" class="pz-ic" data-a="restart" aria-label="Restart (R)" title="Restart (R)"><svg width="15" height="15" viewBox="0 -960 960 960" fill="currentColor"><path d="M481.54-180q-125.63 0-212.81-87.17-87.19-87.17-87.19-212.77 0-125.6 87.19-212.83Q355.91-780 481.54-780q70.15 0 132.77 31.19 62.61 31.2 104.15 88.04V-750q0-12.75 8.63-21.37 8.63-8.63 21.38-8.63 12.76 0 21.37 8.63 8.62 8.62 8.62 21.37v178.46q0 15.37-10.39 25.76-10.4 10.39-25.76 10.39H563.85q-12.75 0-21.38-8.62-8.62-8.63-8.62-21.39 0-12.75 8.62-21.37 8.63-8.61 21.38-8.61h128q-31.62-57.93-87.7-91.27Q548.08-720 481.54-720q-100 0-170 70t-70 170q0 100 70 170t170 70q69.73 0 127.67-36.62 57.94-36.61 87.79-97.69 5.69-10.92 16.73-15.27 11.04-4.34 22.5-.5 12.23 3.85 17.12 16 4.88 12.16-.81 23.08-37.16 77.69-109.7 124.34Q570.3-180 481.54-180Z"/></svg></button> <button type="button" data-a="clear">Close</button></div></header><div class="body"><div class="muted">Click the page, then press Tab to walk the order. Press R to restart.</div></div>';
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
      '.pz-ic{cursor:pointer;border:0 !important;background:none !important;color:inherit;opacity:.75;border-radius:5px;padding:3px;display:inline-flex;align-items:center;line-height:0;box-shadow:none !important}.pz-ic svg *{fill:currentColor !important}.pz-ic:hover{opacity:1;background:rgba(255,255,255,.12)}#to-panel .pz-copied,#to-panel .pz-copied *{color:#39b36a !important;stroke:#39b36a !important;opacity:1 !important}';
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

  const body = panel.querySelector('.body');

  const draw = () => {
    // badges + rings positioned to the current scroll + element box
    layer.replaceChildren();
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    const pts = [];
    steps.forEach((st) => {
      const r = st.el.getBoundingClientRect();
      const bx = r.left + window.scrollX,
        by = r.top + window.scrollY;
      const ring = document.createElement('div');
      ring.className = 'to-ring' + (st.novis ? ' novis' : '');
      ring.style.cssText += `left:${bx - 2}px;top:${by - 2}px;width:${r.width + 4}px;height:${r.height + 4}px;position:absolute`;
      layer.appendChild(ring);
      const badge = document.createElement('div');
      badge.className = 'to-badge' + (st.novis || st.loop || st.trap ? ' warn' : '');
      badge.textContent = st.trap ? st.n + '⚠' : st.loop ? st.n + '↺' : st.n;
      badge.style.cssText += `left:${bx - 8}px;top:${by - 12}px;position:absolute`;
      layer.appendChild(badge);
      pts.push({ x: r.left + r.width / 2 + window.scrollX, y: r.top + r.height / 2 + window.scrollY });
    });
    // lines in fixed svg use viewport coords; convert
    for (let i = 1; i < pts.length; i++) {
      const line = document.createElementNS(svgNS, 'line');
      line.setAttribute('x1', pts[i - 1].x - window.scrollX);
      line.setAttribute('y1', pts[i - 1].y - window.scrollY);
      line.setAttribute('x2', pts[i].x - window.scrollX);
      line.setAttribute('y2', pts[i].y - window.scrollY);
      svg.appendChild(line);
    }
  };

  const render = (st) => {
    const flagLoop = st?.loop;
    const flagVis = st?.novis;
    body.innerHTML = ''; // moving focus clears any live trap warning
    if (!st) {
      body.innerHTML = '<div class="muted">Click the page, then press Tab to walk the order. Press R to restart.</div>';
      return;
    }
    const cur = document.createElement('div');
    cur.className = 'cur';
    cur.textContent = st.n + '. ' + (st.name || '(no accessible name)');
    const sub = document.createElement('div');
    sub.className = 'sub';
    sub.textContent = roleOf(st.el) + (st.tabindexPos ? ' · tabindex=' + st.tabindexPos : '');
    body.append(cur, sub);
    if (flagVis) {
      const f = document.createElement('div');
      f.className = 'flag';
      f.textContent = 'No visible focus on this element (2.4.7).';
      body.appendChild(f);
    }
    if (flagLoop) {
      const f = document.createElement('div');
      f.className = 'flag loop';
      f.textContent = 'Tab returned to step ' + seen.get(st.el) + '. It has gone all the way round.';
      body.appendChild(f);
    }
    const hint = document.createElement('div');
    hint.className = 'hint';
    hint.textContent = steps.length + ' stops so far. Keep pressing Tab, or press R to restart.';
    body.appendChild(hint);
  };

  const onFocus = (e) => {
    const el = e.target;
    if (!el || el === document.body || panel.contains(el)) return;
    if (!el.matches?.(SEL)) {
      /* still record focusable custom */
    }
    const novis = !focusVisibleOn(el);
    const tabindexPos = (() => {
      const t = el.getAttribute('tabindex');
      return t && +t > 0 ? +t : 0;
    })();
    let loop = false;
    if (seen.has(el)) {
      loop = !warnedLoop;
      warnedLoop = true;
    }
    n += 1;
    const st = { el, n, name: nameOf(el), novis, tabindexPos, loop };
    if (!seen.has(el)) seen.set(el, n);
    if (!firstEl) firstEl = el;
    steps.push(st);
    draw();
    render(st);
    // keep the focused element in view
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };
  // Detect a Tab that does not move focus at all (focus stuck = keyboard trap)
  const onKey = (e) => {
    if (e.key !== 'Tab') return;
    const before = document.activeElement;
    setTimeout(() => {
      const after = document.activeElement;
      if (after === before && before && before !== document.body && !panel.contains(before)) {
        // focus did not move despite Tab
        if (steps.length) {
          const last = steps[steps.length - 1];
          last.trap = true;
          draw();
        }
        const f = document.createElement('div');
        f.className = 'flag loop';
        f.textContent = 'Tab did not move the focus off this element. The keyboard may be trapped here (2.1.2).';
        const existing = body.querySelector('.flag.trap-live');
        if (existing) existing.remove();
        f.classList.add('trap-live');
        body.appendChild(f);
      }
    }, 0);
  };
  document.addEventListener('keydown', onKey, true);
  document.addEventListener('focusin', onFocus, true);
  window.addEventListener('scroll', draw, true);
  window.addEventListener('resize', draw);

  const restart = () => {
    steps.length = 0;
    seen.clear();
    n = 0;
    firstEl = null;
    warnedLoop = false;
    draw();
    render(null);
  };
  const typingInField = (el) => el?.matches?.('input,textarea,select,[contenteditable="true"]');
  const onRestartKey = (e) => {
    if (
      (e.key === 'r' || e.key === 'R') &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      !typingInField(document.activeElement)
    ) {
      e.preventDefault();
      restart();
    }
  };
  document.addEventListener('keydown', onRestartKey, true);
  panel.querySelector('[data-a="restart"]').addEventListener('click', restart);
  panel.querySelector('[data-a="clear"]').addEventListener('click', () => window.__toClear());

  window.__toClear = () => {
    document.removeEventListener('focusin', onFocus, true);
    document.removeEventListener('keydown', onKey, true);
    document.removeEventListener('keydown', onRestartKey, true);
    window.removeEventListener('scroll', draw, true);
    window.removeEventListener('resize', draw);
    document.getElementById('to-svg')?.remove();
    document.getElementById('to-layer')?.remove();
    document.getElementById('to-panel')?.remove();
    document.getElementById('to-style')?.remove();
    delete window.__toClear;
  };
  console.log('Focus order: click the page, then press Tab to walk the keyboard order. Press R to restart.');
})();
