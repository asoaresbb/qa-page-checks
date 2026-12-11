/*
 * Product copy check for UIs and prototypes
 * Version 1.0, 27 November 2026
 *
 * Checks in-product strings against common UX writing guidelines: sentence case, no em
 * dashes, no exclamation marks, words to cut, "please" in instructions, ampersands in labels,
 * numbers one to nine as numerals, and product names spelt the way their owners write them.
 *
 * How to use: install the QA Page Checks extension, open any page, click the
 * extension icon and pick this check. (You can also paste this whole script into the
 * browser console, F12 or Cmd+Option+I on a Mac, and press Enter.)
 *
 * Audience: B2C or a shared screen (default) also flags specialist B2B terms, such as
 * "audit ready" or "compliant"; switch the panel to B2B for administrator-facing copy.
 *
 * Red solid outline    = against a firm rule (em dash, exclamation mark, a word to cut)
 * Amber dashed outline  = worth a look (possible Title Case, a number that could be a numeral)
 * Hover a highlight for the reason, or click an item in the panel to jump to it.
 *
 * The rules are general guidelines, not the style guide of any one product. Treat findings as
 * suggestions to confirm with the designer, not as verdicts.
 */
(() => {
  // ---------- settings you can change ----------
  const CONFIG = {
    content: 'main, [role="main"], .app, #app, #root', // where to look; falls back to the whole page
    audience: 'b2c', // 'b2c' (also right for a screen both audiences see) or 'b2b'
    productNames: ['GitHub', 'JavaScript', 'LinkedIn', 'YouTube', 'WordPress'], // add your own product names
    labelLike:
      'button, a, [role="button"], [role="menuitem"], [role="tab"], h1, h2, h3, h4, h5, h6, label, th, legend, summary, [class*="btn" i], [class*="button" i], [class*="title" i], [class*="heading" i], [class*="label" i], [class*="menu" i], [class*="tab" i]',
  };

  if (window.__ccClear) window.__ccClear();
  const OWN = '__ccClear';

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

  // ---------- rules ----------
  const word = (list) => new RegExp('(?<![\\p{L}\\p{N}])(?:' + list.join('|') + ')(?![\\p{L}\\p{N}])', 'giu');
  // Phrases/words to cut, from references/voice-and-tone.md "Words to cut"
  const CUT = [
    ['learn more', 'Say what is on the other side'],
    ['get started', 'Say what the button does'],
    ['click here', 'Link text should say where it goes'],
    ['read more', 'Say what the reader will get'],
    ['submit', 'Name the action, e.g. “Send” or “Save”'],
    ['\\bok\\b', 'Name the outcome, e.g. “Got it” or the action'],
    ['oops', 'State what happened instead'],
    ['something went wrong', 'Say what went wrong and the next step'],
    ['please note', 'Cut it and start at the point'],
    ['simply', 'Cut it'],
    ['\\bjust\\b', 'Cut it'],
    ['easily', 'Cut it'],
    ['seamlessly', 'Cut it'],
    ['powerful', 'Cut it'],
    ['robust', 'Cut it'],
    ['cutting[\\s-]edge', 'Cut it'],
    ['world[\\s-]class', 'Cut it'],
    ['best[\\s-]in[\\s-]class', 'Cut it'],
    ['utilise', 'use'],
    ['utilize', 'use'],
    ['leverage', 'use'],
    ['commence', 'start'],
    ['terminate', 'end, or stop'],
    ['facilitate', 'help'],
    ['prior to', 'before'],
    ['in order to', 'to'],
    ['attempt to', 'try'],
    ['additional', 'more'],
    ['sufficient', 'enough'],
    ['enables you to', 'Say what the person can do'],
    ['allows you to', 'Say what the person can do'],
    ['lets you', 'Say what the person can do'],
    ['\\bvery\\b', 'Cut the intensifier'],
    ['really', 'Cut the intensifier'],
    ['extremely', 'Cut the intensifier'],
    ['quite', 'Cut the intensifier'],
    ['highly', 'Cut the intensifier'],
    ['incredibly', 'Cut the intensifier'],
    ['we understand that', 'Cut the preamble'],
    ["in today's fast[\\s-]paced world", 'Cut the preamble'],
    ['as you know', 'Cut the preamble'],
    ['please be aware that', 'Cut the preamble'],
    ['\\bend[\\s-]users?\\b', 'Say what they are: administrator, team member, recipient'],
    ['invalid', 'Avoid blame: state the situation and the fix'],
    ['illegal', 'Avoid blame: state the situation and the fix'],
    ['incorrect', 'Avoid blame: state the situation and the fix'],
    ['failed to', 'Put accountability on the system, not the person'],
    ['you must', 'Rephrase without blaming the person'],
    ['you forgot', 'Rephrase without blaming the person'],
    ['you did not', 'Rephrase without blaming the person'],
    ['\\bfatal\\b', 'Avoid fear framing unless the severity is genuine'],
    ['\\bdanger\\b', 'Avoid fear framing unless the severity is genuine'],
  ];
  const cutRules = CUT.map(([w, fix]) => ({ find: word([w]), fix, severity: 'error', why: 'word to cut' }));

  // A product name written another way: other capitals, or split at an inner capital
  // ("Git Hub", "Github", "GITHUB"). Domains and handles such as github.com are left alone.
  const productNameRule = (name) => {
    const pattern = [...name]
      .map((ch, i) => {
        const cls = '[' + ch.toLowerCase() + ch.toUpperCase() + ']';
        return i > 0 && ch !== ch.toLowerCase() ? '[\\s-]?' + cls : cls;
      })
      .join('');
    return {
      find: new RegExp(
        '(?<![\\p{L}\\p{N}@/.])(?!' + name + '(?![\\p{L}\\p{N}]))' + pattern + '(?![\\p{L}\\p{N}]|\\.\\p{L})',
        'gu',
      ),
      fix: 'Write the name as ' + name,
      severity: 'error',
      why: 'product name',
    };
  };
  const BRAND = CONFIG.productNames.map(productNameRule);

  const PUNCT = [
    {
      find: /\u2014|\s--\s/g,
      fix: 'No em dashes. Use a comma, semicolon, parentheses or a full stop',
      severity: 'error',
      why: 'em dash',
    },
    { find: /!(?!=)/g, fix: 'No exclamation marks in product copy', severity: 'error', why: 'exclamation mark' },
    { find: /\s&\s/g, fix: 'Write “and”, not an ampersand, in copy', severity: 'style', why: 'ampersand' },
    {
      find: /(?<![\p{L}\p{N}])please(?![\p{L}\p{N}])/giu,
      fix: 'Avoid “please” in instructions and errors',
      severity: 'style',
      why: 'please',
    },
    {
      find: /(?<![\p{L}\p{N}/.-])(?:one|two|three|four|five|six|seven|eight|nine)(?![\p{L}\p{N}])/giu,
      fix: 'Write numbers as numerals in UI copy (1 to 9 too)',
      severity: 'style',
      why: 'number as word',
    },
  ];

  // Specialist terms from references/voice-and-tone.md "Audiences": fine for B2B administrators,
  // who use them in their own speech; B2C and shared screens should not assume them.
  const B2B_TERMS = ['audit[\\s-]ready', 'certified', 'compliant', 'API[\\s-]driven', 'open standards'].map((w) => ({
    find: word([w]),
    fix: 'Specialist term for a B2B audience. For B2C or a shared screen, explain it or move the detail one layer down',
    severity: 'style',
    why: 'B2B term',
  }));
  const baseRules = cutRules.concat(BRAND, PUNCT);
  const rulesFor = (audience) => (audience === 'b2b' ? baseRules : baseRules.concat(B2B_TERMS));

  // ---------- styles ----------
  const style = document.createElement('style');
  style.id = 'cc-style';
  style.textContent = `
    .cc-mark{border-radius:3px;padding:0 1px}
    .cc-mark.cc-error{outline:2px solid #c2362b;background:rgba(194,54,43,.12)}
    .cc-mark.cc-style{outline:2px dashed #a86a00;background:rgba(168,106,0,.12)}
    .cc-flag{outline:2px solid #c2362b !important;outline-offset:2px}
    .cc-flag.cc-styleflag{outline:2px dashed #a86a00 !important}
    .cc-target{outline:3px solid #8e2fd0 !important;outline-offset:2px;box-shadow:0 0 14px 4px rgba(142,47,208,.55) !important;border-radius:3px;animation:cc-pulse 1.6s ease-out}
    @keyframes cc-pulse{0%{box-shadow:0 0 0 3px #8e2fd0,0 0 0 10px rgba(142,47,208,.45)}100%{box-shadow:0 0 0 3px #8e2fd0,0 0 0 10px rgba(142,47,208,0)}}
    #cc-panel{position:fixed;right:12px;bottom:12px;z-index:2147483647;width:400px;max-height:64vh;overflow:auto;background:#fff;color:#222;border:1px solid #ccc;border-radius:8px;box-shadow:0 4px 18px rgba(0,0,0,.25);font:13px/1.4 system-ui,sans-serif}
    #cc-panel header{display:flex;gap:6px;justify-content:space-between;align-items:center;padding:8px 10px;border-bottom:1px solid #eee;position:sticky;top:0;background:#fff}
    #cc-panel header div{display:flex;gap:6px}
    #cc-panel button{cursor:pointer;border:1px solid #bbb;background:#f6f6f6;border-radius:4px;padding:2px 8px;font:inherit;color:#222}
    #cc-panel .sum{padding:8px 10px 0;font-weight:600}
    #cc-panel .aud{display:flex;gap:6px;padding:8px 10px 0}
    #cc-panel .aud button{flex:1;border-radius:999px;padding:4px 10px;font-size:12px}
    #cc-panel .aud button[aria-pressed="true"]{background:#1f4fd1 !important;border-color:#1f4fd1 !important;color:#fff !important}#cc-panel .meta{padding:6px 10px;color:#666;border-bottom:1px solid #eee}
    #cc-panel h4{margin:10px 10px 4px;font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:#555}
    #cc-panel ol{margin:0;padding:0 10px 8px 28px}#cc-panel li{margin:6px 0;cursor:pointer;border-radius:4px;padding:2px 6px;margin-left:-6px;overflow-wrap:anywhere}#cc-panel li:hover{background:#f3f3f3}#cc-panel li.cc-active{background:#f3e3ff;outline:2px solid #8e2fd0}
    #cc-panel .was{text-decoration:line-through;color:#a00}#cc-panel .tag{font-size:11px;font-weight:700;margin-right:4px}
    @media (prefers-color-scheme: dark) {
      #cc-panel li.cc-active{background:#2f2640 !important;outline-color:#a855f7 !important}
      #cc-panel li.cc-active *{color:#e6edf1 !important}
      #cc-panel{background:#2c2c2c !important;color:#e6edf1 !important;border-color:#454545 !important}
      #cc-panel *{border-color:#3a3a3a}
      #cc-panel header{background:#2c2c2c !important;border-bottom-color:#3a3a3a !important}
      #cc-panel strong,#cc-panel b,#cc-panel .cur,#cc-panel li,#cc-panel label,#cc-panel td,#cc-panel th,#cc-panel p,#cc-panel div,#cc-panel span{color:#e6edf1}
      #cc-panel h4,#cc-panel .meta,#cc-panel .sub,#cc-panel .hint,#cc-panel .nm,#cc-panel .muted,#cc-panel .note,#cc-panel .res .n{color:#9fb0bc !important}
      #cc-panel .meta b,#cc-panel .cur,#cc-panel li b{color:#e6edf1 !important}
      #cc-panel button{background:#383838 !important;border-color:#3a4854 !important;color:#e6edf1 !important}
      #cc-panel li:hover,#cc-panel .hd:hover,#cc-panel li.jump:hover{background:#222c35 !important}
      #cc-panel pre,#cc-panel code{background:#232323 !important;color:#e6edf1 !important}
      #cc-panel .was{color:#f27f73 !important}
      #cc-panel .spoken{background:#2a2440 !important;color:#cdbdf2 !important}
      #cc-panel .flag{background:#3a2a15 !important;color:#e3b250 !important}
      #cc-panel .flag.loop,#cc-panel .flag.trap-live,#cc-panel .flag.clip{background:#3a1f1c !important;color:#f27f73 !important}
      #cc-panel .ok{color:#62cc93 !important}
      #cc-panel .sc a,#cc-panel a{color:#86a6ff !important}
    }
  `;
  document.head.appendChild(style);

  const root = (CONFIG.content && document.querySelector(CONFIG.content)) || document.body;
  const skip =
    'script,style,noscript,code,pre,kbd,samp,textarea,input,select,[contenteditable="true"],#cc-panel,.cc-mark';
  const textNodes = () => {
    const out = [],
      w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode(n) {
          const p = n.parentElement;
          if (!p || p.closest(skip)) return NodeFilter.FILTER_REJECT;
          return n.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
        },
      });
    while (w.nextNode()) out.push(w.currentNode);
    return out;
  };

  // Scan the page and build the panel for one audience. The audience buttons call it again.
  const run = (audience) => {
    const rules = rulesFor(audience);
    const marks = [];
    for (const rule of rules) {
      for (const node of textNodes()) {
        const re = new RegExp(
          rule.find.source,
          rule.find.flags.includes('g') ? rule.find.flags : rule.find.flags + 'g',
        );
        const ranges = [];
        let m;
        // biome-ignore lint/suspicious/noAssignInExpressions: standard regex exec loop
        while ((m = re.exec(node.nodeValue))) {
          if (!m[0].length) {
            re.lastIndex++;
            continue;
          }
          ranges.push([m.index, m.index + m[0].length]);
        }
        for (let k = ranges.length - 1; k >= 0; k--) {
          const [s, e] = ranges[k];
          node.splitText(e);
          const mid = node.splitText(s);
          const span = document.createElement('span');
          span.className = 'cc-mark cc-' + (rule.severity === 'error' ? 'error' : 'style');
          span.title = rule.fix;
          mid.parentNode.replaceChild(span, mid);
          span.appendChild(mid);
          marks.push({ el: span, found: span.textContent, rule });
        }
      }
    }

    // Title Case on labels/headings/buttons (sentence-case rule). Heuristic, flagged as style.
    const smallWords = new Set([
      'a',
      'an',
      'and',
      'as',
      'at',
      'but',
      'by',
      'for',
      'if',
      'in',
      'of',
      'on',
      'or',
      'the',
      'to',
      'up',
      'via',
      'vs',
    ]);
    root.querySelectorAll(CONFIG.labelLike).forEach((el) => {
      if (el.closest(skip) || el.querySelector(CONFIG.labelLike)) return;
      const t = (el.textContent || '').trim();
      const words = t.split(/\s+/).filter((w) => /^[A-Za-z][A-Za-z'’-]*$/.test(w));
      if (words.length < 2) return;
      const content = words.filter((w, i) => i > 0 && !smallWords.has(w.toLowerCase()) && !(w === w.toUpperCase()));
      if (content.length >= 2 && content.every((w) => /^[A-Z][a-z’']+$/.test(w))) {
        el.classList.add('cc-flag', 'cc-styleflag');
        marks.push({
          el,
          found: t.slice(0, 50),
          rule: {
            fix: 'Use sentence case, not Title Case, for labels and headings',
            severity: 'style',
            why: 'sentence case',
          },
        });
      }
    });

    marks.sort((a, b) => (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    const errors = marks.filter((x) => x.rule.severity === 'error').length;

    // ---------- panel ----------
    const page = location.origin + location.pathname;
    const line = (x) =>
      (x.rule.severity === 'error' ? 'Rule' : 'Style') + ': “' + x.found + '” → ' + x.rule.fix + ' ' + page;
    const panel = document.createElement('div');
    panel.id = 'cc-panel';
    panel.innerHTML =
      '<header><strong>Product copy</strong><div><button type="button" data-a="copy">Copy results</button><button type="button" data-a="clear">Clear</button></div></header><div class="sum"></div><div class="aud" role="group" aria-label="Audience"><button type="button" data-aud="b2c">B2C or shared screen</button><button type="button" data-aud="b2b">B2B administrator</button></div><div class="meta"></div><ol></ol>';
    panel.querySelectorAll('[data-aud]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.aud === audience));
      b.addEventListener('click', () => {
        if (b.dataset.aud === audience) return;
        clearResults();
        run(b.dataset.aud);
      });
    });
    panel.querySelector('.sum').textContent =
      marks.length +
      (marks.length === 1 ? ' finding' : ' findings') +
      ' (' +
      errors +
      (errors === 1 ? ' rule, ' : ' rules, ') +
      (marks.length - errors) +
      ' style)';
    panel.querySelector('.meta').textContent =
      'Product copy rules from common UX writing guidelines. Treat findings as suggestions to confirm with the designer.';
    const list = panel.querySelector('ol');
    marks.forEach((x) => {
      const li = document.createElement('li');
      const tag = document.createElement('span');
      tag.className = 'tag';
      tag.style.color = x.rule.severity === 'error' ? '#c2362b' : '#a86a00';
      tag.textContent = x.rule.severity === 'error' ? 'Rule' : 'Style';
      const was = document.createElement('span');
      was.className = 'was';
      was.textContent = x.found;
      li.append(tag, was, document.createTextNode(' → ' + x.rule.fix));
      li.addEventListener('click', () => {
        document.querySelectorAll('#cc-panel li.cc-active').forEach((o) => o.classList.remove('cc-active'));
        li.classList.add('cc-active');
        document.querySelectorAll('.cc-target').forEach((o) => o.classList.remove('cc-target'));
        x.el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        x.el.classList.add('cc-target');
        setTimeout(() => x.el.classList.remove('cc-target'), 1800);
      });
      list.appendChild(li);
    });
    if (!marks.length) {
      const p = document.createElement('p');
      p.style.padding = '10px';
      p.textContent = 'No findings against the rule set on this screen.';
      list.after(p);
    }
    panel.querySelector('[data-a="clear"]').addEventListener('click', () => window.__ccClear());
    panel.querySelector('[data-a="copy"]').addEventListener('click', async (e) => {
      const text = marks.map(line).join('\n');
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
      document.getElementById('cc-ic-style')?.remove(); // the audience buttons rerun this
      var st = document.createElement('style');
      st.id = 'cc-ic-style';
      st.textContent =
        '.pz-ic{cursor:pointer;border:0 !important;background:none !important;color:inherit;opacity:.75;border-radius:5px;padding:3px;display:inline-flex;align-items:center;line-height:0;box-shadow:none !important}.pz-ic svg *{fill:currentColor !important}.pz-ic:hover{opacity:1;background:rgba(255,255,255,.12)}#cc-panel .pz-copied,#cc-panel .pz-copied *{color:#39b36a !important;stroke:#39b36a !important;opacity:1 !important}';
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

    console.log(
      'Product copy check (' + audience + '): ' + marks.length + ' findings, ' + errors + ' against a firm rule.',
    );
  };

  // Remove marks and the panel but keep the styles, so the audience buttons can run again.
  const clearResults = () => {
    document.querySelectorAll('.cc-target').forEach((el) => el.classList.remove('cc-target'));
    document.querySelectorAll('.cc-mark').forEach((span) => {
      const p = span.parentNode;
      while (span.firstChild) p.insertBefore(span.firstChild, span);
      p.removeChild(span);
      p.normalize();
    });
    document.querySelectorAll('.cc-flag').forEach((el) => el.classList.remove('cc-flag', 'cc-styleflag'));
    document.getElementById('cc-panel')?.remove();
  };
  window.__ccClear = () => {
    clearResults();
    document.getElementById('cc-style')?.remove();
    document.getElementById('cc-ic-style')?.remove();
    delete window.__ccClear;
  };
  run(CONFIG.audience);
})();
