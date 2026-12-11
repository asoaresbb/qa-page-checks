/*
 * Landmarks and headings for web pages, WCAG 1.3.1 / 2.4.1 / 2.4.6
 * Version 1.0, 28 November 2026
 *
 * Shows the page the way a screen reader sees its shape: the landmark regions (header, nav, main,
 * aside, footer and ARIA roles) outlined on the page, and the heading outline (H1, H2, H3…) as an
 * indented list in the panel. It flags a missing or duplicated main, a missing or duplicated H1,
 * heading levels that skip, and same-type regions with no name to tell them apart.
 *
 * How to use: install the QA Page Checks extension, open any page, click the
 * extension icon and pick this check. (You can also paste this whole script into the
 * browser console, F12 or Cmd+Option+I on a Mac, and press Enter.) Click a heading in the panel to jump to it.
 */
(() => {
  if (window.__lmClear) window.__lmClear();
  const OWN = '__lmClear';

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

  const ROLE_OF = (el) => {
    const r = el.getAttribute('role');
    if (r) return r;
    const t = el.tagName.toLowerCase();
    if (t === 'header') return el.closest('main,article,section,aside,nav') ? 'banner?' : 'banner';
    if (t === 'footer') return el.closest('main,article,section,aside,nav') ? 'contentinfo?' : 'contentinfo';
    if (t === 'nav') return 'navigation';
    if (t === 'main') return 'main';
    if (t === 'aside') return 'complementary';
    if (t === 'form') return el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') ? 'form' : '';
    if (t === 'section') return el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') ? 'region' : '';
    if (t === 'search') return 'search';
    return '';
  };
  const LANDMARK_ROLES = new Set([
    'banner',
    'navigation',
    'main',
    'complementary',
    'contentinfo',
    'form',
    'region',
    'search',
    'banner?',
    'contentinfo?',
  ]);
  const accName = (el) => {
    const l = el.getAttribute('aria-label');
    if (l?.trim()) return l.trim();
    const lb = el.getAttribute('aria-labelledby');
    if (lb) {
      const t = lb
        .split(/\s+/)
        .map((id) => document.getElementById(id)?.textContent || '')
        .join(' ')
        .trim();
      if (t) return t;
    }
    return '';
  };
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none';
  };

  // collect landmarks
  const nodes = [...document.querySelectorAll('header,footer,nav,main,aside,form,section,search,[role]')];
  const marks = [];
  nodes.forEach((el) => {
    let role = ROLE_OF(el);
    if (!role) return;
    const uncertain = role.endsWith('?');
    role = role.replace('?', '');
    if (!LANDMARK_ROLES.has(role) && !LANDMARK_ROLES.has(role + '?')) return;
    if (!visible(el)) return;
    marks.push({ el, role, name: accName(el), uncertain });
  });

  // headings
  const heads = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6,[role="heading"]')].filter(visible).map((el) => {
    const lvl = el.tagName[0] === 'H' ? +el.tagName[1] : parseInt(el.getAttribute('aria-level'), 10) || 2;
    return { el, lvl, text: (el.textContent || '').trim() };
  });

  // flags
  const flags = [];
  const mains = marks.filter((m) => m.role === 'main');
  if (!mains.length)
    flags.push('No main landmark. Wrap the primary content in <main> so a screen reader can jump to it.');
  else if (mains.length > 1) flags.push(mains.length + ' main landmarks. A page should have exactly one.');
  const h1s = heads.filter((h) => h.lvl === 1);
  if (heads.length && !h1s.length) flags.push('No H1. Give the page one top-level heading.');
  else if (h1s.length > 1) flags.push(h1s.length + ' H1 headings. Usually a page has a single H1.');
  let last = 0;
  heads.forEach((h) => {
    if (last && h.lvl > last + 1)
      flags.push('Heading jumps from H' + last + ' to H' + h.lvl + ' (“' + (h.text.slice(0, 30) || 'empty') + '”).');
    last = h.lvl;
  });
  heads.forEach((h) => {
    if (!h.text) flags.push('An empty heading (H' + h.lvl + ') structures nothing.');
  });
  // duplicate same-type landmarks without distinct names
  const byRole = {};
  marks.forEach((m) => {
    byRole[m.role] ??= [];
    byRole[m.role].push(m);
  });
  Object.entries(byRole).forEach(([role, list]) => {
    if (list.length > 1) {
      const named = list.filter((m) => m.name).length;
      if (named < list.length)
        flags.push(list.length + ' “' + role + '” regions; give each an aria-label so they can be told apart.');
    }
  });

  // ---------- overlay ----------
  const PALETTE = {
    banner: '#1f4fd1',
    navigation: '#0e8a6b',
    main: '#8e2fd0',
    complementary: '#a86a00',
    contentinfo: '#2b6cb0',
    form: '#b0338a',
    region: '#527a00',
    search: '#c2362b',
  };
  const style = document.createElement('style');
  style.id = 'lm-style';
  style.textContent = `
    .lm-box{position:absolute;z-index:2147483640;pointer-events:none;border:2px dashed rgba(0,0,0,.35);border-radius:4px}
    .lm-tag{position:absolute;z-index:2147483641;pointer-events:none;font:700 11px/1.5 system-ui,sans-serif;color:#fff;padding:1px 7px;border-radius:0 0 5px 0;white-space:nowrap}
    #lm-panel{position:fixed;right:12px;bottom:12px;z-index:2147483647;width:340px;max-height:80vh;overflow:auto;background:#fff;color:#222;border:1px solid #ccc;border-radius:8px;box-shadow:0 4px 18px rgba(0,0,0,.25);font:13px/1.45 system-ui,sans-serif}
    #lm-panel header{display:flex;gap:6px;justify-content:space-between;align-items:center;padding:8px 10px;border-bottom:1px solid #eee;position:sticky;top:0;background:#fff}
    #lm-panel button{cursor:pointer;border:1px solid #bbb;background:#f6f6f6;border-radius:4px;padding:3px 9px;font:inherit;color:#222}
    #lm-panel h4{margin:12px 10px 4px;font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:#555}
    #lm-panel ul{list-style:none;margin:0;padding:2px 10px 8px}
    #lm-panel .lm-li{display:flex;gap:8px;align-items:center;padding:4px 0}
    #lm-panel .swatch{width:12px;height:12px;border-radius:3px;flex:none}
    #lm-panel .role{font-weight:600}
    #lm-panel .nm{color:#555}
    #lm-panel .hd{cursor:pointer;padding:3px 0;border-radius:4px}
    #lm-panel .hd:hover{background:#f3f3f3}
    #lm-panel .flag{margin:6px 10px;padding:6px 8px;border-radius:6px;background:#fbeee0;color:#8a4b00}
    #lm-panel .ok{margin:6px 10px;color:#1b7a4a}
    @media (prefers-color-scheme: dark) {
      #lm-panel{background:#2c2c2c !important;color:#e6edf1 !important;border-color:#454545 !important}
      #lm-panel *{border-color:#3a3a3a}
      #lm-panel header{background:#2c2c2c !important;border-bottom-color:#3a3a3a !important}
      #lm-panel strong,#lm-panel b,#lm-panel .cur,#lm-panel li,#lm-panel label,#lm-panel td,#lm-panel th,#lm-panel p,#lm-panel div,#lm-panel span{color:#e6edf1}
      #lm-panel h4,#lm-panel .meta,#lm-panel .sub,#lm-panel .hint,#lm-panel .nm,#lm-panel .muted,#lm-panel .res .n{color:#9fb0bc !important}
      #lm-panel .meta b,#lm-panel .cur,#lm-panel li b{color:#e6edf1 !important}
      #lm-panel button{background:#383838 !important;border-color:#3a4854 !important;color:#e6edf1 !important}
      #lm-panel li:hover,#lm-panel .hd:hover{background:#222c35 !important}
      #lm-panel pre,#lm-panel code{background:#232323 !important;color:#e6edf1 !important}
      #lm-panel .modes button[aria-pressed="true"]{background:#1f4fd1 !important;border-color:#1f4fd1 !important;color:#fff !important}
      #lm-panel .spoken{background:#2a2440 !important;color:#cdbdf2 !important}
      #lm-panel .flag{background:#3a2a15 !important;color:#e3b250 !important}
      #lm-panel .flag.loop,#lm-panel .flag.trap-live,#lm-panel .flag.clip{background:#3a1f1c !important;color:#f27f73 !important}
      #lm-panel .ok{color:#62cc93 !important}
      #lm-panel .sc a,#lm-panel a{color:#86a6ff !important}
    }
  `;
  document.head.appendChild(style);
  const layer = document.createElement('div');
  layer.id = 'lm-layer';
  layer.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:2147483640';
  document.body.appendChild(layer);

  const paint = () => {
    layer.replaceChildren();
    marks.forEach((m) => {
      const r = m.el.getBoundingClientRect();
      const col = PALETTE[m.role] || '#555';
      const box = document.createElement('div');
      box.className = 'lm-box';
      box.style.cssText += `left:${r.left + scrollX}px;top:${r.top + scrollY}px;width:${r.width}px;height:${r.height}px;border-color:${col}`;
      const tag = document.createElement('div');
      tag.className = 'lm-tag';
      tag.style.cssText += `left:${r.left + scrollX}px;top:${r.top + scrollY}px;background:${col}`;
      tag.textContent = m.role + (m.uncertain ? '?' : '') + (m.name ? ' · ' + m.name : '');
      layer.append(box, tag);
    });
  };
  paint();
  addEventListener('scroll', paint, true);
  addEventListener('resize', paint);

  // ---------- panel ----------
  const panel = document.createElement('div');
  panel.id = 'lm-panel';
  panel.innerHTML =
    '<header><strong>Landmarks & headings</strong><button type="button" data-a="clear">Close</button></header>';
  const addH = (t) => {
    const h = document.createElement('h4');
    h.textContent = t;
    panel.appendChild(h);
  };
  if (flags.length) {
    addH('To look at (' + flags.length + ')');
    flags.forEach((f) => {
      const d = document.createElement('div');
      d.className = 'flag';
      d.textContent = f;
      panel.appendChild(d);
    });
  } else {
    const d = document.createElement('div');
    d.className = 'ok';
    d.textContent = 'No structural problems found. Still confirm the order makes sense.';
    panel.appendChild(d);
  }

  addH('Landmarks (' + marks.length + ')');
  const ul = document.createElement('ul');
  if (!marks.length)
    ul.appendChild(Object.assign(document.createElement('li'), { textContent: 'No landmark regions found.' }));
  marks.forEach((m) => {
    const li = document.createElement('li');
    li.className = 'lm-li';
    const sw = document.createElement('span');
    sw.className = 'swatch';
    sw.style.background = PALETTE[m.role] || '#555';
    const txt = document.createElement('span');
    txt.innerHTML =
      '<span class="role">' +
      m.role +
      (m.uncertain ? '?' : '') +
      '</span>' +
      (m.name ? ' <span class="nm">· ' + m.name.replace(/</g, '&lt;') + '</span>' : '');
    li.append(sw, txt);
    ul.appendChild(li);
  });
  panel.appendChild(ul);

  addH('Headings (' + heads.length + ')');
  const hul = document.createElement('ul');
  if (!heads.length)
    hul.appendChild(Object.assign(document.createElement('li'), { textContent: 'No headings found.' }));
  heads.forEach((h) => {
    const li = document.createElement('li');
    li.className = 'hd';
    li.style.paddingLeft = (h.lvl - 1) * 14 + 'px';
    li.textContent = 'H' + h.lvl + '  ' + (h.text || '(empty)');
    li.addEventListener('click', () => {
      h.el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const o = h.el.style.outline;
      h.el.style.outline = '3px solid #8e2fd0';
      setTimeout(() => {
        h.el.style.outline = o;
      }, 1500);
    });
    hul.appendChild(li);
  });
  panel.appendChild(hul);
  panel.querySelector('[data-a="clear"]').addEventListener('click', () => window.__lmClear());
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
      '.pz-ic{cursor:pointer;border:0 !important;background:none !important;color:inherit;opacity:.75;border-radius:5px;padding:3px;display:inline-flex;align-items:center;line-height:0;box-shadow:none !important}.pz-ic svg *{fill:currentColor !important}.pz-ic:hover{opacity:1;background:rgba(255,255,255,.12)}#lm-panel .pz-copied,#lm-panel .pz-copied *{color:#39b36a !important;stroke:#39b36a !important;opacity:1 !important}';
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

  window.__lmClear = () => {
    removeEventListener('scroll', paint, true);
    removeEventListener('resize', paint);
    document.getElementById('lm-layer')?.remove();
    document.getElementById('lm-panel')?.remove();
    document.getElementById('lm-style')?.remove();
    delete window.__lmClear;
  };
  console.log(
    'Landmarks & headings: ' +
      marks.length +
      ' landmarks, ' +
      heads.length +
      ' headings, ' +
      flags.length +
      ' to look at.',
  );
})();
