/*
 * Screen reader preview for web pages, WCAG 4.1.2 / 2.4.4 / 1.1.1
 * Version 1.1, 1 December 2026: flags an aria-label that looks like a code key
 *
 * Point at an element (hover, or Tab to it) and see what a screen reader would announce:
 * its name, its role, and its state. It is an approximation, not a real screen reader, but it
 * catches the common problems fast: controls with no name, links that all read the same, images
 * with no alt, and inputs whose label is only a placeholder.
 *
 * How to use: install the QA Page Checks extension, open any page, click the
 * extension icon and pick this check. (You can also paste this whole script into the
 * browser console, F12 or Cmd+Option+I on a Mac, and press Enter.) Move the mouse over the page, or press Tab. Press Esc or Close to stop.
 */
(() => {
  if (window.__srClear) window.__srClear();
  const OWN = '__srClear';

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

  const ROLE = (el) => {
    const r = el.getAttribute('role');
    if (r) return r;
    const t = el.tagName.toLowerCase();
    const map = {
      a: el.hasAttribute('href') ? 'link' : '',
      button: 'button',
      nav: 'navigation',
      main: 'main',
      header: 'banner',
      footer: 'contentinfo',
      aside: 'complementary',
      h1: 'heading',
      h2: 'heading',
      h3: 'heading',
      h4: 'heading',
      h5: 'heading',
      h6: 'heading',
      img: 'image',
      ul: 'list',
      ol: 'list',
      li: 'list item',
      table: 'table',
      select: 'combo box',
      textarea: 'edit text',
    };
    if (t === 'input') {
      const ty = (el.getAttribute('type') || 'text').toLowerCase();
      return (
        {
          checkbox: 'checkbox',
          radio: 'radio button',
          button: 'button',
          submit: 'button',
          reset: 'button',
          range: 'slider',
          search: 'search box',
          email: 'edit text',
          password: 'edit text',
          tel: 'edit text',
          url: 'edit text',
          number: 'spin button',
        }[ty] || 'edit text'
      );
    }
    return map[t] || '';
  };
  const labelFor = (el) => {
    const id = el.getAttribute('id');
    if (id) {
      const l = document.querySelector('label[for="' + CSS.escape(id) + '"]');
      if (l?.textContent.trim()) return l.textContent.trim();
    }
    const lc = el.closest('label');
    if (lc) {
      const clone = lc.cloneNode(true);
      clone.querySelectorAll('input,select,textarea').forEach((n) => n.remove());
      const t = clone.textContent.trim();
      if (t) return t;
    }
    return '';
  };
  const NAME = (el) => {
    const al = el.getAttribute('aria-label');
    if (al?.trim()) return { name: al.trim(), src: 'aria-label' };
    const lb = el.getAttribute('aria-labelledby');
    if (lb) {
      const t = lb
        .split(/\s+/)
        .map((id) => document.getElementById(id)?.textContent || '')
        .join(' ')
        .trim();
      if (t) return { name: t, src: 'aria-labelledby' };
    }
    const lf = labelFor(el);
    if (lf) return { name: lf, src: 'label' };
    if (el.tagName === 'IMG') {
      const a = el.getAttribute('alt');
      if (a === '') return { name: '', src: 'alt="" (decorative)' };
      if (a) return { name: a.trim(), src: 'alt' };
      return { name: '', src: 'no alt' };
    }
    if (el.tagName === 'INPUT') {
      const v = el.getAttribute('value');
      const ty = (el.getAttribute('type') || '').toLowerCase();
      if ((ty === 'button' || ty === 'submit' || ty === 'reset') && v) return { name: v, src: 'value' };
    }
    const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (txt) return { name: txt.slice(0, 80), src: 'text' };
    if (el.getAttribute('title')) return { name: el.getAttribute('title'), src: 'title' };
    if (el.getAttribute('placeholder')) return { name: el.getAttribute('placeholder'), src: 'placeholder only' };
    return { name: '', src: 'none' };
  };
  const STATE = (el) => {
    const s = [];
    if (el.matches(':disabled') || el.getAttribute('aria-disabled') === 'true') s.push('dimmed');
    if (el.getAttribute('aria-expanded') === 'true') s.push('expanded');
    if (el.getAttribute('aria-expanded') === 'false') s.push('collapsed');
    if (el.checked || el.getAttribute('aria-checked') === 'true') s.push('checked');
    if (el.type === 'checkbox' && !el.checked) s.push('not checked');
    if (el.getAttribute('aria-current')) s.push('current');
    if (el.required || el.getAttribute('aria-required') === 'true') s.push('required');
    if (el.getAttribute('aria-selected') === 'true') s.push('selected');
    return s;
  };
  const KEY_LIKE = /^\S*[A-Za-z]\.[A-Za-z]\S*$/;
  const WEB_ADDRESS = /^(https?:\/\/|www\.)|\.(com|ch|de|fr|it|at|li|eu|net|org|io|app|co\.uk)(\/\S*)?$/i;
  const INTERACTIVE = 'a[href],button,input,select,textarea,[role],img,[tabindex],summary,h1,h2,h3,h4,h5,h6';

  const announce = (el) => {
    const role = ROLE(el);
    const { name, src } = NAME(el);
    const state = STATE(el);
    const spoken = [];
    if (name) spoken.push('“' + name + '”');
    if (role) spoken.push(role);
    if (role === 'heading') {
      const lvl = el.tagName[0] === 'H' ? el.tagName[1] : el.getAttribute('aria-level');
      if (lvl) spoken.push('level ' + lvl);
    }
    if (state.length) spoken.push(state.join(', '));
    const problems = [];
    const isControl = /button|link|box|slider|radio|checkbox|spin|combo/.test(role);
    if (isControl && !name) problems.push('No name: a screen reader announces only “' + (role || 'control') + '”.');
    if (el.tagName === 'IMG' && src === 'no alt')
      problems.push('Image has no alt: the file name may be read, or nothing.');
    if (role === 'link' && /^(here|click here|read more|more|link|this|hier|mehr)$/i.test(name))
      problems.push('Link text “' + name + '” says nothing out of context.');
    if (src === 'placeholder only')
      problems.push('Only a placeholder names this field; it disappears on typing and some readers skip it.');
    // An aria-label that is one token joined by dots is a code key, not words for a person
    // (for example an unresolved translation key such as app.user.login...ariaLabel).
    // Web addresses are excluded.
    if (src === 'aria-label' && KEY_LIKE.test(name) && !WEB_ADDRESS.test(name))
      problems.push('The aria-label looks like a code key, not a label. A screen reader reads it aloud as it is.');
    return { spoken: spoken.join(', ') || '(nothing announced)', role, name, src, state, problems };
  };

  const style = document.createElement('style');
  style.id = 'sr-style';
  style.textContent = `
    .sr-hi{outline:3px solid #8e2fd0 !important;outline-offset:2px}
    #sr-panel{position:fixed;right:12px;bottom:12px;z-index:2147483647;width:360px;background:#fff;color:#222;border:1px solid #ccc;border-radius:8px;box-shadow:0 4px 18px rgba(0,0,0,.25);font:13px/1.45 system-ui,sans-serif}
    #sr-panel header{display:flex;gap:6px;justify-content:space-between;align-items:center;padding:8px 10px;border-bottom:1px solid #eee}
    #sr-panel button{cursor:pointer;border:1px solid #bbb;background:#f6f6f6;border-radius:4px;padding:3px 9px;font:inherit;color:#222}
    #sr-panel .body{padding:12px}
    #sr-panel .spoken{font-size:15px;font-weight:600;background:#f1ecfb;color:#4b2a7a;border-radius:8px;padding:10px 12px}
    #sr-panel .meta{color:#555;margin-top:8px}
    #sr-panel .meta b{color:#222}
    #sr-panel .flag{margin-top:8px;padding:6px 8px;border-radius:6px;background:#fde7e4;color:#a2241b;font-weight:600}
    #sr-panel .hint{color:#777;margin-top:8px}
    #sr-panel.frozen{outline:2px solid #8e2fd0}
    @media (prefers-color-scheme: dark) {
      #sr-panel{background:#2c2c2c !important;color:#e6edf1 !important;border-color:#454545 !important}
      #sr-panel *{border-color:#3a3a3a}
      #sr-panel header{background:#2c2c2c !important;border-bottom-color:#3a3a3a !important}
      #sr-panel strong,#sr-panel b,#sr-panel .cur,#sr-panel li,#sr-panel label,#sr-panel td,#sr-panel th,#sr-panel p,#sr-panel div,#sr-panel span{color:#e6edf1}
      #sr-panel h4,#sr-panel .meta,#sr-panel .sub,#sr-panel .hint,#sr-panel .nm,#sr-panel .muted,#sr-panel .res .n{color:#9fb0bc !important}
      #sr-panel .meta b,#sr-panel .cur,#sr-panel li b{color:#e6edf1 !important}
      #sr-panel button{background:#383838 !important;border-color:#3a4854 !important;color:#e6edf1 !important}
      #sr-panel li:hover,#sr-panel .hd:hover{background:#222c35 !important}
      #sr-panel pre,#sr-panel code{background:#232323 !important;color:#e6edf1 !important}
      #sr-panel .modes button[aria-pressed="true"]{background:#1f4fd1 !important;border-color:#1f4fd1 !important;color:#fff !important}
      #sr-panel .spoken{background:#2a2440 !important;color:#cdbdf2 !important}
      #sr-panel .flag{background:#3a2a15 !important;color:#e3b250 !important}
      #sr-panel .flag.loop,#sr-panel .flag.trap-live,#sr-panel .flag.clip{background:#3a1f1c !important;color:#f27f73 !important}
      #sr-panel .ok{color:#62cc93 !important}
      #sr-panel .sc a,#sr-panel a{color:#86a6ff !important}
    }
  `;
  document.head.appendChild(style);

  const panel = document.createElement('div');
  panel.id = 'sr-panel';
  panel.innerHTML =
    '<header><strong>Screen reader preview</strong><div><button type="button" class="pz-ic" data-a="freeze" aria-label="Freeze (F)" title="Freeze (F)"><svg width="15" height="15" viewBox="0 -960 960 960" fill="currentColor"><path d="M252.31-160h455.38q5.39 0 8.85-3.46t3.46-8.85v-375.38q0-5.39-3.46-8.85t-8.85-3.46H252.31q-5.39 0-8.85 3.46t-3.46 8.85v375.38q0 5.39 3.46 8.85t8.85 3.46Zm277.27-150.42Q550-330.85 550-360t-20.42-49.58Q509.15-430 480-430t-49.58 20.42Q410-389.15 410-360t20.42 49.58Q450.85-290 480-290t49.58-20.42ZM240-160v-400 400Zm12.31 60q-29.92 0-51.12-21.19Q180-142.39 180-172.31v-375.38q0-29.92 21.19-51.12Q222.39-620 252.31-620H540v-80q0-74.92 52.54-127.46Q645.08-880 720-880q66.38 0 114.96 41.46 48.58 41.47 60.96 103 3.46 12.77-5.15 24.16Q882.15-700 870-700q-12.77 0-21.08-5.84-8.3-5.85-11.77-18-8.69-40.7-40.96-68.43Q763.92-820 720-820q-50 0-85 35t-35 85v80h107.69q29.92 0 51.12 21.19Q780-577.61 780-547.69v375.38q0 29.92-21.19 51.12Q737.61-100 707.69-100H252.31Z"/></svg></button> <button type="button" data-a="clear">Close</button></div></header><div class="body"><div class="hint">Move the mouse over the page, or press Tab. Press F to freeze.</div></div>';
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
      '.pz-ic{cursor:pointer;border:0 !important;background:none !important;color:inherit;opacity:.75;border-radius:5px;padding:3px;display:inline-flex;align-items:center;line-height:0;box-shadow:none !important}.pz-ic svg *{fill:currentColor !important}.pz-ic:hover{opacity:1;background:rgba(255,255,255,.12)}#sr-panel .pz-ic.pz-on,#sr-panel .pz-ic.pz-on *{color:#39b36a !important;stroke:#39b36a !important;opacity:1 !important}#sr-panel .pz-copied,#sr-panel .pz-copied *{color:#39b36a !important;stroke:#39b36a !important;opacity:1 !important}';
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
  let frozen = false,
    current = null;

  const show = (el) => {
    if (!el || panel.contains(el) || el === document.body || el === document.documentElement) return;
    if (current) current.classList.remove('sr-hi');
    current = el;
    el.classList.add('sr-hi');
    const a = announce(el);
    body.innerHTML = '';
    const sp = document.createElement('div');
    sp.className = 'spoken';
    sp.textContent = a.spoken;
    body.appendChild(sp);
    const meta = document.createElement('div');
    meta.className = 'meta';
    meta.innerHTML =
      '<div>Name from: <b>' +
      a.src +
      '</b></div>' +
      (a.role ? '<div>Role: <b>' + a.role + '</b></div>' : '') +
      (a.state.length ? '<div>State: <b>' + a.state.join(', ') + '</b></div>' : '');
    body.appendChild(meta);
    a.problems.forEach((p) => {
      const f = document.createElement('div');
      f.className = 'flag';
      f.textContent = p;
      body.appendChild(f);
    });
    const hint = document.createElement('div');
    hint.className = 'hint';
    hint.textContent = frozen
      ? 'Frozen. Press F to follow the mouse again.'
      : 'Press F to freeze this where the mouse is, then read it.';
    body.appendChild(hint);
  };

  const onMove = (e) => {
    if (frozen) return;
    const el = e.target.closest ? e.target.closest(INTERACTIVE) || e.target : e.target;
    show(el);
  };
  const onFocus = (e) => {
    if (frozen) return;
    show(e.target);
  };
  document.addEventListener('mouseover', onMove, true);
  document.addEventListener('focusin', onFocus, true);
  const LOCK_OPEN_SR =
    '<svg width="15" height="15" viewBox="0 -960 960 960" fill="currentColor"><path d="M252.31-160h455.38q5.39 0 8.85-3.46t3.46-8.85v-375.38q0-5.39-3.46-8.85t-8.85-3.46H252.31q-5.39 0-8.85 3.46t-3.46 8.85v375.38q0 5.39 3.46 8.85t8.85 3.46Zm277.27-150.42Q550-330.85 550-360t-20.42-49.58Q509.15-430 480-430t-49.58 20.42Q410-389.15 410-360t20.42 49.58Q450.85-290 480-290t49.58-20.42ZM240-160v-400 400Zm12.31 60q-29.92 0-51.12-21.19Q180-142.39 180-172.31v-375.38q0-29.92 21.19-51.12Q222.39-620 252.31-620H540v-80q0-74.92 52.54-127.46Q645.08-880 720-880q66.38 0 114.96 41.46 48.58 41.47 60.96 103 3.46 12.77-5.15 24.16Q882.15-700 870-700q-12.77 0-21.08-5.84-8.3-5.85-11.77-18-8.69-40.7-40.96-68.43Q763.92-820 720-820q-50 0-85 35t-35 85v80h107.69q29.92 0 51.12 21.19Q780-577.61 780-547.69v375.38q0 29.92-21.19 51.12Q737.61-100 707.69-100H252.31Z"/></svg>';
  const LOCK_SHUT_SR =
    '<svg width="15" height="15" viewBox="0 -960 960 960" fill="currentColor"><path d="M252.31-100q-29.92 0-51.12-21.19Q180-142.39 180-172.31v-375.38q0-29.92 21.19-51.12Q222.39-620 252.31-620H300v-80q0-74.92 52.54-127.46Q405.08-880 480-880q74.92 0 127.46 52.54Q660-774.92 660-700v80h47.69q29.92 0 51.12 21.19Q780-577.61 780-547.69v375.38q0 29.92-21.19 51.12Q737.61-100 707.69-100H252.31Zm0-60h455.38q5.39 0 8.85-3.46t3.46-8.85v-375.38q0-5.39-3.46-8.85t-8.85-3.46H252.31q-5.39 0-8.85 3.46t-3.46 8.85v375.38q0 5.39 3.46 8.85t8.85 3.46Zm277.27-150.42Q550-330.85 550-360t-20.42-49.58Q509.15-430 480-430t-49.58 20.42Q410-389.15 410-360t20.42 49.58Q450.85-290 480-290t49.58-20.42ZM360-620h240v-80q0-50-35-85t-85-35q-50 0-85 35t-35 85v80ZM240-160v-400 400Z"/></svg>';
  const toggleFreeze = () => {
    frozen = !frozen;
    const fb = panel.querySelector('[data-a="freeze"]');
    if (fb) {
      fb.innerHTML = frozen ? LOCK_SHUT_SR : LOCK_OPEN_SR;
      fb.setAttribute('aria-label', frozen ? 'Unfreeze (F)' : 'Freeze (F)');
      fb.title = frozen ? 'Unfreeze (F)' : 'Freeze (F)';
      fb.classList.toggle('pz-on', frozen);
    }
    panel.classList.toggle('frozen', frozen);
    if (current) show(current);
  };
  const typingInField = (el) => el?.matches?.('input,textarea,select,[contenteditable="true"]');
  const onKey = (e) => {
    if (e.key === 'Escape') {
      window.__srClear();
      return;
    }
    if (
      (e.key === 'f' || e.key === 'F') &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      !typingInField(document.activeElement)
    ) {
      e.preventDefault();
      toggleFreeze();
    }
  };
  document.addEventListener('keydown', onKey, true);

  panel.querySelector('[data-a="freeze"]').addEventListener('click', toggleFreeze);
  panel.querySelector('[data-a="clear"]').addEventListener('click', () => window.__srClear());

  window.__srClear = () => {
    document.removeEventListener('mouseover', onMove, true);
    document.removeEventListener('focusin', onFocus, true);
    document.removeEventListener('keydown', onKey, true);
    if (current) current.classList.remove('sr-hi');
    document.getElementById('sr-panel')?.remove();
    document.getElementById('sr-style')?.remove();
    delete window.__srClear;
  };
  console.log(
    'Screen reader preview: move the mouse over the page, or press Tab, to hear what a screen reader would say.',
  );
})();
