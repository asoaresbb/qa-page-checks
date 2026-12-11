/*
 * Accessibility check for web pages and screens, WCAG 2.2 AA
 * Version 1.0, 27 November 2026
 *
 * Two parts in one run:
 *  - Automatic: problems a script can judge on its own (missing alt, unlabelled fields, low
 *    contrast, buttons with no name, missing page language, heading order, target size).
 *  - Guided checklist: the things only a person can confirm (visible focus, focus order, dragging
 *    alternatives, accessible authentication). The script points at where to look; you decide.
 *
 * It does not replace axe. Automatic tools catch roughly a third to a half of accessibility
 * problems; this gives you that first pass on any page with nothing to set up, plus a reminder
 * of the human checks on the same screen.
 *
 * How to use: install the QA Page Checks extension, open any page, click the
 * extension icon and pick this check. (You can also paste this whole script into the
 * browser console, F12 or Cmd+Option+I on a Mac, and press Enter.)
 *
 * Red solid outline     = a failure a script is confident about
 * Amber dashed outline   = needs your eyes, or a likely problem to confirm
 * Click an item in the panel to jump to it. Each item links to the official WCAG rule.
 */
(async () => {
  if (window.__a11yClear) window.__a11yClear();
  const OWN = '__a11yClear';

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

  const QR = 'https://www.w3.org/WAI/WCAG22/Understanding/';
  // criterion -> understanding-doc slug
  const DOC = {
    '1.1.1': 'non-text-content',
    '1.3.1': 'info-and-relationships',
    '1.3.5': 'identify-input-purpose',
    '1.4.1': 'use-of-color',
    '1.4.3': 'contrast-minimum',
    '1.4.4': 'resize-text',
    '1.4.11': 'non-text-contrast',
    '2.1.1': 'keyboard',
    '2.1.2': 'no-keyboard-trap',
    '2.4.1': 'bypass-blocks',
    '2.4.2': 'page-titled',
    '2.4.3': 'focus-order',
    '2.4.4': 'link-purpose-in-context',
    '2.4.6': 'headings-and-labels',
    '2.4.7': 'focus-visible',
    '2.4.11': 'focus-not-obscured-minimum',
    '2.5.3': 'label-in-name',
    '2.5.7': 'dragging-movements',
    '2.5.8': 'target-size-minimum',
    '3.1.1': 'language-of-page',
    '3.2.6': 'consistent-help',
    '3.3.1': 'error-identification',
    '3.3.2': 'labels-or-instructions',
    '3.3.7': 'redundant-entry',
    '3.3.8': 'accessible-authentication-minimum',
    '4.1.2': 'name-role-value',
    '4.1.3': 'status-messages',
  };
  const docLink = (sc) => QR + (DOC[sc] || '') + '.html';

  const findings = []; // auto: {el, sc, title, why, level}
  const add = (el, sc, title, why, level) => {
    findings.push({ el, sc, title, why, level: level || 'error' });
    if (el) el.classList.add(level === 'warn' ? 'a-warn' : 'a-err');
  };
  const seen = (el) => el?.closest('#a11y-panel');
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none';
  };
  const nameOf = (el) =>
    (
      el.getAttribute('aria-label') ||
      (el.getAttribute('aria-labelledby') &&
        [...el.getAttribute('aria-labelledby').split(/\s+/)]
          .map((id) => document.getElementById(id)?.textContent || '')
          .join(' ')) ||
      el.textContent ||
      el.title ||
      el.querySelector('img')?.alt ||
      ''
    ).trim();

  // ---------- AUTOMATIC CHECKS ----------
  // 3.1.1 page language
  const htmlLang = document.documentElement.getAttribute('lang');
  if (!htmlLang?.trim())
    add(
      document.documentElement,
      '3.1.1',
      'Page has no language set',
      'Add lang on <html>, e.g. lang="en", so screen readers use the right voice.',
      'error',
    );

  // 2.4.2 page title
  if (!document.title?.trim())
    add(
      document.documentElement,
      '2.4.2',
      'Page has no title',
      'Give the page a <title> that says where the user is.',
      'error',
    );

  // 1.1.1 images: missing alt, or meaningless alt
  const MEANINGLESS =
    /^(?:image|img|picture|photo|icon|graphic|screenshot|logo|banner|bild|foto|grafik)?[\s_-]*\(?\d+\)?$|^(?:dsc|img)[\s_-]*\d*\.?(?:png|jpe?g|gif|webp|svg)?$/i;
  document.querySelectorAll('img').forEach((img) => {
    if (seen(img) || !visible(img)) return;
    const alt = img.getAttribute('alt');
    if (alt === null)
      add(
        img,
        '1.1.1',
        'Image has no alt text',
        'Add alt that describes the image, or alt="" if it is decorative.',
        'error',
      );
    else if (alt.trim() && MEANINGLESS.test(alt.trim()))
      add(
        img,
        '1.1.1',
        'Alt text looks like a file name',
        'Describe what the image shows, e.g. "Two-factor setup screen", not "' + alt.trim().slice(0, 30) + '".',
        'warn',
      );
  });
  // 1.1.1 / 4.1.2 icon-only / unnamed interactive controls (buttons, links, and ARIA widget roles)
  const NAMED_ROLES =
    'button,link,checkbox,radio,switch,tab,menuitem,menuitemcheckbox,menuitemradio,option,treeitem,slider,spinbutton,searchbox,combobox,textbox';
  const roleSel = NAMED_ROLES.split(',')
    .map((r) => '[role="' + r + '"]')
    .join(',');
  // focusable custom elements (div/span with tabindex) that act as controls but carry no native role
  const sel = 'button, a[href], summary, ' + roleSel + ', [tabindex]:not([tabindex="-1"])';
  document.querySelectorAll(sel).forEach((el) => {
    if (seen(el) || !visible(el)) return;
    const tag = el.tagName.toLowerCase();
    // a form field gets its own label check below; skip here to avoid double-flagging
    if (/^(input|select|textarea)$/.test(tag)) return;
    // only flag a bare [tabindex] element when it looks interactive (has a role, or a click handler via cursor:pointer)
    const hasRole = el.hasAttribute('role');
    const looksClickable =
      hasRole || tag === 'button' || tag === 'a' || tag === 'summary' || getComputedStyle(el).cursor === 'pointer';
    if (!looksClickable) return;
    if (!nameOf(el)) {
      const what = hasRole ? el.getAttribute('role') : tag === 'a' ? 'link' : tag === 'summary' ? 'summary' : 'control';
      add(
        el,
        '4.1.2',
        'Control has no accessible name',
        'A screen reader announces only \u201c' + what + '\u201d. Add visible text, aria-label, or aria-labelledby.',
        'error',
      );
    }
  });

  // 3.3.2 form fields without a label
  document
    .querySelectorAll(
      'input:not([type="hidden"]):not([type="submit"]):not([type="button"]):not([type="reset"]), select, textarea',
    )
    .forEach((f) => {
      if (seen(f) || !visible(f)) return;
      const id = f.getAttribute('id');
      const hasLabel =
        (id && document.querySelector('label[for="' + CSS.escape(id) + '"]')) ||
        f.closest('label') ||
        f.getAttribute('aria-label') ||
        f.getAttribute('aria-labelledby') ||
        f.getAttribute('title');
      if (!hasLabel)
        add(
          f,
          '3.3.2',
          'Form field has no label',
          'Every field needs a label a screen reader can read, outside the field and always visible.',
          'error',
        );
      // 1.3.5 autocomplete on common fields
      const type = (f.getAttribute('type') || '').toLowerCase(),
        name = ((f.getAttribute('name') || '') + ' ' + (f.getAttribute('id') || '')).toLowerCase();
      if (/email|e-mail/.test(name) && type !== 'email' && !f.getAttribute('autocomplete'))
        add(
          f,
          '1.3.5',
          'Field could carry an autocomplete value',
          'Add autocomplete (e.g. "email", "username", "current-password") so it fills reliably.',
          'warn',
        );
    });

  // 2.5.8 target size (new in 2.2): small interactive controls
  document
    .querySelectorAll('a[href], button, [role="button"], input[type="checkbox"], input[type="radio"]')
    .forEach((el) => {
      if (seen(el) || !visible(el)) return;
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.width < 24 && r.height < 24) {
        const inline = el.closest('p, li, td');
        if (inline && el.tagName === 'A') return; // inline text links are exempt
        add(
          el,
          '2.5.8',
          'Target smaller than 24 by 24 px',
          'Make the tap target at least 24x24, or space it from its neighbours. It is ' +
            Math.round(r.width) +
            'x' +
            Math.round(r.height) +
            '.',
          'warn',
        );
      }
    });

  // 1.4.3 contrast (text), 1.4.11 non-text left to the guided list because it needs judgement
  const parseColor = (c) => {
    const m = c.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(',').map((x) => parseFloat(x));
    return { r: p[0], g: p[1], b: p[2], a: p[3] === undefined ? 1 : p[3] };
  };
  const lum = (c) => {
    const f = (v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
  };
  const ratio = (a, b) => {
    const l1 = lum(a),
      l2 = lum(b);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };
  const bgOf = (el) => {
    let n = el;
    while (n && n !== document.documentElement) {
      const c = parseColor(getComputedStyle(n).backgroundColor);
      if (c && c.a !== 0) return c;
      n = n.parentElement;
    }
    return { r: 255, g: 255, b: 255, a: 1 };
  };
  let contrastChecked = 0;
  document
    .querySelectorAll('p, span, a, li, h1, h2, h3, h4, h5, h6, label, td, th, button, strong, em, small, div')
    .forEach((el) => {
      if (seen(el) || contrastChecked > 400 || !visible(el)) return;
      const txt = [...el.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim());
      if (!txt) return;
      contrastChecked++;
      const s = getComputedStyle(el),
        fg = parseColor(s.color);
      if (!fg || fg.a === 0) return;
      const size = parseFloat(s.fontSize),
        bold = parseInt(s.fontWeight, 10) >= 700;
      const large = size >= 24 || (size >= 18.66 && bold);
      const need = large ? 3 : 4.5;
      const rr = ratio(fg, bgOf(el));
      if (rr < need - 0.05)
        add(
          el,
          '1.4.3',
          'Low text contrast',
          'Contrast is about ' + rr.toFixed(1) + ':1; needs ' + need + ':1. Darken the text or lighten the background.',
          rr < need - 1 ? 'error' : 'warn',
        );
    });

  // 1.3.1 / 2.4.6 headings: order jumps, empty headings, and missing or multiple H1
  let last = 0;
  const h1s = [];
  const headings = [...document.querySelectorAll('h1, h2, h3, h4, h5, h6, [role="heading"]')].filter(
    (h) => !seen(h) && (visible(h) || !(h.textContent || '').trim()),
  );
  headings.forEach((h) => {
    const roleLvl = h.getAttribute('role') === 'heading' ? parseInt(h.getAttribute('aria-level'), 10) : 0;
    const lvl = h.tagName[0] === 'H' ? +h.tagName[1] : roleLvl || 2;
    if (lvl === 1) h1s.push(h);
    if (!(h.textContent || '').trim() && !h.querySelector('img[alt]:not([alt=""])'))
      add(
        h,
        '1.3.1',
        'Empty heading',
        'This heading has no text, so it structures nothing. Give it text or remove it.',
        'error',
      );
    if (last && lvl > last + 1)
      add(
        h,
        '1.3.1',
        'Heading level skips',
        'This is an H' + lvl + ' after an H' + last + '. Do not jump levels; headings carry structure.',
        'warn',
      );
    last = lvl;
  });
  if (headings.length && !h1s.length)
    add(
      document.querySelector('main, [role="main"]') || document.body,
      '1.3.1',
      'No H1 on the page',
      'The page has headings but no H1. Give it one top-level heading that names the page.',
      'warn',
    );
  if (h1s.length > 1)
    h1s
      .slice(1)
      .forEach((h) =>
        add(
          h,
          '1.3.1',
          'More than one H1',
          'The page has ' +
            h1s.length +
            ' H1 headings. Usually a page has a single H1; the rest should be H2 or lower.',
          'warn',
        ),
      );

  // 2.4.4 link text / 2.5.3 label in name quick wins
  const VAGUE = ['here', 'click here', 'read more', 'more', 'link', 'this link', 'hier', 'mehr', 'weiterlesen'];
  document.querySelectorAll('a[href]').forEach((a) => {
    if (seen(a) || !visible(a)) return;
    const t = (a.textContent || '').trim().toLowerCase();
    if (VAGUE.includes(t))
      add(
        a,
        '2.4.4',
        'Link text does not say where it goes',
        'Out of context, "' + t + '" tells a screen-reader user nothing. Name the destination.',
        'warn',
      );
  });

  // ---------- GUIDED CHECKLIST (human judgement) ----------
  const GUIDE = [
    ['2.4.7', 'Focus is visible', 'Tab through the page. You can always see which element has focus.'],
    ['2.4.3', 'Focus order makes sense', 'Tab through. Focus moves in a logical order and never gets trapped.'],
    [
      '2.4.11',
      'Focus is not hidden',
      'Tab to elements near sticky headers, toasts and dialogs. The focused element is never fully covered.',
    ],
    [
      '1.4.1',
      'Colour is not the only signal',
      'Anything shown by colour (errors, status, required fields) is also shown in text or shape.',
    ],
    [
      '1.4.11',
      'Icons and borders have contrast',
      'Meaningful icons, input borders and focus rings are at least 3:1 against their background.',
    ],
    ['1.4.4', 'Works zoomed in', 'Zoom the browser to 200%. Nothing is cut off and no content is lost.'],
    [
      '2.5.7',
      'Dragging has an alternative',
      'Anything you do by dragging (reordering, drop-to-upload) can also be done with a single click or tap.',
    ],
    [
      '3.3.8',
      'Sign-in needs no memory test',
      'Passwords and codes can be pasted and a password manager works. No puzzle or memory step.',
    ],
    [
      '3.3.7',
      'No re-entering the same thing',
      'In a multi-step flow, information already given is not asked for again.',
    ],
    [
      '3.2.6',
      'Help is in the same place',
      'Where a help or contact link appears, it is in the same relative place on every screen that has it.',
    ],
    [
      '4.1.3',
      'Status messages are announced',
      'With a screen reader on, saves, uploads and errors are announced without moving focus.',
    ],
    ['2.1.1', 'Everything works by keyboard', 'Every action can be done with the keyboard alone, no mouse.'],
  ];

  // ---------- styles ----------
  const style = document.createElement('style');
  style.id = 'a11y-style';
  style.textContent = `
    .a-err{outline:3px solid #c2362b !important;outline-offset:2px}
    .a-warn{outline:3px dashed #a86a00 !important;outline-offset:2px}
    .a-target.a-err,.a-target.a-warn{outline:3px solid #8e2fd0 !important}
    .a-target{outline:3px solid #8e2fd0 !important;outline-offset:3px;box-shadow:0 0 14px 4px rgba(142,47,208,.55) !important;animation:a-pulse 1.6s ease-out}
    @keyframes a-pulse{0%{box-shadow:0 0 0 3px #8e2fd0,0 0 0 10px rgba(142,47,208,.45)}100%{box-shadow:0 0 0 3px #8e2fd0,0 0 0 10px rgba(142,47,208,0)}}
    #a11y-panel{position:fixed;right:12px;bottom:12px;z-index:2147483647;width:430px;max-height:70vh;overflow:auto;background:#fff;color:#222;border:1px solid #ccc;border-radius:8px;box-shadow:0 4px 18px rgba(0,0,0,.25);font:13px/1.45 system-ui,sans-serif}
    #a11y-panel header{display:flex;gap:6px;justify-content:space-between;align-items:center;padding:8px 10px;border-bottom:1px solid #eee;position:sticky;top:0;background:#fff}
    #a11y-panel header div{display:flex;gap:6px}
    #a11y-panel button{cursor:pointer;border:1px solid #bbb;background:#f6f6f6;border-radius:4px;padding:2px 8px;font:inherit;color:#222}
    #a11y-panel h4{margin:12px 10px 2px;font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:#555}
    #a11y-panel .sum{padding:8px 10px 0;font-weight:600}#a11y-panel .meta{padding:6px 10px;color:#666;border-bottom:1px solid #eee}
    #a11y-panel ol,#a11y-panel ul{margin:0;padding:4px 10px 8px 10px;list-style:none}
    #a11y-panel li{margin:7px 0;padding:6px 8px;border:1px solid #eee;border-radius:6px}
    #a11y-panel li.jump{cursor:pointer}#a11y-panel li.jump:hover{background:#f6f6f6}
    #a11y-panel li.active{background:#f3e3ff;border-color:#8e2fd0}
    #a11y-panel .sc{font-weight:700}#a11y-panel .sc a{color:#1f4fd1;text-decoration:none}
    #a11y-panel .tag{font-size:11px;font-weight:700;border-radius:4px;padding:0 5px;margin-right:6px}
    #a11y-panel .tag.e{background:#c2362b;color:#fff}#a11y-panel .tag.w{background:#a86a00;color:#fff}#a11y-panel .tag.c{background:#1b7a4a;color:#fff}
    #a11y-panel .why{color:#444;margin-top:3px}
    #a11y-panel label.chk{display:flex;gap:8px;align-items:flex-start;cursor:pointer}
    #a11y-panel .done{opacity:.55;text-decoration:line-through}
    @media (prefers-color-scheme: dark) {
      #a11y-panel{background:#2c2c2c !important;color:#e6edf1 !important;border-color:#454545 !important}
      #a11y-panel header{background:#2c2c2c !important;border-bottom-color:#3a3a3a !important}
      #a11y-panel h4{color:#9fb0bc !important}
      #a11y-panel .meta,#a11y-panel .sub,#a11y-panel .hint,#a11y-panel .nm,#a11y-panel .muted,#a11y-panel .note{color:#9fb0bc !important}
      #a11y-panel button{background:#383838 !important;border-color:#3a4854 !important;color:#e6edf1 !important}
      #a11y-panel li:hover,#a11y-panel .hd:hover,#a11y-panel li.jump:hover{background:#222c35 !important}
      #a11y-panel li.active{background:#3a2a52 !important;border-color:#8e2fd0 !important;color:#e6edf1 !important}
      #a11y-panel li,#a11y-panel .case,#a11y-panel .erow-wrap,#a11y-panel .res,#a11y-panel ol li,#a11y-panel ul li{border-color:#3a3a3a !important}
      #a11y-panel pre,#a11y-panel code{background:#232323 !important;color:#e6edf1 !important}
      #a11y-panel .was{color:#f27f73 !important}
      #a11y-panel .spoken{background:#2a2440 !important;color:#cdbdf2 !important}
      #a11y-panel .flag{background:#3a2a15 !important;color:#e3b250 !important}
      #a11y-panel .flag.loop,#a11y-panel .flag.trap-live{background:#3a1f1c !important;color:#f27f73 !important}
      #a11y-panel .ok{color:#62cc93 !important}
      #a11y-panel .why{color:#c3ced6 !important}
      #a11y-panel .cur,#a11y-panel li b,#a11y-panel label.chk span{color:#e6edf1 !important}
      #a11y-panel .sc a,#a11y-panel a{color:#86a6ff !important}
    }
  `;
  document.head.appendChild(style);

  // ---- axe-core: the professional engine, loaded from CDN; handmade checks are the fallback ----
  let axeUsed = false,
    axeNote = '';
  const AXE_URL = 'https://cdnjs.cloudflare.com/ajax/libs/axe-core/4.10.3/axe.min.js';
  const loadAxe = () =>
    new Promise((resolve) => {
      if (window.axe) return resolve(true); // already injected (the extension injects a local axe.min.js first)
      // Fallback for console use: try the CDN. A page's Content Security Policy may block this,
      // in which case the built-in checks are used instead.
      const sc = document.createElement('script');
      sc.src = AXE_URL;
      sc.onload = () => resolve(true);
      sc.onerror = () => resolve(false);
      document.head.appendChild(sc);
      setTimeout(() => resolve(!!window.axe), 6000);
    });
  const SEV = { critical: 'error', serious: 'error', moderate: 'warn', minor: 'warn' };
  try {
    const ok = await loadAxe();
    if (ok && window.axe) {
      const res = await window.axe.run(document, {
        resultTypes: ['violations'],
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] },
      });
      // replace the handmade automatic findings with axe's, which are broader and tested.
      // First clear the outlines the handmade pass already applied, so no element is left
      // marked red without a matching entry in the list.
      document.querySelectorAll('.a-err,.a-warn').forEach((el) => el.classList.remove('a-err', 'a-warn'));
      findings.length = 0;
      (res.violations || []).forEach((v) => {
        const sc =
          (v.tags || [])
            .map((t) => (t.match(/^wcag(\d)(\d)(\d+)$/) ? t.replace(/^wcag(\d)(\d)(\d+)$/, '$1.$2.$3') : ''))
            .find(Boolean) || '';
        (v.nodes || []).forEach((n) => {
          let el = null;
          try {
            el = document.querySelector(Array.isArray(n.target[0]) ? n.target[0][0] : n.target[0]);
          } catch {}
          findings.push({
            el,
            sc,
            title: v.help,
            why: (n.failureSummary || v.description || '').replace(/^Fix [^:]*:\s*/i, ''),
            level: SEV[v.impact] || 'warn',
            axeId: v.id,
            docUrl: v.helpUrl,
          });
          if (el) el.classList.add(SEV[v.impact] === 'warn' ? 'a-warn' : 'a-err');
        });
      });
      axeUsed = true;
      axeNote = 'axe-core ' + (window.axe.version || '4.10.3');
    } else {
      axeNote =
        'axe was blocked (the page’s security policy or no connection); used the built-in checks. In the extension, add a local axe.min.js to avoid this.';
    }
  } catch (e) {
    axeNote = 'axe error (' + (e?.message || e) + '); used the built-in checks.';
  }

  findings.sort((a, b) => {
    if (!a.el) return -1;
    if (!b.el) return 1;
    return a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
  });
  const errs = findings.filter((f) => f.level === 'error').length;

  const page = location.origin + location.pathname;
  const panel = document.createElement('div');
  panel.id = 'a11y-panel';
  panel.innerHTML =
    '<header><strong>Accessibility</strong><div><button type="button" data-a="copy">Copy results</button><button type="button" data-a="clear">Clear</button></div></header><div class="sum"></div><div class="meta"></div><div class="body"></div>';
  panel.querySelector('.sum').textContent = findings.length + ' automatic, ' + GUIDE.length + ' to check by hand';
  panel.querySelector('.meta').textContent =
    (axeUsed ? 'WCAG 2.2 AA, automatic findings by ' + axeNote + '. ' : 'WCAG 2.2 AA. ') +
    'The checklist below is the part only you can confirm. ' +
    (axeUsed ? 'axe finds most automatable issues; manual review is still needed.' : axeNote);
  const body = panel.querySelector('.body');

  const scLink = (sc, url) =>
    sc
      ? '<span class="sc"><a href="' + (url || docLink(sc)) + '" target="_blank" rel="noopener">' + sc + '</a></span> '
      : '';
  const autoH = document.createElement('h4');
  autoH.textContent = 'Automatic findings (' + findings.length + ')';
  body.appendChild(autoH);
  const ol = document.createElement('ol');
  if (!findings.length) {
    const li = document.createElement('li');
    li.textContent = 'No automatic failures found on this screen. Still do the checklist below.';
    ol.appendChild(li);
  }
  findings.forEach((f) => {
    const li = document.createElement('li');
    if (f.el) li.className = 'jump';
    li.innerHTML =
      '<span class="tag ' +
      (f.level === 'error' ? 'e">Fail' : 'w">Check') +
      '</span>' +
      scLink(f.sc, f.docUrl) +
      '<b>' +
      f.title +
      '</b>' +
      (f.axeId ? ' <span class="muted" style="font-size:11px">(' + f.axeId + ')</span>' : '') +
      '<div class="why">' +
      f.why +
      '</div>';
    if (f.el)
      li.addEventListener('click', (e) => {
        if (e.target.tagName === 'A') return;
        document.querySelectorAll('#a11y-panel li.active').forEach((o) => o.classList.remove('active'));
        li.classList.add('active');
        document.querySelectorAll('.a-target').forEach((o) => o.classList.remove('a-target'));
        f.el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        f.el.classList.add('a-target');
        setTimeout(() => f.el.classList.remove('a-target'), 1800);
      });
    ol.appendChild(li);
  });
  body.appendChild(ol);

  const guideH = document.createElement('h4');
  guideH.textContent = 'Check by hand (' + GUIDE.length + ')';
  body.appendChild(guideH);
  const ul = document.createElement('ul');
  const guideState = [];
  GUIDE.forEach(([sc, title, why]) => {
    const li = document.createElement('li');
    const lab = document.createElement('label');
    lab.className = 'chk';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    const span = document.createElement('span');
    span.innerHTML =
      '<span class="tag c">Human</span>' + scLink(sc) + '<b>' + title + '</b><div class="why">' + why + '</div>';
    cb.addEventListener('change', () => span.classList.toggle('done', cb.checked));
    lab.append(cb, span);
    li.appendChild(lab);
    ul.appendChild(li);
    guideState.push({ sc, title, cb });
  });
  body.appendChild(ul);

  panel.querySelector('[data-a="clear"]').addEventListener('click', () => window.__a11yClear());
  panel.querySelector('[data-a="copy"]').addEventListener('click', async (e) => {
    const lines = findings.map(
      (f) =>
        (f.level === 'error' ? 'Fail' : 'Check') +
        ' ' +
        (f.sc ? f.sc + ': ' : '') +
        f.title +
        ' — ' +
        f.why +
        ' (' +
        (f.docUrl || docLink(f.sc)) +
        ') ' +
        page,
    );
    const unchecked = guideState
      .filter((g) => !g.cb.checked)
      .map((g) => 'To verify ' + g.sc + ': ' + g.title + ' ' + page);
    const text = lines.concat(unchecked).join('\n');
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
      '.pz-ic{cursor:pointer;border:0 !important;background:none !important;color:inherit;opacity:.75;border-radius:5px;padding:3px;display:inline-flex;align-items:center;line-height:0;box-shadow:none !important}.pz-ic svg *{fill:currentColor !important}.pz-ic:hover{opacity:1;background:rgba(255,255,255,.12)}#a11y-panel .pz-copied,#a11y-panel .pz-copied *{color:#39b36a !important;stroke:#39b36a !important;opacity:1 !important}';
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

  window.__a11yClear = () => {
    document
      .querySelectorAll('.a-err,.a-warn,.a-target')
      .forEach((el) => el.classList.remove('a-err', 'a-warn', 'a-target'));
    document.getElementById('a11y-panel')?.remove();
    document.getElementById('a11y-style')?.remove();
    delete window.__a11yClear;
  };
  console.log(
    'Accessibility check: ' +
      findings.length +
      ' automatic (' +
      errs +
      ' fails), ' +
      GUIDE.length +
      ' to check by hand.',
  );
})();
