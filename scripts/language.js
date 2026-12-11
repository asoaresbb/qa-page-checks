/*
 * Language check for web pages (English/US, German, French, Italian)
 * Version 1.0, 27 November 2026
 *
 * How to use: install the QA Page Checks extension, open any page, click the
 * extension icon and pick this check. (You can also paste this whole script into the
 * browser console, F12 or Cmd+Option+I on a Mac, and press Enter.) Run it again to refresh.
 *
 * Red solid outline   = error: spelling, grammar, wrong product name, broken content
 * Amber dashed outline = style or consistency: worth a look, may be fine
 * Hover a highlight for the suggested fix, or click an item in the panel to jump to it.
 * "Copy results" copies one line per issue, with the page link, ready to paste
 * into a bug report or test notes.
 *
 * The checks are rules of thumb. They find likely problems quickly; they do not replace reading.
 */
(async () => {
  // ---------- settings you can change ----------
  const CONFIG = {
    language: 'auto', // 'auto', 'en', 'de', 'fr' or 'it'. Auto reads the page's lang attribute.
    english: 'en-US', // English is American (en-US). The variant picker was removed.
    germanAddress: 'Sie', // 'Sie' flags informal du forms; 'du' flags formal Sie forms.
    content: 'main, article, [role="main"]', // where to look; falls back to the whole page
    extraRules: [], // your own rules, for example { find: /\bfoo\b/g, fix: 'bar', severity: 'error' }
    productNames: ['GitHub', 'JavaScript', 'LinkedIn', 'YouTube', 'WordPress'], // spelling checked, never "corrected" by grammar
    grammarServer: 'https://api.languagetool.org/v2/check', // LanguageTool's /v2/check endpoint
    // Grammar sends the page text to this server, and only after you press Run in the options.
    // The default is LanguageTool's public service, so only use it on pages that are already
    // public. For a draft or anything private, untick Grammar in the options, set this to ''
    // to use the local rules only, or point it at your own server, for example
    // 'http://localhost:8081/v2/check' for a self-hosted LanguageTool.
  };
  const GRAMMAR_SERVER = CONFIG.grammarServer;

  if (window.__lcClear) window.__lcClear();

  // a small loading indicator, so the user sees the check is working (grammar can take a few seconds)
  function showLoading() {
    hideLoading();
    var l = document.createElement('div');
    l.id = 'lc-loading';
    l.style.cssText =
      'position:fixed;right:16px;bottom:16px;z-index:2147483647;display:flex;align-items:center;gap:10px;max-width:280px;background:#2c2c2c;color:#f2f2f4;border:1px solid #454545;border-radius:10px;padding:12px 16px;box-shadow:0 6px 22px rgba(0,0,0,.45);font:13px/1.4 system-ui,sans-serif';
    l.innerHTML =
      '<span style="width:15px;height:15px;border:2px solid #666;border-top-color:#8e8ef5;border-radius:50%;display:inline-block;animation:lc-spin .7s linear infinite"></span><span>Analysing the page\u2026<br><small style="opacity:.7">grammar can take up to 45s for German and French</small></span>';
    var st = document.getElementById('lc-spin-style');
    if (!st) {
      st = document.createElement('style');
      st.id = 'lc-spin-style';
      st.textContent = '@keyframes lc-spin{to{transform:rotate(360deg)}}';
      document.head.appendChild(st);
    }
    document.body.appendChild(l);
  }
  function hideLoading() {
    var l = document.getElementById('lc-loading');
    if (l) l.remove();
  }
  const OWN = '__lcClear';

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

  // ---------- the analysis, run after the tester picks options ----------
  async function runCheck() {
    showLoading();
    const htmlLang = (document.documentElement.lang || '').toLowerCase();
    const LANG =
      CONFIG.language !== 'auto'
        ? CONFIG.language
        : htmlLang.startsWith('de')
          ? 'de'
          : htmlLang.startsWith('fr')
            ? 'fr'
            : htmlLang.startsWith('it')
              ? 'it'
              : 'en';
    const W = (list) => new RegExp('(?<![\\p{L}\\p{N}])(?:' + list.join('|') + ')(?![\\p{L}\\p{N}])', 'giu');
    const word = (w) => W([w]);

    // ---------- rules ----------
    const typoPairs = (pairs, severity) =>
      pairs.map(([wrong, right]) => ({
        find: word(wrong),
        fix: right,
        severity: severity || 'error',
        why: 'spelling',
      }));
    const MONTHS_EN = 'January|February|March|April|May|June|July|August|September|October|November|December';

    // A product name written another way: other capitals, or split at an inner capital
    // ("Git Hub", "Github"). Domains and handles such as github.com are left alone.
    const productName = (name) => ({
      find: new RegExp(
        '(?<![\\p{L}\\p{N}@/.])(?!' +
          name +
          '(?![\\p{L}\\p{N}]))' +
          [...name]
            .map(
              (ch, i) =>
                (i > 0 && ch !== ch.toLowerCase() ? '[\\s-]?' : '') + '[' + ch.toLowerCase() + ch.toUpperCase() + ']',
            )
            .join('') +
          '(?![\\p{L}\\p{N}]|\\.\\p{L})',
        'gu',
      ),
      fix: name,
      severity: 'error',
      why: 'product name',
    });

    const common = [
      ...CONFIG.productNames.map(productName),
      {
        find: /lorem ipsum|\{\{[^}]*\}\}|\bTODO\b|\bTBD\b|\[placeholder\]/gi,
        fix: 'Replace the placeholder with real content',
        severity: 'error',
        why: 'placeholder',
      },
      {
        find: /(?<=\p{L})\s+[,;:!?](?=\s|$)/gu,
        fix: 'Remove the space before the punctuation',
        severity: 'style',
        why: 'spacing',
      },
      {
        find: /(?<=\p{Ll})[,;](?=\p{L})/gu,
        fix: 'Add a space after the punctuation',
        severity: 'style',
        why: 'spacing',
      },
    ];

    const english = [
      ...typoPairs([
        ['recieve', 'receive'],
        ['recieved', 'received'],
        ['seperate', 'separate'],
        ['seperately', 'separately'],
        ['occured', 'occurred'],
        ['occurence', 'occurrence'],
        ['definately', 'definitely'],
        ['untill', 'until'],
        ['wich', 'which'],
        ['accross', 'across'],
        ['adress', 'address'],
        ['sucessful', 'successful'],
        ['succesful', 'successful'],
        ['sucess', 'success'],
        ['acess', 'access'],
        ['accomodate', 'accommodate'],
        ['enviroment', 'environment'],
        ['neccessary', 'necessary'],
        ['priviledge', 'privilege'],
        ['refered', 'referred'],
        ['transfered', 'transferred'],
        ['wierd', 'weird'],
        ['thier', 'their'],
        ['truely', 'truly'],
        ['begining', 'beginning'],
        ['beleive', 'believe'],
        ['calender', 'calendar'],
        ['comming', 'coming'],
        ['dissapear', 'disappear'],
        ['independant', 'independent'],
        ['maintainance', 'maintenance'],
        ['noticable', 'noticeable'],
        ['prefered', 'preferred'],
        ['reccomend', 'recommend'],
        ['recomend', 'recommend'],
        ['tommorow', 'tomorrow'],
        ['pasword', 'password'],
        ['paswords', 'passwords'],
        ['authenication', 'authentication'],
        ['authetication', 'authentication'],
        ['verfication', 'verification'],
        ['notifcation', 'notification'],
        ['availabe', 'available'],
      ]),
      { find: /will be send\b/gi, fix: 'will be sent', severity: 'error', why: 'grammar' },
      { find: /\bit['’]s own\b/gi, fix: 'its own', severity: 'error', why: 'grammar' },
      { find: /\ban user\b/gi, fix: 'a user', severity: 'error', why: 'grammar' },
      {
        find: /\ba (?:email|e-mail|account|error|option|update|upload|admin|app)\b/gi,
        fix: 'an before a vowel sound: an email, an account',
        severity: 'error',
        why: 'grammar',
      },
      {
        find: /\b(?:could|should|would) of\b/gi,
        fix: 'could have, should have, would have',
        severity: 'error',
        why: 'grammar',
      },
      { find: /\bloose (?=your|the|access|data)/gi, fix: 'lose', severity: 'error', why: 'spelling' },
      {
        find: /\b(?<w>[a-z]{2,})\s+\k<w>\b/gi,
        fix: 'Remove the repeated word',
        severity: 'error',
        why: 'repeated word',
      },
      {
        find: /\b(?:to|can|will|must|should|please|you|then|and)\s+(?:setup)\b/gi,
        fix: 'set up (two words as a verb)',
        severity: 'error',
        why: 'verb form',
      },
      {
        find: /\b(?:to|can|will|must|should|please|you|then|and)\s+(?:login|logon)\b/gi,
        fix: 'log in (two words as a verb)',
        severity: 'error',
        why: 'verb form',
      },
      {
        find: /\b(?:to|can|will|must|should|please|you|then|and)\s+logout\b/gi,
        fix: 'log out (two words as a verb)',
        severity: 'error',
        why: 'verb form',
      },
      { find: /\bclick on\b/gi, fix: 'Click (drop "on")', severity: 'style', why: 'wording' },
      {
        find: /\bDocu\b(?!ment)/g,
        fix: 'Use \u201cDocumentation\u201d or \u201cDocs\u201d',
        severity: 'style',
        why: 'wording',
      },

      {
        find: /\baccordingly\b/gi,
        fix: 'Say exactly what to do instead of "accordingly"',
        severity: 'style',
        why: 'wording',
      },
      { find: /\b2-factor\b/gi, fix: 'two-factor (one form throughout)', severity: 'style', why: 'consistency' },
      { find: /\be-mail(s)?\b/gi, fix: 'email', severity: 'style', why: 'consistency' },
      {
        find: /\bHow to [^?.!\n]{3,80}\?/g,
        fix: 'Drop the question mark, or ask "How do I …?"',
        severity: 'style',
        why: 'title',
      },
    ];
    english.push(
      {
        find: new RegExp('\\b\\d{1,2}\\s+(?:' + MONTHS_EN + ')\\s+\\d{4}\\b', 'g'),
        fix: 'American date order: November 26, 2025',
        severity: 'style',
        why: 'date format',
      },
      ...typoPairs(
        [
          ['authorisation', 'authorization'],
          ['organisation', 'organization'],
          ['colour', 'color'],
          ['favourite', 'favorite'],
          ['behaviour', 'behavior'],
          ['centre', 'center'],
          ['cancelled', 'canceled'],
        ],
        'style',
      ).map((r) => Object.assign(r, { why: 'American spelling' })),
    );

    const german = [
      ...typoPairs([
        ['Standart', 'Standard'],
        ['wiederspiegeln', 'widerspiegeln'],
        ['Addresse', 'Adresse'],
        ['Packet', 'Paket'],
        ['seperat', 'separat'],
        ['Rythmus', 'Rhythmus'],
        ['agressiv', 'aggressiv'],
        ['Vorraussetzung', 'Voraussetzung'],
        ['Vorraussetzungen', 'Voraussetzungen'],
        ['vorraus', 'voraus'],
        ['nähmlich', 'nämlich'],
        ['Maschiene', 'Maschine'],
        ['Reperatur', 'Reparatur'],
        ['Komentar', 'Kommentar'],
        ['Kommision', 'Kommission'],
        ['Ergebniss', 'Ergebnis'],
        ['garnicht', 'gar nicht'],
        ['nichtmal', 'nicht mal'],
        ['Desweiteren', 'Des Weiteren'],
        ['Passwrot', 'Passwort'],
        ['Pasword', 'Passwort'],
        ['Authentifikation', 'Authentifizierung'],
      ]),
      {
        find: /(?<![\p{L}-])(?:Email|eMail|e-mail|EMail)s?(?![\p{L}])/gu,
        fix: 'E-Mail (Duden spelling)',
        severity: 'style',
        why: 'spelling',
      },
      { find: /\b2-Faktor/g, fix: 'Zwei-Faktor (one form throughout)', severity: 'style', why: 'consistency' },
      { find: /(?:^|(?<=\s))“(?=\p{L})/gu, fix: 'German quotation marks: „…“', severity: 'style', why: 'punctuation' },
      {
        find: /\b(?:January|February|March|May|June|July|October|December)\b/g,
        fix: 'German month name: Januar, Februar, März, Mai, Juni, Juli, Oktober, Dezember',
        severity: 'error',
        why: 'English word in German text',
      },
      {
        find: /\b\d{1,2}\/\d{1,2}\/\d{4}\b/g,
        fix: 'German date format: 26.11.2025',
        severity: 'style',
        why: 'date format',
      },
      {
        find: /(?<![\p{L}\p{N}])(?<w>\p{L}{4,})\s+\k<w>(?![\p{L}\p{N}])/giu,
        fix: 'Repeated word: remove one, unless it is for emphasis',
        severity: 'style',
        why: 'repeated word',
      },
      {
        find: /(?<![\p{L}])(?:klicken Sie auf den Button)(?![\p{L}])/giu,
        fix: 'klicken Sie auf die Schaltfläche, or name the button',
        severity: 'style',
        why: 'wording',
      },
    ];

    // ---------- collect text ----------
    const root = (CONFIG.content && document.querySelector(CONFIG.content)) || document.body;
    const skip =
      'script,style,noscript,code,pre,kbd,samp,textarea,input,select,[contenteditable="true"],#lc-panel,.lc-mark';
    const textNodes = () => {
      const out = [],
        walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
          acceptNode(n) {
            const p = n.parentElement;
            if (!p || p.closest(skip)) return NodeFilter.FILTER_REJECT;
            return n.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
          },
        });
      while (walker.nextNode()) out.push(walker.currentNode);
      return out;
    };

    const rules = common.concat(LANG === 'de' ? german : LANG === 'en' ? english : [], CONFIG.extraRules || []);
    if (LANG === 'de') {
      const all = textNodes()
        .map((n) => n.nodeValue)
        .join(' ');
      const formal = (all.match(/(?<![\p{L}])(?:Sie|Ihr|Ihre|Ihnen)(?![\p{L}])/gu) || []).length;
      const informal = /(?<![\p{L}])(?:du|dich|dir|dein|deine|deinen|deinem|deiner|deines)(?![\p{L}])/giu;
      if (CONFIG.germanAddress === 'Sie' && formal >= 2)
        rules.push({ find: informal, fix: 'Formal address: Sie, Ihr', severity: 'style', why: 'mixed address' });
      if (CONFIG.germanAddress === 'du')
        rules.push({
          find: /(?<![\p{L}])(?:Ihnen|Ihr|Ihre)(?![\p{L}])/gu,
          fix: 'Informal address: du, dein',
          severity: 'style',
          why: 'mixed address',
        });
      if (/Passwort/.test(all) && /Kennwort/.test(all))
        rules.push({
          find: /Kennw[oö]rt\p{L}*/gu,
          fix: 'Use one term: Passwort',
          severity: 'style',
          why: 'consistency',
        });
    }

    // ---------- styles and highlighting ----------
    const style = document.createElement('style');
    style.id = 'lc-style';
    style.textContent = `
    .lc-mark{position:relative;border-radius:3px;padding:0 2px}
    .lc-mark.lc-error{outline:2px solid #d62828;background:rgba(214,40,40,.12)}
    .lc-mark.lc-style{outline:2px dashed #e08a00;background:rgba(224,138,0,.12)}
    .lc-mark::after{content:attr(data-n);position:absolute;top:-1.1em;right:-.4em;font:700 10px/1 sans-serif;color:#fff;border-radius:8px;padding:2px 5px}
    .lc-mark.lc-error::after{background:#d62828}.lc-mark.lc-style::after{background:#e08a00}
    .lc-flag{outline:2px solid #d62828 !important;outline-offset:2px}
    #lc-panel{position:fixed;right:12px;bottom:12px;z-index:2147483647;width:380px;max-height:62vh;overflow:auto;background:#fff;color:#222;border:1px solid #ccc;border-radius:8px;box-shadow:0 4px 18px rgba(0,0,0,.25);font:13px/1.4 system-ui,sans-serif}
    #lc-panel header{display:flex;gap:6px;justify-content:space-between;align-items:center;padding:8px 10px;border-bottom:1px solid #eee;position:sticky;top:0;background:#fff}
    #lc-panel header div{display:flex;gap:6px}
    #lc-panel button{cursor:pointer;border:1px solid #bbb;background:#f6f6f6;border-radius:4px;padding:2px 8px;font:inherit;color:#222}
    #lc-panel ol{margin:0;padding:6px 10px 10px 28px}#lc-panel li{margin:6px 0;cursor:pointer;border-radius:4px;padding:2px 6px;margin-left:-6px}#lc-panel li:hover{background:#f3f3f3}#lc-panel li.lc-active{background:#f3e3ff;outline:2px solid #8e2fd0}
    .lc-target{animation:lc-pulse 1.6s ease-out}.lc-target.lc-mark,.lc-target.lc-flag{outline:3px solid #8e2fd0 !important;outline-offset:2px;box-shadow:0 0 14px 4px rgba(142,47,208,.55) !important;border-radius:3px}
    @keyframes lc-pulse{0%{box-shadow:0 0 0 3px #8e2fd0,0 0 0 10px rgba(142,47,208,.45)}100%{box-shadow:0 0 0 3px #8e2fd0,0 0 0 10px rgba(142,47,208,0)}}
    #lc-panel .was{text-decoration:line-through;color:#a00}#lc-panel .tag{font-size:11px;font-weight:700;margin-right:4px}
    #lc-panel .sum{padding:8px 10px 0;font-weight:600}#lc-panel .meta{padding:6px 10px;color:#666;border-bottom:1px solid #eee}
    @media (prefers-color-scheme: dark) {
      #lc-panel li.lc-active{background:#2f2640 !important;outline-color:#a855f7 !important}
      #lc-panel li.lc-active *{color:#e6edf1 !important}
      #lc-panel{background:#2c2c2c !important;color:#e6edf1 !important;border-color:#454545 !important}
      #lc-panel *{border-color:#3a3a3a}
      #lc-panel header{background:#2c2c2c !important;border-bottom-color:#3a3a3a !important}
      #lc-panel strong,#lc-panel b,#lc-panel .cur,#lc-panel li,#lc-panel label,#lc-panel td,#lc-panel th,#lc-panel p,#lc-panel div,#lc-panel span{color:#e6edf1}
      #lc-panel h4,#lc-panel .meta,#lc-panel .sub,#lc-panel .hint,#lc-panel .nm,#lc-panel .muted,#lc-panel .note,#lc-panel .res .n{color:#9fb0bc !important}
      #lc-panel .meta b,#lc-panel .cur,#lc-panel li b{color:#e6edf1 !important}
      #lc-panel button{background:#383838 !important;border-color:#3a4854 !important;color:#e6edf1 !important}
      #lc-panel li:hover,#lc-panel .hd:hover,#lc-panel li.jump:hover{background:#222c35 !important}
      #lc-panel pre,#lc-panel code{background:#232323 !important;color:#e6edf1 !important}
      #lc-panel .was{color:#f27f73 !important}
      #lc-panel .spoken{background:#2a2440 !important;color:#cdbdf2 !important}
      #lc-panel .flag{background:#3a2a15 !important;color:#e3b250 !important}
      #lc-panel .flag.loop,#lc-panel .flag.trap-live,#lc-panel .flag.clip{background:#3a1f1c !important;color:#f27f73 !important}
      #lc-panel .ok{color:#62cc93 !important}
      #lc-panel .sc a,#lc-panel a{color:#86a6ff !important}
    }
  `;
    document.head.appendChild(style);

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
          span.className = 'lc-mark lc-' + (rule.severity === 'error' ? 'error' : 'style');
          span.title = 'Suggested: ' + rule.fix;
          mid.parentNode.replaceChild(span, mid);
          span.appendChild(mid);
          marks.push({ el: span, found: span.textContent, rule });
        }
      }
    }
    // element checks: link text and images
    root.querySelectorAll('a[href]').forEach((a) => {
      const t = a.textContent.trim().toLowerCase();
      if (
        ['here', 'click here', 'read more', 'more', 'link', 'hier', 'hier klicken', 'mehr', 'weiterlesen'].includes(t)
      ) {
        a.classList.add('lc-flag');
        marks.push({
          el: a,
          found: a.textContent.trim(),
          rule: { fix: 'Link text should say where it goes', severity: 'style', why: 'link text' },
        });
      }
    });

    // ---------- optional grammar via LanguageTool ----------
    const gIssues = [];
    const PUBLIC_LT = /(^|\.)languagetool\.org$/i;
    // Product names LanguageTool should not 'correct' (e.g. GitHub -> Git Hub).
    // Case-insensitive; also guards the spaced or hyphenated form the tool tends to suggest.
    const BRAND_KEYS = CONFIG.productNames.map((n) => n.toLowerCase());
    const isBrand = (text) => BRAND_KEYS.includes((text || '').replace(/[\s-]+/g, '').toLowerCase());
    async function runGrammar() {
      if (!CONFIG.grammarServer) return;
      try {
        const host = new URL(CONFIG.grammarServer).hostname;
        if (PUBLIC_LT.test(host)) {
          const ok = window.confirm(
            'Grammar check: the text on this page will be sent to LanguageTool\u2019s public server (' +
              host +
              ').\n\nOnly continue on pages that are already public. Cancel for a draft or anything private.\n\nSend this page for grammar checking?',
          );
          if (!ok) {
            CONFIG.grammarServer = '';
            return;
          }
        }
      } catch {
        CONFIG.grammarServer = '';
        return;
      }
      const endpoint = CONFIG.grammarServer;
      const nodes = textNodes();
      // Build one text blob with offsets back to nodes, so we can place each match.
      let blob = '',
        map = [];
      for (const n of nodes) {
        if (n.parentElement?.closest('a')) continue;
        map.push({ start: blob.length, node: n });
        blob += n.nodeValue + '\n';
        if (blob.length > 38000) break;
      }
      if (!blob.trim()) return;
      const LT_LANG = { de: 'de-DE', fr: 'fr', it: 'it' };
      const lang = LT_LANG[LANG] || 'en-US';
      let data;
      const text = blob.slice(0, 40000);
      try {
        if (typeof window.__qaGrammar === 'function') {
          // In the extension: the background worker makes the call, so the page's
          // content security policy cannot block it and a self-hosted server on the
          // local network does not trigger the browser's local-network prompt.
          const r = await window.__qaGrammar(endpoint, lang, text);
          if (r?.error) throw new Error(r.error);
          data = r.data;
        } else {
          // In the console (no extension bridge): fetch directly.
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({ language: lang, text, level: 'default' }),
          });
          if (!res.ok) throw new Error('HTTP ' + res.status);
          data = await res.json();
        }
      } catch (e) {
        const em = e?.message || e;
        const isTimeout = /timeout/i.test(em);
        // No answer from the server: the bridge reports "unreachable",
        // a direct fetch throws "Failed to fetch" (Chrome) or "Load failed" (Safari).
        const unreachable = /unreachable|failed to fetch|networkerror|load failed/i.test(em);
        gIssues.push({
          error: true,
          unreachable,
          msg: unreachable
            ? 'Grammar server could not be reached. Check your connection and the grammarServer setting, then run the check again. Local checks still ran.'
            : isTimeout
              ? 'Grammar timed out (the first check of a language can be slow). Run it again and it is usually fast. Local checks still ran.'
              : 'Grammar server could not be reached (' + em + '). Local checks still ran.',
        });
        return;
      }
      (data.matches || []).forEach((mt) => {
        const seg = map.filter((x) => x.start <= mt.offset).pop();
        if (!seg) return;
        const within = mt.offset - seg.start;
        const node = seg.node;
        if (within < 0 || within > (node.nodeValue || '').length) return;
        const found =
          (mt.context?.text
            ? mt.context.text.substr(mt.context.offset, mt.length)
            : (node.nodeValue || '').substr(within, mt.length)) || '';
        if (isBrand(found)) return; // leave brand/product names alone
        // also skip if any suggestion would re-space a product name (GitHub -> Git Hub)
        if ((mt.replacements || []).some((r) => isBrand(r.value))) return;
        const repl = (mt.replacements || [])
          .slice(0, 3)
          .map((r) => r.value)
          .filter(Boolean)
          .join(', ');
        const cat = mt.rule?.issueType || '';
        const severity = /typographical|style|redundancy|misc/i.test(cat) ? 'style' : 'error';
        try {
          node.splitText(within + mt.length);
          const mid = node.splitText(within);
          const span = document.createElement('span');
          span.className = 'lc-mark lc-' + (severity === 'error' ? 'error' : 'style') + ' lc-g';
          span.title = mt.message + (repl ? ' Suggested: ' + repl : '');
          mid.parentNode.replaceChild(span, mid);
          span.appendChild(mid);
          gIssues.push({
            el: span,
            found: span.textContent,
            rule: { fix: (repl ? repl + ' — ' : '') + mt.message, severity, why: 'grammar' },
            grammar: true,
          });
        } catch {}
      });
    }

    await runGrammar();
    gIssues.filter((g) => g.el).forEach((g) => marks.push(g));
    marks.sort((a, b) => (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    marks.forEach((x, i) => {
      if (x.el.classList.contains('lc-mark')) x.el.setAttribute('data-n', i + 1);
    });

    // ---------- panel ----------
    hideLoading();
    const errors = marks.filter((x) => x.rule.severity === 'error').length;
    const page = location.origin + location.pathname;
    const line = (x) =>
      (x.rule.severity === 'error' ? 'Error' : 'Style') + ': ' + x.found + ' → ' + x.rule.fix + ' ' + page;
    const panel = document.createElement('div');
    panel.id = 'lc-panel';
    panel.innerHTML =
      '<header><strong>Language</strong><div><button type="button" data-a="copy">Copy results</button><button type="button" data-a="clear">Clear</button></div></header><div class="sum"></div><div class="meta"></div><ol></ol>';
    panel.querySelector('.sum').textContent =
      marks.length +
      (marks.length === 1 ? ' issue' : ' issues') +
      ' (' +
      errors +
      (errors === 1 ? ' error, ' : ' errors, ') +
      (marks.length - errors) +
      ' style)';
    const gErr = gIssues.find((g) => g.error);
    const LANG_NAME = { de: 'German', fr: 'French', it: 'Italian' };
    panel.querySelector('.meta').textContent =
      'Language: ' +
      (LANG_NAME[LANG] || 'English') +
      '. Checked: ' +
      (root === document.body ? 'whole page' : 'main content') +
      '. Grammar: ' +
      (CONFIG.grammarServer
        ? gErr
          ? gErr.unreachable
            ? 'off, server unreachable'
            : 'server error'
          : 'on'
        : 'local rules only') +
      '.';
    if (gErr) {
      const w = document.createElement('div');
      w.className = 'meta';
      w.style.color = '#b86e00';
      w.textContent = gErr.msg;
      panel.querySelector('.meta').after(w);
    }
    const list = panel.querySelector('ol');
    marks.forEach((x) => {
      const li = document.createElement('li');
      const tag = document.createElement('span');
      tag.className = 'tag';
      tag.style.color = x.rule.severity === 'error' ? '#d62828' : '#b86e00';
      tag.textContent = x.rule.severity === 'error' ? 'Error' : 'Style';
      const was = document.createElement('span');
      was.className = 'was';
      was.textContent = x.found;
      li.append(tag, was, document.createTextNode(' → ' + x.rule.fix));
      li.addEventListener('click', () => {
        document.querySelectorAll('#lc-panel li.lc-active').forEach((o) => o.classList.remove('lc-active'));
        li.classList.add('lc-active');
        document.querySelectorAll('.lc-target').forEach((o) => o.classList.remove('lc-target'));
        x.el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        x.el.classList.add('lc-target');
        setTimeout(() => x.el.classList.remove('lc-target'), 1800);
      });
      list.appendChild(li);
    });
    panel.querySelector('[data-a="clear"]').addEventListener('click', () => window.__lcClear());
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
      var FILT =
        '<svg width="15" height="15" viewBox="0 -960 960 960" fill="currentColor"><path d="M441.15-260q-12.75 0-21.37-8.63-8.63-8.63-8.63-21.38 0-12.76 8.63-21.37 8.62-8.62 21.37-8.62h77.31q12.75 0 21.38 8.63 8.62 8.63 8.62 21.38 0 12.76-8.62 21.37-8.63 8.62-21.38 8.62h-77.31Zm-155-190q-12.75 0-21.37-8.63-8.62-8.63-8.62-21.38 0-12.76 8.62-21.37 8.62-8.62 21.37-8.62h387.31q12.75 0 21.38 8.63 8.62 8.63 8.62 21.38 0 12.76-8.62 21.37-8.63 8.62-21.38 8.62H286.15ZM170-640q-12.75 0-21.37-8.63-8.63-8.63-8.63-21.38 0-12.76 8.63-21.37Q157.25-700 170-700h620q12.75 0 21.37 8.63 8.63 8.63 8.63 21.38 0 12.76-8.63 21.37Q802.75-640 790-640H170Z"/></svg>';
      var filt = document.createElement('button');
      filt.type = 'button';
      filt.className = 'pz-ic';
      filt.setAttribute('aria-label', 'Options');
      filt.title = 'Options';
      filt.innerHTML = FILT;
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
      filt.addEventListener('click', (e) => {
        e.stopPropagation();
        clearResults();
        showOptions();
      });
      grp.appendChild(filt);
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
        '.pz-ic{cursor:pointer;border:0 !important;background:none !important;color:inherit;opacity:.75;border-radius:5px;padding:3px;display:inline-flex;align-items:center;line-height:0;box-shadow:none !important}.pz-ic svg *{fill:currentColor !important}.pz-ic:hover{opacity:1;background:rgba(255,255,255,.12)}#lc-panel .pz-copied,#lc-panel .pz-copied *{color:#39b36a !important;stroke:#39b36a !important;opacity:1 !important}';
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

    console.log('Language check (' + LANG + '): ' + marks.length + ' issues, ' + errors + ' errors.');
  }

  // ---------- options first: let the tester choose language and grammar before running ----------
  function showOptions() {
    const old = document.getElementById('lc-opts');
    if (old) old.remove();
    const htmlLang = (document.documentElement.lang || '').toLowerCase();
    const guessed = htmlLang.startsWith('de')
      ? 'de'
      : htmlLang.startsWith('fr')
        ? 'fr'
        : htmlLang.startsWith('it')
          ? 'it'
          : 'en';
    let grammarHost = 'the grammar server';
    try {
      grammarHost = new URL(GRAMMAR_SERVER).host;
    } catch {}
    const o = document.createElement('div');
    o.id = 'lc-opts';
    o.style.cssText =
      'position:fixed;right:16px;bottom:16px;z-index:2147483647;width:300px;background:#2c2c2c;color:#f2f2f4;border:1px solid #454545;border-radius:10px;box-shadow:0 6px 22px rgba(0,0,0,.45);font:13px/1.45 system-ui,sans-serif';
    o.innerHTML =
      '<div style="display:flex;align-items:center;gap:8px;padding:11px 13px;border-bottom:1px solid #3a3a3a">' +
      '<svg width="16" height="16" viewBox="0 -960 960 960" fill="currentColor"><path d="M441.15-260q-12.75 0-21.37-8.63-8.63-8.63-8.63-21.38 0-12.76 8.63-21.37 8.62-8.62 21.37-8.62h77.31q12.75 0 21.38 8.63 8.62 8.63 8.62 21.38 0 12.76-8.62 21.37-8.63 8.62-21.38 8.62h-77.31Zm-155-190q-12.75 0-21.37-8.63-8.62-8.63-8.62-21.38 0-12.76 8.62-21.37 8.62-8.62 21.37-8.62h387.31q12.75 0 21.38 8.63 8.62 8.63 8.62 21.38 0 12.76-8.62 21.37-8.63 8.62-21.38 8.62H286.15ZM170-640q-12.75 0-21.37-8.63-8.63-8.63-8.63-21.38 0-12.76 8.63-21.37Q157.25-700 170-700h620q12.75 0 21.37 8.63 8.63 8.63 8.63 21.38 0 12.76-8.63 21.37Q802.75-640 790-640H170Z"/></svg>' +
      '<strong style="flex:1">Language check options</strong>' +
      '<button type="button" data-o="x" aria-label="Close" style="border:0;background:none;color:#aaa;font-size:18px;line-height:1;cursor:pointer">&#215;</button>' +
      '</div>' +
      '<div style="padding:13px">' +
      '<label style="display:block;margin-bottom:10px">Language' +
      '<select data-o="lang" style="width:100%;margin-top:4px;background:#383838;color:#f2f2f4;border:1px solid #4a4a4a;border-radius:6px;padding:6px">' +
      '<option value="auto">Auto (page is ' +
      ({ de: 'German', fr: 'French', it: 'Italian' }[guessed] || 'English') +
      ')</option>' +
      '<option value="en">English</option>' +
      '<option value="de">German</option>' +
      '<option value="fr">French</option>' +
      '<option value="it">Italian</option>' +
      '</select>' +
      '</label>' +
      '<label style="display:flex;align-items:flex-start;gap:8px;margin-bottom:6px;cursor:pointer">' +
      '<input type="checkbox" data-o="grammar" checked style="margin-top:3px">' +
      '<span>Grammar via LanguageTool <span style="color:var(--muted,#9aa)">(sends this page\u2019s text to ' +
      grammarHost +
      ' when you press Run)</span></span>' +
      '</label>' +
      '<div style="display:flex;gap:8px;margin-top:12px">' +
      '<button type="button" data-o="run" style="flex:1;border:0;background:#1f4fd1;color:#fff;border-radius:7px;padding:8px;font:600 13px system-ui;cursor:pointer">Run</button>' +
      '</div>' +
      '</div>';
    document.body.appendChild(o);
    const langSel = o.querySelector('[data-o="lang"]');
    o.querySelector('[data-o="x"]').addEventListener('click', () => o.remove());
    o.querySelector('[data-o="run"]').addEventListener('click', () => {
      CONFIG.language = langSel.value;
      CONFIG.grammarServer = o.querySelector('[data-o="grammar"]').checked ? GRAMMAR_SERVER : '';
      o.remove();
      runCheck();
    });
  }

  // Options reruns the check, so it clears the results but keeps window.__lcClear for the X.
  const clearResults = () => {
    hideLoading();
    document.getElementById('lc-opts')?.remove();
    document.querySelectorAll('.lc-target').forEach((el) => el.classList.remove('lc-target'));
    document.querySelectorAll('.lc-mark').forEach((span) => {
      const p = span.parentNode;
      while (span.firstChild) p.insertBefore(span.firstChild, span);
      p.removeChild(span);
      p.normalize();
    });
    document.querySelectorAll('.lc-flag').forEach((el) => el.classList.remove('lc-flag'));
    document.getElementById('lc-panel')?.remove();
    document.getElementById('lc-style')?.remove();
  };
  window.__lcClear = () => {
    clearResults();
    delete window.__lcClear;
  };
  showOptions();
})();
