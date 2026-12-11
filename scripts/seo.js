/*
 * SEO & metadata for public web pages
 * Version 1.0, 28 November 2026
 *
 * Reads the page itself: title, meta description, canonical, Open Graph and Twitter cards,
 * robots, language, heading structure and social-image alt. Works on pages behind a login,
 * unlike the public validators, because it reads what's rendered in your browser.
 *
 * How to use: install the QA Page Checks extension, open any page, click the
 * extension icon and pick this check. (You can also paste this whole script into the
 * browser console, F12 or Cmd+Option+I on a Mac, and press Enter.)
 */
(() => {
  if (window.__seoClear) window.__seoClear();
  const OWN = '__seoClear';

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
  const head = document.head;
  const metaName = (n) => {
    const m = head.querySelector('meta[name="' + n + '"]');
    return m ? (m.getAttribute('content') || '').trim() : null;
  };
  const metaProp = (p) => {
    const m = head.querySelector('meta[property="' + p + '"]');
    return m ? (m.getAttribute('content') || '').trim() : null;
  };
  const linkRel = (r) => {
    const l = head.querySelector('link[rel="' + r + '"]');
    return l ? (l.getAttribute('href') || '').trim() : null;
  };

  const title = (document.title || '').trim();
  const desc = metaName('description');
  const canonical = linkRel('canonical');
  const robots = metaName('robots');
  const lang = document.documentElement.getAttribute('lang');
  const ogT = metaProp('og:title'),
    ogD = metaProp('og:description'),
    ogImg = metaProp('og:image'),
    ogType = metaProp('og:type'),
    ogUrl = metaProp('og:url');
  const twCard = metaName('twitter:card'),
    twImg = metaName('twitter:image');
  const viewport = metaName('viewport');
  const h1s = [...document.querySelectorAll('h1')].map((h) => (h.textContent || '').trim()).filter(Boolean);
  const imgs = [...document.querySelectorAll('img')];
  const noAlt = imgs.filter((i) => i.getAttribute('alt') === null).length;

  const rows = []; // {label, value, status, hint}
  const add = (label, value, status, hint) => rows.push({ label, value, status, hint });

  // title
  if (!title) add('Title', '(missing)', 'fail', 'Every page needs a <title>.');
  else if (title.length > 60) add('Title', title, 'warn', title.length + ' chars; search engines show about 60.');
  else if (title.length < 15) add('Title', title, 'warn', 'Quite short (' + title.length + ' chars).');
  else add('Title', title, 'ok', title.length + ' chars.');
  // description
  if (!desc)
    add('Meta description', '(missing)', 'warn', 'Add a meta description; it often becomes the search snippet.');
  else if (desc.length > 160) add('Meta description', desc, 'warn', desc.length + ' chars; about 160 is shown.');
  else if (desc.length < 50) add('Meta description', desc, 'warn', 'Short (' + desc.length + ' chars).');
  else add('Meta description', desc, 'ok', desc.length + ' chars.');
  // canonical
  if (!canonical)
    add('Canonical URL', '(missing)', 'warn', 'Add <link rel="canonical"> to avoid duplicate-content issues.');
  else
    add(
      'Canonical URL',
      canonical,
      canonical === location.href.split('#')[0] ? 'ok' : 'warn',
      canonical === location.href.split('#')[0] ? 'Matches this URL.' : 'Points elsewhere; confirm that is intended.',
    );
  // language
  if (!lang) add('Language', '(missing)', 'fail', 'Add lang on <html> (e.g. lang="en").');
  else add('Language', lang, 'ok', '');
  // robots
  if (robots && /noindex/i.test(robots))
    add('Robots', robots, 'warn', 'This page is set to noindex; search engines will skip it.');
  else if (robots) add('Robots', robots, 'ok', '');
  // viewport
  if (!viewport) add('Viewport', '(missing)', 'warn', 'Add a responsive viewport meta tag for mobile.');
  else add('Viewport', viewport, 'ok', '');
  // H1
  if (!h1s.length) add('H1', '(none)', 'warn', 'The page has no H1 heading.');
  else if (h1s.length > 1) add('H1', h1s.length + ' found', 'warn', 'Usually one H1 per page.');
  else add('H1', h1s[0], 'ok', '');
  // images alt
  if (noAlt)
    add('Images without alt', String(noAlt), 'warn', noAlt + ' of ' + imgs.length + ' images have no alt attribute.');
  else add('Images', imgs.length + ' with alt', 'ok', '');
  // Open Graph
  const ogMissing = [
    ['og:title', ogT],
    ['og:description', ogD],
    ['og:image', ogImg],
    ['og:type', ogType],
    ['og:url', ogUrl],
  ]
    .filter(([, v]) => !v)
    .map(([k]) => k);
  if (ogMissing.length === 5)
    add('Open Graph', '(none)', 'warn', 'No Open Graph tags; shared links will look plain on social and chat.');
  else if (ogMissing.length)
    add('Open Graph', 5 - ogMissing.length + '/5 present', 'warn', 'Missing: ' + ogMissing.join(', ') + '.');
  else add('Open Graph', 'complete', 'ok', 'title, description, image, type, url.');
  if (ogImg && !/^https?:\/\//.test(ogImg))
    add('og:image URL', ogImg, 'warn', 'Should be an absolute https URL for previews to load.');
  // Twitter card
  if (!twCard && !twImg)
    add('Twitter card', '(none)', 'warn', 'No Twitter card tags; falls back to Open Graph if present.');
  else add('Twitter card', twCard || '(image only)', 'ok', '');

  const counts = {
    fail: rows.filter((r) => r.status === 'fail').length,
    warn: rows.filter((r) => r.status === 'warn').length,
    ok: rows.filter((r) => r.status === 'ok').length,
  };

  // ---------- panel ----------
  const style = document.createElement('style');
  style.id = 'seo-style';
  style.textContent = `
    #seo-panel{position:fixed;right:12px;bottom:12px;z-index:2147483647;width:420px;max-height:82vh;overflow:auto;background:#fff;color:#222;border:1px solid #ccc;border-radius:8px;box-shadow:0 4px 18px rgba(0,0,0,.25);font:13px/1.45 system-ui,sans-serif}
    #seo-panel header{display:flex;gap:6px;justify-content:space-between;align-items:center;padding:8px 10px;border-bottom:1px solid #eee;position:sticky;top:0;background:#fff}
    #seo-panel button{cursor:pointer;border:1px solid #bbb;background:#f6f6f6;border-radius:4px;padding:3px 9px;font:inherit;color:#222}
    #seo-panel .meta{padding:6px 10px;color:#555;border-bottom:1px solid #eee}
    #seo-panel ul{list-style:none;margin:0;padding:4px 10px 10px}
    #seo-panel li{padding:8px 0;border-top:1px solid #eee}
    #seo-panel li:first-child{border-top:0}
    #seo-panel .row{display:flex;gap:8px;align-items:center}
    #seo-panel .dot{width:9px;height:9px;border-radius:50%;flex:none}
    #seo-panel .dot.ok{background:#1b7a4a}#seo-panel .dot.warn{background:#a86a00}#seo-panel .dot.fail{background:#c2362b}
    #seo-panel .label{font-weight:600;flex:none;min-width:130px}
    #seo-panel .value{color:#333;overflow-wrap:anywhere}
    #seo-panel .hint{color:#777;margin:3px 0 0 17px}
    @media (prefers-color-scheme: dark){
      #seo-panel{background:#2c2c2c;color:#e6edf1;border-color:#454545}
      #seo-panel header{background:#2c2c2c;border-bottom-color:#3a3a3a}
      #seo-panel button{background:#383838;border-color:#3a4854;color:#e6edf1}
      #seo-panel .meta,#seo-panel .hint{color:#9fb0bc}#seo-panel .value{color:#cdd7de}
      #seo-panel li{border-top-color:#3a3a3a}
    }`;
  document.head.appendChild(style);
  const panel = document.createElement('div');
  panel.id = 'seo-panel';
  const here = location.origin + location.pathname;
  panel.innerHTML =
    '<header><strong>SEO &amp; metadata</strong><div><button type="button" data-a="copy">Copy results</button><button type="button" data-a="clear">Close</button></div></header><div class="meta"></div><ul></ul>';
  panel.querySelector('.meta').textContent =
    counts.fail + ' to fix, ' + counts.warn + ' to review, ' + counts.ok + ' ok.';
  const ul = panel.querySelector('ul');
  rows.forEach((r) => {
    const li = document.createElement('li');
    const row = document.createElement('div');
    row.className = 'row';
    row.innerHTML = '<span class="dot ' + r.status + '"></span><span class="label"></span><span class="value"></span>';
    row.querySelector('.label').textContent = r.label;
    row.querySelector('.value').textContent = r.value;
    li.appendChild(row);
    if (r.hint) {
      const h = document.createElement('div');
      h.className = 'hint';
      h.textContent = r.hint;
      li.appendChild(h);
    }
    ul.appendChild(li);
  });
  panel.querySelector('[data-a="clear"]').addEventListener('click', () => window.__seoClear());
  panel.querySelector('[data-a="copy"]').addEventListener('click', async (e) => {
    const text = rows
      .map(
        (r) =>
          (r.status === 'fail' ? 'Fix' : r.status === 'warn' ? 'Check' : 'OK') +
          ' — ' +
          r.label +
          ': ' +
          r.value +
          (r.hint ? ' (' + r.hint + ')' : '') +
          ' ' +
          here,
      )
      .join('\n');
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
      '.pz-ic{cursor:pointer;border:0 !important;background:none !important;color:inherit;opacity:.75;border-radius:5px;padding:3px;display:inline-flex;align-items:center;line-height:0;box-shadow:none !important}.pz-ic svg *{fill:currentColor !important}.pz-ic:hover{opacity:1;background:rgba(255,255,255,.12)}#seo-panel .pz-copied,#seo-panel .pz-copied *{color:#39b36a !important;stroke:#39b36a !important;opacity:1 !important}';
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

  window.__seoClear = () => {
    document.getElementById('seo-panel')?.remove();
    document.getElementById('seo-style')?.remove();
    delete window.__seoClear;
  };
  console.log('SEO & metadata: ' + counts.fail + ' to fix, ' + counts.warn + ' to review.');
})();
