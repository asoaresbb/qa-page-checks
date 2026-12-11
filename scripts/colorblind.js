/*
 * Colour & contrast for web pages: colour-blindness simulation + contrast under CVD (WCAG 2.2 / APCA)
 * Version 1.0, 29 November 2026
 *
 * Shows the page as someone with each type of colour-vision deficiency sees it, using the
 * Machado, Oliveira & Fernandes (2009) matrices — the same model Chrome's DevTools uses.
 * A severity slider covers the common "anomalous" cases (reduced colour), not only the total ones.
 * "Find problems" highlights where two colours that are distinct for normal vision become hard to
 * tell apart under the chosen type — that is where meaning carried by colour alone is lost.
 *
 * How to use: install the QA Page Checks extension, open any page, click the
 * extension icon and pick this check. (You can also paste this whole script into the
 * browser console, F12 or Cmd+Option+I on a Mac, and press Enter.) Pick a type, drag the severity, or press "Find problems".
 */
(() => {
  if (window.__cbClear) window.__cbClear();
  // close any other QA panel that is open, like the other scripts do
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
  ].forEach((f) => {
    if (window[f])
      try {
        window[f]();
      } catch {}
  });

  // Machado et al. (2009) matrices at severity 1.0 for the three dichromacies.
  const M = {
    protan: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
    deutan: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881],
    tritan: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039],
  };
  const IDENT = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
  const TYPES = [
    { id: 'normal', label: 'Normal vision' },
    { id: 'deutan', label: 'Deuteranopia (green-weak) · ~6% of men' },
    { id: 'protan', label: 'Protanopia (red-weak)' },
    { id: 'tritan', label: 'Tritanopia (blue-weak) · rare' },
    { id: 'achroma', label: 'Achromatopsia (no colour) · very rare' },
  ];

  let type = 'deutan',
    severity = 1;

  // ---------- SVG colour-matrix filter applied to the whole page ----------
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('id', 'cb-filter');
  svg.style.cssText = 'position:absolute;width:0;height:0';
  const filter = document.createElementNS(ns, 'filter');
  filter.setAttribute('id', 'cb-matrix');
  const cm = document.createElementNS(ns, 'feColorMatrix');
  cm.setAttribute('type', 'matrix');
  filter.appendChild(cm);
  svg.appendChild(filter);
  document.body.appendChild(svg);

  const matrixFor = (t, sev) => {
    if (t === 'normal') return IDENT;
    if (t === 'achroma') {
      const g = [0.299, 0.587, 0.114, 0.299, 0.587, 0.114, 0.299, 0.587, 0.114];
      return mix(IDENT, g, sev);
    }
    return mix(IDENT, M[t], sev);
  };
  const to20 = (m) => [m[0], m[1], m[2], 0, 0, m[3], m[4], m[5], 0, 0, m[6], m[7], m[8], 0, 0, 0, 0, 0, 1, 0].join(' ');

  // Apply the colour-vision filter to the page content, but NOT to our own panel.
  // A filter on <html> would also filter the panel (a child can't escape a parent's filter),
  // so instead we filter each top-level child of <body> except the panel and our SVG.
  const FILTERED = [];
  const applyFilter = () => {
    cm.setAttribute('values', to20(matrixFor(type, severity)));
    const on = type !== 'normal';
    // clear previous marks
    FILTERED.forEach((el) => {
      el.style.filter = el.__cbPrevFilter || '';
    });
    FILTERED.length = 0;
    if (!on) return;
    [].forEach.call(document.body.children, (el) => {
      if (el === panel || el.id === 'cb-filter' || el.id === 'cb-panel') return;
      el.__cbPrevFilter = el.style.filter || '';
      el.style.filter = (el.__cbPrevFilter ? el.__cbPrevFilter + ' ' : '') + 'url(#cb-matrix)';
      FILTERED.push(el);
    });
  };
  const counter = () => {}; // panel is never inside the filtered set, nothing to counter

  // ---------- problem finder: compare normal vs simulated, flag low-difference colour pairs ----------
  const simRGB = (r, g, b, m) => {
    const R = r / 255,
      G = g / 255,
      B = b / 255;
    return [
      Math.max(0, Math.min(255, Math.round((m[0] * R + m[1] * G + m[2] * B) * 255))),
      Math.max(0, Math.min(255, Math.round((m[3] * R + m[4] * G + m[5] * B) * 255))),
      Math.max(0, Math.min(255, Math.round((m[6] * R + m[7] * G + m[8] * B) * 255))),
    ];
  };
  const parseColor = (s) => {
    const m = s.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(',').map(parseFloat);
    return p.length >= 3 ? p : null;
  };

  // WCAG 2.x contrast ratio (1.0 to 21.0). Thresholds: 4.5 normal text, 3.0 large/bold.
  const relLum = (c) => {
    const f = (v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
  };
  const wcagRatio = (fg, bg) => {
    const L1 = relLum(fg),
      L2 = relLum(bg);
    const hi = Math.max(L1, L2),
      lo = Math.min(L1, L2);
    return (hi + 0.05) / (lo + 0.05);
  };
  // APCA (WCAG 3 draft) perceptual lightness contrast Lc. Simplified reference implementation.
  const apcaLc = (text, bg) => {
    const Y = (c) => {
      const s = (v) => (v / 255) ** 2.4;
      return 0.2126729 * s(c[0]) + 0.7151522 * s(c[1]) + 0.072175 * s(c[2]);
    };
    let Ytxt = Y(text),
      Ybg = Y(bg);
    const blkClip = 0.022;
    // biome-ignore lint/suspicious/noApproximativeNumericConstant: APCA spec constant, not Math.SQRT2
    const blkExp = 1.414;
    const clamp = (y) => (y >= blkClip ? y : y + (blkClip - y) ** blkExp);
    Ytxt = clamp(Ytxt);
    Ybg = clamp(Ybg);
    let Lc;
    if (Ybg > Ytxt) {
      Lc = (Ybg ** 0.56 - Ytxt ** 0.57) * 1.14;
      Lc = Lc < 0.001 ? 0 : Lc - 0.027;
    } else {
      Lc = (Ybg ** 0.65 - Ytxt ** 0.62) * 1.14;
      Lc = Lc > -0.001 ? 0 : Lc + 0.027;
    }
    return Math.abs(Lc) * 100;
  };

  let flagged = [];
  let model = 'wcag'; // 'wcag' (2.2 ratio) or 'apca' (3.0 Lc)
  const isLargeText = (cs) => {
    const px = parseFloat(cs.fontSize) || 16;
    const bold = (parseInt(cs.fontWeight, 10) || 400) >= 700;
    return px >= 24 || (bold && px >= 18.66);
  };
  const findProblems = () => {
    clearFlags();
    const mtx = matrixFor(type, severity === 0 ? 1 : severity); // identity when type==='normal', so colours are measured as-is
    const els = document.body.querySelectorAll('*');
    let failed = 0,
      worseThanNormal = 0;
    els.forEach((el) => {
      if (el.closest('#cb-panel') || el.closest('#cb-filter')) return;
      // direct text only
      const txt = [].filter
        .call(el.childNodes, (n) => n.nodeType === 3 && n.textContent.trim())
        .map((n) => n.textContent)
        .join('')
        .trim();
      if (!txt) return;
      const r = el.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) return;
      const cs = getComputedStyle(el);
      const fg = parseColor(cs.color);
      if (!fg) return;
      // walk up for the first opaque background, INCLUDING body and html (dark themes set it there)
      let bg = null,
        p = el;
      while (p) {
        const pcs = getComputedStyle(p);
        const raw = pcs.backgroundColor;
        const pc = parseColor(raw);
        // treat fully-transparent as "keep looking"; an alpha>0 colour counts
        if (pc && raw !== 'rgba(0, 0, 0, 0)' && raw !== 'transparent') {
          const a = pc.length > 3 ? pc[3] : 1;
          if (a >= 0.5) {
            bg = [pc[0], pc[1], pc[2]];
            break;
          }
        }
        if (p === document.documentElement) break;
        p = p.parentElement || document.body || document.documentElement;
        if (p === el) break;
      }
      // last resort: use the page's own effective background, not a blind white guess
      if (!bg) {
        const bodyBg = parseColor(getComputedStyle(document.body).backgroundColor);
        const htmlBg = parseColor(getComputedStyle(document.documentElement).backgroundColor);
        bg = bodyBg && bodyBg[0] !== undefined ? bodyBg : htmlBg || [255, 255, 255];
        bg = [bg[0], bg[1], bg[2]];
      }
      const large = isLargeText(cs);
      // contrast as a colour-blind viewer sees it: simulate both colours first
      const sfg = simRGB(fg[0], fg[1], fg[2], mtx),
        sbg = simRGB(bg[0], bg[1], bg[2], mtx);
      let fail, detail;
      if (model === 'wcag') {
        const rNorm = wcagRatio(fg, bg),
          rSim = wcagRatio(sfg, sbg);
        const min = large ? 3 : 4.5;
        fail = rSim < min;
        if (fail)
          detail =
            type === 'normal'
              ? rSim.toFixed(2) + ':1 (needs ' + min + ':1)'
              : rSim.toFixed(2) +
                ':1 under ' +
                typeLabel() +
                (rNorm >= min ? ' (passes ' + rNorm.toFixed(2) + ':1 in normal vision)' : '');
        if (rNorm >= min && rSim < min) worseThanNormal++;
      } else {
        const lcNorm = apcaLc(fg, bg),
          lcSim = apcaLc(sfg, sbg);
        const min = large ? 45 : 60; // APCA bronze-ish guidance for body vs large
        fail = lcSim < min;
        if (fail)
          detail =
            type === 'normal'
              ? 'Lc ' + lcSim.toFixed(0) + ' (needs ' + min + ')'
              : 'Lc ' +
                lcSim.toFixed(0) +
                ' under ' +
                typeLabel() +
                (lcNorm >= min ? ' (Lc ' + lcNorm.toFixed(0) + ' in normal vision)' : '');
        if (lcNorm >= min && lcSim < min) worseThanNormal++;
      }
      if (fail) {
        el.classList.add('cb-flag');
        el.setAttribute('data-cb', detail);
        flagged.push(el);
        failed++;
      }
    });
    const modelName = model === 'wcag' ? 'WCAG 2.2 (4.5:1 / 3:1 large)' : 'APCA Lc (WCAG 3.0 draft)';
    const underType = type === 'normal' ? '' : ' under ' + typeLabel();
    say(
      failed
        ? failed +
            ' text element(s) fall below the contrast minimum' +
            underType +
            ', by ' +
            modelName +
            (worseThanNormal ? '. ' + worseThanNormal + ' of them pass for normal vision but fail here' : '') +
            '.'
        : 'No text fails the contrast minimum' + underType + ' (' + modelName + ').',
    );
  };
  const clearFlags = () => {
    flagged.forEach((e) => e.classList.remove('cb-flag'));
    flagged = [];
  };
  const typeLabel = () => TYPES.find((t) => t.id === type)?.label.split(' (')[0];

  // ---------- panel ----------
  const style = document.createElement('style');
  style.id = 'cb-style';
  style.textContent = `
    .cb-flag{outline:3px dashed #c2362b !important;outline-offset:2px}
    .pz-ic{cursor:pointer;border:0 !important;background:none !important;color:inherit;opacity:.75;border-radius:5px;padding:3px;display:inline-flex;align-items:center;line-height:0;box-shadow:none !important}.pz-ic svg *{fill:currentColor !important}.pz-ic:hover{opacity:1;background:rgba(255,255,255,.12)}
    #cb-panel{position:fixed;right:12px;bottom:12px;z-index:2147483647;width:360px;background:#2c2c2c;color:#f2f2f4;border:1px solid #454545;border-radius:8px;box-shadow:0 4px 18px rgba(0,0,0,.4);font:13px/1.45 system-ui,sans-serif}
    #cb-panel header{display:flex;gap:6px;justify-content:space-between;align-items:center;padding:8px 10px;border-bottom:1px solid #3a3a3a;background:#2c2c2c}
    #cb-panel .body{padding:12px}
    #cb-panel label.f{display:block;margin:0 0 10px}
    #cb-panel select,#cb-panel input[type=range]{width:100%}
    #cb-panel select{background:#383838;color:#f2f2f4;border:1px solid #4a4a4a;border-radius:6px;padding:6px}
    #cb-panel .sev{display:flex;align-items:center;gap:8px;margin-top:6px}
    #cb-panel .sev output{min-width:38px;text-align:right;color:#bdbdbd}
    #cb-panel .acts{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}
    #cb-panel button{cursor:pointer;border:1px solid #4a4a4a;background:#383838;color:#f2f2f4;border-radius:6px;padding:6px 11px;font:inherit}
    #cb-panel button.primary{background:#1f4fd1;border-color:#1f4fd1;color:#fff}
    #cb-panel .hint{color:#aaa;margin-top:10px;font-size:12px}
    #cb-panel .status{color:#e3b250;margin-top:8px;min-height:1.2em;font-size:12px}`;
  document.head.appendChild(style);

  const panel = document.createElement('div');
  panel.id = 'cb-panel';
  panel.innerHTML =
    '<header><strong>Colour &amp; contrast</strong><button type="button" data-a="clear">Close</button></header><div class="body"></div>';
  const body = panel.querySelector('.body');
  const sel = document.createElement('select');
  TYPES.forEach((t) => {
    const o = document.createElement('option');
    o.value = t.id;
    o.textContent = t.label;
    sel.appendChild(o);
  });
  sel.value = type;
  const sevWrap = document.createElement('div');
  sevWrap.className = 'sev';
  const sev = document.createElement('input');
  sev.type = 'range';
  sev.min = '0';
  sev.max = '100';
  sev.value = '100';
  const sevOut = document.createElement('output');
  sevOut.textContent = '100%';
  sevWrap.append(sev, sevOut);
  const statusEl = document.createElement('div');
  statusEl.className = 'status';
  statusEl.setAttribute('role', 'status');
  const wcagBtn = document.createElement('button');
  wcagBtn.type = 'button';
  wcagBtn.className = 'primary';
  wcagBtn.textContent = 'Check contrast · WCAG 2.2';
  const apcaBtn = document.createElement('button');
  apcaBtn.type = 'button';
  apcaBtn.textContent = 'APCA (WCAG 3.0)';
  const resetBtn = document.createElement('button');
  resetBtn.type = 'button';
  resetBtn.textContent = 'Clear';
  const acts = document.createElement('div');
  acts.className = 'acts';
  acts.append(wcagBtn, apcaBtn, resetBtn);

  body.append(Object.assign(document.createElement('label'), { className: 'f' }));
  const lab = body.querySelector('label.f');
  lab.textContent = 'Type';
  lab.appendChild(sel);
  const lab2 = document.createElement('label');
  lab2.className = 'f';
  lab2.textContent = 'Severity';
  lab2.appendChild(sevWrap);
  body.append(
    lab2,
    acts,
    statusEl,
    Object.assign(document.createElement('div'), {
      className: 'hint',
      textContent:
        'Matrices: Machado, Oliveira & Fernandes (2009). This is a simulation to guide the eye, not a medical model. The real test is whether meaning is ever carried by colour alone (WCAG 1.4.1).',
    }),
  );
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
    // icon button style (works light & dark)
    var st = document.createElement('style');
    st.textContent =
      '.pz-ic{cursor:pointer;border:0;background:none;color:inherit;opacity:.75;border-radius:5px;padding:3px;display:inline-flex;align-items:center;line-height:0}.pz-ic svg *{fill:currentColor !important}.pz-ic:hover{opacity:1;background:rgba(127,127,127,.18)}';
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

  const say = (t) => {
    statusEl.textContent = t;
  };

  sel.addEventListener('change', () => {
    type = sel.value;
    applyFilter();
    counter();
    clearFlags();
    say('');
  });
  sev.addEventListener('input', () => {
    severity = +sev.value / 100;
    sevOut.textContent = sev.value + '%';
    applyFilter();
    counter();
  });
  wcagBtn.addEventListener('click', () => {
    model = 'wcag';
    findProblems();
  });
  apcaBtn.addEventListener('click', () => {
    model = 'apca';
    findProblems();
  });
  resetBtn.addEventListener('click', () => {
    clearFlags();
    say('');
  });
  panel.querySelector('[data-a="clear"]').addEventListener('click', () => window.__cbClear());

  applyFilter();
  counter();

  window.__cbClear = () => {
    FILTERED.forEach((el) => {
      el.style.filter = el.__cbPrevFilter || '';
    });
    FILTERED.length = 0;
    document.documentElement.style.filter = '';
    clearFlags();
    document.getElementById('cb-panel')?.remove();
    document.getElementById('cb-filter')?.remove();
    document.getElementById('cb-style')?.remove();
    delete window.__cbClear;
  };
  console.log('Colour & contrast: pick a type, adjust severity, or Find problems.');
})();
