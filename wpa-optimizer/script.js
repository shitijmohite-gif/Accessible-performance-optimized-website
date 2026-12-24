(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const byteLen = (s) => new TextEncoder().encode(s).length;
  const fmtBytes = (n) =>
    n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(2)} MB`;
  const pct = (before, after) => (before ? Math.round((1 - after / before) * 100) : 0);

  function initNav() {
    const toggle = $('#nav-toggle');
    const nav = $('#site-nav');

    toggle.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        nav.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.focus();
      }
    });
    $$('a', nav).forEach((a) =>
      a.addEventListener('click', () => {
        nav.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      })
    );

    const links = new Map($$('a', nav).map((a) => [a.getAttribute('href').slice(1), a]));
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((en) => {
            if (en.isIntersecting && links.has(en.target.id)) {
              links.forEach((a) => a.removeAttribute('aria-current'));
              links.get(en.target.id).setAttribute('aria-current', 'true');
            }
          });
        },
        { rootMargin: '-40% 0px -55% 0px' }
      );
      links.forEach((_, id) => {
        const section = document.getElementById(id);
        if (section) io.observe(section);
      });
    }
  }

  let lcp = null;
  let cls = 0;

  function observeVitals() {
    if (!('PerformanceObserver' in window)) return;
    try {
      new PerformanceObserver((list) => {
        const entries = list.getEntries();
        lcp = entries[entries.length - 1].startTime;
      }).observe({ type: 'largest-contentful-paint', buffered: true });
    } catch (e) {}
    try {
      new PerformanceObserver((list) => {
        list.getEntries().forEach((en) => { if (!en.hadRecentInput) cls += en.value; });
      }).observe({ type: 'layout-shift', buffered: true });
    } catch (e) {}
  }

  function measure() {
    const nav = performance.getEntriesByType('navigation')[0];
    const res = performance.getEntriesByType('resource');
    const set = (id, text) => { $(id).textContent = text; };

    if (!nav) {
      ['#m-load', '#m-dcl', '#m-size', '#m-req', '#m-lcp', '#m-cls'].forEach((id) => set(id, 'Not supported'));
      return;
    }
    const loadEnd = nav.loadEventEnd > 0 ? nav.loadEventEnd : performance.now();
    set('#m-load', `${(loadEnd / 1000).toFixed(2)} s`);
    set('#m-dcl', `${(nav.domContentLoadedEventEnd / 1000).toFixed(2)} s`);

    const total = (nav.transferSize || 0) + res.reduce((sum, r) => sum + (r.transferSize || 0), 0);
    set('#m-size', total > 0 ? fmtBytes(total) : 'n/a');
    set('#m-req', String(res.length + 1));
    set('#m-lcp', lcp === null ? 'n/a' : `${(lcp / 1000).toFixed(2)} s`);
    set('#m-cls', cls.toFixed(3));
  }

  function initMetrics() {
    observeVitals();
    const run = () => setTimeout(measure, 300);
    if (document.readyState === 'complete') run();
    else window.addEventListener('load', run);
    $('#remeasure').addEventListener('click', measure);
  }

  const SIM = {
    before: { load: '4.8 s', size: '3.9 MB', req: '78', score: 38 },
    after: { load: '1.2 s', size: '420 KB', req: '18', score: 96 },
  };

  function initSimulated() {
    const bBefore = $('#sim-before');
    const bAfter = $('#sim-after');
    function show(mode) {
      const d = SIM[mode];
      $('#s-load').textContent = d.load;
      $('#s-size').textContent = d.size;
      $('#s-req').textContent = d.req;
      $('#s-score-text').textContent = `${d.score} / 100`;
      const meter = $('#s-score');
      meter.value = d.score;
      meter.textContent = String(d.score);
      bBefore.setAttribute('aria-pressed', String(mode === 'before'));
      bAfter.setAttribute('aria-pressed', String(mode === 'after'));
    }
    bBefore.addEventListener('click', () => show('before'));
    bAfter.addEventListener('click', () => show('after'));
  }

  function initLazyDemo() {
    const imgs = $$('#lazy-box img');
    const log = $('#lazy-log');
    const count = $('#lazy-count');
    const start = performance.now();
    let loaded = 0;
    imgs.forEach((img) => {
      const done = () => {
        loaded += 1;
        count.textContent = `${loaded} of ${imgs.length} images loaded`;
        const li = document.createElement('li');
        li.textContent = `${img.dataset.name} loaded after ${Math.round(performance.now() - start)} ms`;
        log.appendChild(li);
      };
      if (img.complete && img.naturalWidth > 0) done();
      else img.addEventListener('load', done, { once: true });
    });
    count.textContent = `${loaded} of ${imgs.length} images loaded`;
  }

  const SAMPLE_CSS_MIN = `/* Card styles */
.card {
  border: 1px solid #cbd5e1;
  border-radius: 12px;
  padding: 1rem;
}

/* Button styles */
.button {
  color: #ffffff;
  background: #0b57d0;
}
`;

  const SAMPLE_JS_MIN = `// Add two numbers and show the result
function addNumbers(a, b) {
  /* the sum */
  const total = a + b;
  return total;
}

const message = "Total: " + addNumbers(2, 3); // 5
console.log(message);
`;

  function minifyCSS(src) {
    return src
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\s+/g, ' ')
      .replace(/\s*([{}:;,>])\s*/g, '$1')
      .replace(/;}/g, '}')
      .trim();
  }

  function minifyJS(src) {
    let out = '';
    let i = 0;
    const n = src.length;
    const isWord = (ch) => !!ch && /[\w$]/.test(ch);
    while (i < n) {
      const c = src[i];
      const d = src[i + 1];
      if (c === '"' || c === "'" || c === '`') {            
        let j = i + 1;
        while (j < n && src[j] !== c) { if (src[j] === '\\') j++; j++; }
        out += src.slice(i, j + 1);
        i = j + 1;
      } else if (c === '/' && d === '/') {                  
        while (i < n && src[i] !== '\n') i++;
      } else if (c === '/' && d === '*') {                
        const end = src.indexOf('*/', i + 2);
        i = end < 0 ? n : end + 2;
      } else if (c === '\n') {                              
        if (out && out[out.length - 1] !== '\n') out += '\n';
        i++;
      } else if (c === ' ' || c === '\t' || c === '\r') {   
        let j = i;
        while (j < n && (src[j] === ' ' || src[j] === '\t' || src[j] === '\r')) j++;
        const prev = out[out.length - 1];
        const next = src[j];
        const needSpace = (isWord(prev) && isWord(next)) || ((prev === '+' || prev === '-') && prev === next);
        if (needSpace) out += ' ';
        i = j;
      } else {
        out += c;
        i++;
      }
    }
    return out.trim();
  }

  function dedupeCSS(src) {
    const clean = src.replace(/\/\*[\s\S]*?\*\//g, '');
    const rules = new Map();
    let removedDecl = 0;
    let mergedBlocks = 0;
    const re = /([^{}]+)\{([^{}]*)\}/g;
    let m;
    while ((m = re.exec(clean))) {
      const sel = m[1].trim().replace(/\s+/g, ' ');
      if (!sel) continue;
      if (rules.has(sel)) mergedBlocks++;
      const decls = rules.get(sel) || new Map();
      m[2].split(';').forEach((d) => {
        const k = d.indexOf(':');
        if (k < 0) return;
        const prop = d.slice(0, k).trim().toLowerCase();
        const val = d.slice(k + 1).trim();
        if (!prop) return;
        if (decls.has(prop)) removedDecl++;
        decls.set(prop, val);
      });
      rules.set(sel, decls);
    }
    const groups = new Map();
    rules.forEach((decls, sel) => {
      const key = Array.from(decls, ([p, v]) => `${p}: ${v};`).join('\n');
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(sel);
    });
    let combined = 0;
    let out = '';
    groups.forEach((sels, key) => {
      combined += sels.length - 1;
      out += `${sels.join(',\n')} {\n${key.split('\n').map((l) => '  ' + l).join('\n')}\n}\n\n`;
    });
    return { css: out.trim(), removedDecl, mergedBlocks, combined };
  }

  function initOptimizers() {
    const minLang = $('#min-lang');
    const minIn = $('#min-in');
    const minOut = $('#min-out');
    const minStats = $('#min-stats');

    minIn.value = SAMPLE_CSS_MIN;
    $('#min-sample').addEventListener('click', () => {
      minIn.value = minLang.value === 'css' ? SAMPLE_CSS_MIN : SAMPLE_JS_MIN;
    });
    minLang.addEventListener('change', () => {
      minIn.value = minLang.value === 'css' ? SAMPLE_CSS_MIN : SAMPLE_JS_MIN;
    });
    $('#min-run').addEventListener('click', () => {
      const src = minIn.value;
      if (!src.trim()) { minStats.textContent = 'Please enter some code first.'; return; }
      const result = minLang.value === 'css' ? minifyCSS(src) : minifyJS(src);
      minOut.value = result;
      const a = byteLen(src);
      const b = byteLen(result);
      minStats.textContent = `Original ${fmtBytes(a)} → minified ${fmtBytes(b)} (${pct(a, b)}% smaller). Calculated from the text you entered.`;
    });

    const SAMPLE_DUP = `.btn { color: #fff; background: #0b57d0; padding: 8px 16px; }
.card { border: 1px solid #ccc; padding: 16px; }
.btn { color: #fff; border-radius: 4px; }
.panel { border: 1px solid #ccc; padding: 16px; }
.card { padding: 16px; }
h2 { margin: 0 0 8px; margin: 0 0 8px; }`;
    const ddIn = $('#dd-in');
    ddIn.value = SAMPLE_DUP;
    $('#dd-sample').addEventListener('click', () => { ddIn.value = SAMPLE_DUP; });
    $('#dd-run').addEventListener('click', () => {
      const src = ddIn.value;
      if (!src.trim()) { $('#dd-stats').textContent = 'Please enter some CSS first.'; return; }
      const r = dedupeCSS(src);
      $('#dd-out').value = r.css;
      $('#dd-stats').textContent =
        `Merged ${r.mergedBlocks} repeated selector block(s), removed ${r.removedDecl} duplicate declaration(s), ` +
        `combined ${r.combined} selector(s) with identical rules. Size ${fmtBytes(byteLen(src))} → ${fmtBytes(byteLen(r.css))}. ` +
        `(Simple tool: does not handle @media blocks.)`;
    });
  }

  const SAMPLE_BAD_HTML = `<html>
<head></head>
<body>
  <div class="top">
    <h1>My Shop</h1>
    <h1>Welcome</h1>
    <div onclick="go()">Buy now</div>
  </div>

  <h3>Our products</h3>
  <img src="photo-4000x3000.jpg">
  <img src="shoes.png" alt="shoes.png">

  <p style="color:#999999; background-color:#ffffff">Light grey text on white</p>

  <form>
    <input type="text" placeholder="Your email">
    <label>Name <input type="text"></label>
    <input type="text" id="age">
    <button></button>
  </form>

  <a>Read more</a>
  <span role="buton" tabindex="5">Click me</span>
  <div aria-labelledby="missing-id" aria-foo="bar">Details</div>
  <button aria-hidden="true">Hidden but focusable</button>
  <center>Old style</center>
  <table><tr><td>Name</td><td>Price</td></tr></table>
</body>
</html>`;

  const VALID_ROLES = new Set(('alert alertdialog application article banner button cell checkbox columnheader combobox ' +
    'complementary contentinfo definition dialog directory document feed figure form grid gridcell group heading img link ' +
    'list listbox listitem log main marquee math menu menubar menuitem menuitemcheckbox menuitemradio navigation none note ' +
    'option presentation progressbar radio radiogroup region row rowgroup rowheader scrollbar search searchbox separator ' +
    'slider spinbutton status switch tab table tablist tabpanel term textbox timer toolbar tooltip tree treegrid treeitem').split(' '));

  const VALID_ARIA = new Set(('activedescendant atomic autocomplete busy checked colcount colindex colspan controls current ' +
    'describedby description details disabled errormessage expanded flowto haspopup hidden invalid keyshortcuts label ' +
    'labelledby level live modal multiline multiselectable orientation owns placeholder posinset pressed readonly relevant ' +
    'required roledescription rowcount rowindex rowspan selected setsize sort valuemax valuemin valuenow valuetext').split(' '));

  const IMPLICIT_ROLE = { button: 'button', nav: 'navigation', main: 'main', header: 'banner', footer: 'contentinfo',
    ul: 'list', ol: 'list', li: 'listitem', form: 'form', aside: 'complementary', table: 'table' };

  const FOCUSABLE = 'a[href],button,input:not([type="hidden"]),select,textarea,summary,[tabindex]:not([tabindex="-1"])';
  const NATIVE_INTERACTIVE = new Set(['A', 'BUTTON', 'INPUT', 'SELECT', 'TEXTAREA', 'SUMMARY']);
  const CATEGORIES = ['Images', 'Forms', 'Headings', 'Colour contrast', 'Keyboard navigation', 'Semantic HTML', 'ARIA'];

  function tagOf(el) {
    const html = el.outerHTML || `<${el.tagName.toLowerCase()}>`;
    const end = html.indexOf('>');
    const tag = html.slice(0, end + 1);
    return tag.length > 140 ? tag.slice(0, 137) + '…>' : tag;
  }

  function resolveColor(value) {
    if (!value) return null;
    const probe = document.createElement('span');
    probe.style.color = value;
    if (!probe.style.color) return null;
    probe.style.display = 'none';
    document.body.appendChild(probe);
    const computed = getComputedStyle(probe).color;
    probe.remove();
    const m = computed.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(/[ ,/]+/).filter(Boolean).map(parseFloat);
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  }
  function luminance({ r, g, b }) {
    const ch = [r, g, b].map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  }
  function contrastRatio(c1, c2) {
    const l1 = luminance(c1);
    const l2 = luminance(c2);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }
  const toHex = (c) => '#' + [c.r, c.g, c.b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

  function fontPx(value) {
    if (!value) return null;
    const m = String(value).match(/([\d.]+)\s*(px|pt|rem|em)?/);
    if (!m) return null;
    const n = parseFloat(m[1]);
    switch (m[2]) {
      case 'pt': return n * 1.333;
      case 'rem': case 'em': return n * 16;
      default: return n;
    }
  }

  function hasOwnText(el) {
    return Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim());
  }

  function runChecks(doc, opts) {
    const issues = [];
    const add = (category, severity, el, message, fix) =>
      issues.push({ category, severity, snippet: el ? tagOf(el) : '', message, fix });
    const root = doc.body || doc.documentElement;
    const inScope = (el) => !(opts.ignore && opts.ignore.contains(el));
    const all = Array.from(root.querySelectorAll('*')).filter(inScope);
    const q = (sel) => Array.from(root.querySelectorAll(sel)).filter(inScope);

    q('img').forEach((img) => {
      if (!img.hasAttribute('alt')) {
        add('Images', 'error', img, 'Image has no alt attribute.',
          'Add alt text that describes the image, e.g. alt="Red running shoes". For purely decorative images use alt="".');
      } else {
        const alt = img.getAttribute('alt').trim();
        if (/\.(png|jpe?g|gif|svg|webp)$/i.test(alt) || /^(image|photo|picture|img|graphic)$/i.test(alt)) {
          add('Images', 'warning', img, `Alt text "${alt}" is not descriptive.`,
            'Describe what the image shows or what it is for, instead of using a file name or a generic word.');
        }
      }
    });
    q('input[type="image"]:not([alt]), area:not([alt])').forEach((el) =>
      add('Images', 'error', el, 'Image button or map area has no alt text.', 'Add an alt attribute that describes the action or link target.'));

    const labelledBy = (el) => {
      if (el.getAttribute('aria-label') && el.getAttribute('aria-label').trim()) return true;
      const lb = el.getAttribute('aria-labelledby');
      if (lb && lb.split(/\s+/).some((id) => doc.getElementById(id))) return true;
      if (el.id && Array.from(doc.querySelectorAll('label[for]')).some((l) => l.getAttribute('for') === el.id)) return true;
      const wrap = el.closest('label');
      return !!(wrap && wrap.textContent.trim());
    };
    q('input, select, textarea').forEach((el) => {
      const type = (el.getAttribute('type') || 'text').toLowerCase();
      if (['hidden', 'submit', 'button', 'reset', 'image'].includes(type)) return;
      if (!labelledBy(el)) {
        const hasPlaceholder = el.getAttribute('placeholder');
        add('Forms', 'error', el,
          hasPlaceholder ? 'Form field has a placeholder but no label. Placeholders disappear when typing and are not reliable labels.'
                         : 'Form field has no associated label.',
          'Add <label for="id">Text</label> with a matching id on the field, or wrap the field inside a <label>.');
      }
    });

    const headings = q('h1,h2,h3,h4,h5,h6,[role="heading"]');
    const h1s = headings.filter((h) => h.tagName === 'H1');
    if (headings.length && opts.full && !h1s.length) {
      add('Headings', 'error', null, 'The page has no h1 heading.', 'Add one h1 that describes the main topic of the page.');
    }
    if (h1s.length > 1) {
      add('Headings', 'warning', h1s[1], `The page has ${h1s.length} h1 headings.`, 'Use a single h1 and make other headings h2–h6.');
    }
    let prev = 0;
    headings.forEach((h) => {
      const level = /^H[1-6]$/.test(h.tagName) ? Number(h.tagName[1]) : Number(h.getAttribute('aria-level')) || 2;
      if (!h.textContent.trim()) add('Headings', 'error', h, 'Heading is empty.', 'Add heading text or remove the element.');
      if (prev && level > prev + 1) {
        add('Headings', 'warning', h, `Heading level skips from h${prev} to h${level}.`,
          `Use h${prev + 1} here so the outline has no gaps, and style it with CSS if it needs to look different.`);
      }
      prev = level;
    });

    const seen = new Set();
    let contrastChecked = 0;
    const checkContrast = (el, fg, bg, sizePx, bold) => {
      if (!fg || !bg) return;
      contrastChecked++;
      const ratio = contrastRatio(fg, bg);
      const large = sizePx >= 24 || (sizePx >= 18.66 && bold);
      const need = large ? 3 : 4.5;
      const key = `${toHex(fg)}|${toHex(bg)}|${large}`;
      if (ratio < need && !seen.has(key)) {
        seen.add(key);
        add('Colour contrast', 'error', el,
          `Text ${toHex(fg)} on ${toHex(bg)} has a contrast ratio of ${ratio.toFixed(2)}:1; ${need}:1 is required${large ? ' for large text' : ''}.`,
          'Darken the text or lighten the background until the ratio reaches the required value (use the calculator below).');
      }
    };
    if (opts.live) {
      all.slice(0, 1500).forEach((el) => {
        if (['SCRIPT', 'STYLE', 'NOSCRIPT', 'SVG', 'OPTION'].includes(el.tagName.toUpperCase()) || !hasOwnText(el)) return;
        const cs = getComputedStyle(el);
        if (cs.visibility === 'hidden' || cs.display === 'none' || (el.offsetParent === null && cs.position !== 'fixed')) return;
        const fg = resolveColor(cs.color);
        let bg = null;
        for (let node = el; node && node.nodeType === 1; node = node.parentElement) {
          const c = resolveColor(getComputedStyle(node).backgroundColor);
          if (c && c.a > 0) { bg = c; break; }
        }
        bg = bg || { r: 255, g: 255, b: 255, a: 1 };
        checkContrast(el, fg, bg, parseFloat(cs.fontSize), parseInt(cs.fontWeight, 10) >= 700);
      });
    } else {
      all.forEach((el) => {
        if (!hasOwnText(el)) return;
        let fg = null;
        let bg = null;
        for (let node = el; node && node.nodeType === 1; node = node.parentElement) {
          if (!fg && node.style && node.style.color) fg = resolveColor(node.style.color);
          if (!bg && node.style && (node.style.backgroundColor || node.style.background)) {
            bg = resolveColor(node.style.backgroundColor || node.style.background);
          }
        }
        if (!fg) return;
        const w = el.style.fontWeight;
        checkContrast(el, fg, bg || { r: 255, g: 255, b: 255, a: 1 }, fontPx(el.style.fontSize) || 16, w === 'bold' || parseInt(w, 10) >= 700);
      });
      if (!contrastChecked) {
        add('Colour contrast', 'info', null, 'No inline colour styles were found, so contrast could not be tested for the pasted HTML.',
          'Use "Check this page" for computed styles, or test colours with the contrast calculator.');
      }
    }

    q('[tabindex]').forEach((el) => {
      if (parseInt(el.getAttribute('tabindex'), 10) > 0) {
        add('Keyboard navigation', 'warning', el, 'Positive tabindex changes the natural tab order.',
          'Use tabindex="0" (or none) and arrange elements in a logical order in the HTML.');
      }
    });
    q('[onclick]').forEach((el) => {
      if (!NATIVE_INTERACTIVE.has(el.tagName)) {
        add('Keyboard navigation', 'error', el, 'Click handler on a non-interactive element: keyboard users cannot activate it.',
          'Use a real <button> (or <a href>). It is focusable and works with Enter/Space automatically.');
      }
    });
    q('[role="button"], [role="link"]').forEach((el) => {
      if (!NATIVE_INTERACTIVE.has(el.tagName) && !el.hasAttribute('tabindex')) {
        add('Keyboard navigation', 'error', el, `Element with role="${el.getAttribute('role')}" is not keyboard focusable.`,
          'Prefer a native <button> or <a href>. Otherwise add tabindex="0" and Enter/Space key handlers.');
      }
    });
    q('a:not([href])').forEach((el) => {
      if (!el.hasAttribute('role') && !el.hasAttribute('name') && !el.id) {
        add('Keyboard navigation', 'warning', el, 'Link has no href, so it cannot be focused or activated with the keyboard.',
          'Add a real href, or use a <button> if it performs an action.');
      }
    });
    const focusables = q(FOCUSABLE).length;
    if (focusables) {
      add('Keyboard navigation', 'info', null, `${focusables} keyboard-focusable element(s) found.`,
        'Manual check: press Tab through the page. Every control must be reachable, in a logical order, with a clearly visible focus indicator.');
    }

    if (opts.full) {
      const htmlEl = doc.documentElement;
      if (!htmlEl.getAttribute('lang')) add('Semantic HTML', 'error', htmlEl, 'The <html> element has no lang attribute.', 'Add lang="en" (or the page language) so screen readers use the right pronunciation.');
      if (!doc.title || !doc.title.trim()) add('Semantic HTML', 'warning', null, 'The page has no <title>.', 'Add a short, unique <title> inside <head>.');
      if (!q('main, [role="main"]').length) add('Semantic HTML', 'warning', null, 'No <main> landmark found.', 'Wrap the primary content in <main> so users can jump to it.');
      if (!q('header, [role="banner"]').length) add('Semantic HTML', 'info', null, 'No <header> landmark found.', 'Use <header> for the site heading area.');
      if (!q('footer, [role="contentinfo"]').length) add('Semantic HTML', 'info', null, 'No <footer> landmark found.', 'Use <footer> for closing information and links.');
    }
    const divs = q('div').length;
    if (divs >= 3 && !q('header,nav,main,footer,section,article,aside').length) {
      add('Semantic HTML', 'warning', null, `${divs} <div> elements and no semantic landmarks.`,
        'Replace generic divs with <header>, <nav>, <main>, <section>, <article> and <footer> where they fit.');
    }
    q('center, font, marquee, blink, big').forEach((el) =>
      add('Semantic HTML', 'warning', el, `<${el.tagName.toLowerCase()}> is an obsolete element.`, 'Use semantic elements and CSS for presentation.'));
    q('table').forEach((t) => {
      if (!t.querySelector('th')) add('Semantic HTML', 'warning', t, 'Data table has no header cells.', 'Use <th scope="col"> or <th scope="row"> and add a <caption>.');
    });
    q('b, i').forEach((el) => {
      add('Semantic HTML', 'info', el, `<${el.tagName.toLowerCase()}> only changes appearance.`, `Use <${el.tagName === 'B' ? 'strong' : 'em'}> when you mean importance or emphasis.`);
    });
    q('button, a[href]').forEach((el) => {
      const name = (el.textContent || '').trim() || el.getAttribute('aria-label') || el.getAttribute('title') ||
        (el.querySelector('img[alt]:not([alt=""])') ? 'img' : '') || el.getAttribute('aria-labelledby');
      if (!name) {
        add('Semantic HTML', 'error', el, `<${el.tagName.toLowerCase()}> has no accessible name.`, 'Add visible text or an aria-label that says what it does.');
      }
    });

    q('[role]').forEach((el) => {
      const roles = el.getAttribute('role').trim().toLowerCase().split(/\s+/);
      const role = roles[0];
      if (!VALID_ROLES.has(role)) {
        add('ARIA', 'error', el, `"${role}" is not a valid ARIA role.`, 'Check the spelling or use a native HTML element instead of a role.');
      } else if (IMPLICIT_ROLE[el.tagName.toLowerCase()] === role) {
        add('ARIA', 'info', el, `Redundant role="${role}" on <${el.tagName.toLowerCase()}>.`, 'Remove the role; the element already has this meaning.');
      }
    });
    all.forEach((el) => {
      Array.from(el.attributes).forEach((a) => {
        if (a.name.startsWith('aria-') && !VALID_ARIA.has(a.name.slice(5))) {
          add('ARIA', 'error', el, `"${a.name}" is not a valid ARIA attribute.`, 'Check the spelling against the WAI-ARIA specification, or remove it.');
        }
      });
      ['aria-labelledby', 'aria-describedby', 'aria-controls'].forEach((attr) => {
        const v = el.getAttribute(attr);
        if (v && v.split(/\s+/).some((id) => id && !doc.getElementById(id))) {
          add('ARIA', 'error', el, `${attr} points to an id that does not exist.`, 'Make sure every referenced id exists in the page.');
        }
      });
      if (el.hasAttribute('aria-label') && !el.getAttribute('aria-label').trim()) {
        add('ARIA', 'warning', el, 'Empty aria-label.', 'Provide a meaningful label or remove the attribute.');
      }
      if (el.getAttribute('aria-hidden') === 'true' && (el.matches(FOCUSABLE) || el.querySelector(FOCUSABLE))) {
        add('ARIA', 'error', el, 'aria-hidden="true" on (or around) a focusable element.', 'Hidden content must not be focusable. Remove aria-hidden or use the hidden attribute / tabindex="-1".');
      }
    });

    return issues;
  }

  function renderResults(issues, label) {
    const box = $('#chk-results');
    box.textContent = '';
    const counts = { error: 0, warning: 0, info: 0 };
    issues.forEach((i) => counts[i.severity]++);

    const summary = document.createElement('div');
    summary.className = 'summary-row';
    [['Errors', counts.error], ['Warnings', counts.warning], ['Notes', counts.info]].forEach(([t, n]) => {
      const s = document.createElement('span');
      s.textContent = `${t}: ${n}`;
      summary.appendChild(s);
    });
    box.appendChild(summary);

    CATEGORIES.forEach((cat) => {
      const list = issues.filter((i) => i.category === cat);
      const sec = document.createElement('section');
      sec.className = 'result-cat';
      const h = document.createElement('h4');
      h.textContent = cat;
      sec.appendChild(h);
      if (!list.length) {
        const p = document.createElement('p');
        p.className = 'pass';
        p.textContent = '✓ Passed: no issues found in this category.';
        sec.appendChild(p);
      } else {
        const ul = document.createElement('ul');
        ul.className = 'issues';
        list.forEach((i) => {
          const li = document.createElement('li');
          li.className = 'issue';
          const badge = document.createElement('span');
          badge.className = `sev sev-${i.severity}`;
          badge.textContent = i.severity === 'info' ? 'Note' : i.severity;
          const msg = document.createElement('span');
          msg.textContent = i.message;
          li.append(badge, msg);
          if (i.snippet) {
            const code = document.createElement('code');
            code.className = 'snippet';
            code.textContent = i.snippet;
            li.appendChild(code);
          }
          const fix = document.createElement('p');
          fix.className = 'fix';
          const strong = document.createElement('strong');
          strong.textContent = 'How to fix: ';
          fix.append(strong, i.fix);
          li.appendChild(fix);
          ul.appendChild(li);
        });
        sec.appendChild(ul);
      }
      box.appendChild(sec);
    });

    $('#chk-status').textContent =
      `Check of ${label} complete: ${counts.error} error(s), ${counts.warning} warning(s), ${counts.info} note(s).`;
  }

  function initChecker() {
    const input = $('#chk-in');
    input.value = SAMPLE_BAD_HTML;
    $('#chk-sample').addEventListener('click', () => { input.value = SAMPLE_BAD_HTML; });

    $('#chk-run').addEventListener('click', () => {
      const src = input.value.trim();
      if (!src) { $('#chk-status').textContent = 'Please paste some HTML first.'; return; }
      const doc = new DOMParser().parseFromString(src, 'text/html');
      const full = /<html[\s>]|<!doctype/i.test(src);
      renderResults(runChecks(doc, { live: false, full }), 'the pasted HTML');
    });

    $('#chk-page').addEventListener('click', () => {
      renderResults(runChecks(document, { live: true, full: true, ignore: $('#chk-results') }), 'this page');
    });
  }

  function initContrast() {
    const fgIn = $('#cc-fg');
    const bgIn = $('#cc-bg');
    const preview = $('#cc-preview');
    const result = $('#cc-result');

    function paint() {
      preview.style.color = fgIn.value;
      preview.style.backgroundColor = bgIn.value;
    }
    function calc() {
      paint();
      const ratio = contrastRatio(resolveColor(fgIn.value), resolveColor(bgIn.value));
      const mark = (ok) => (ok ? 'Pass' : 'Fail');
      result.textContent =
        `Contrast ratio ${ratio.toFixed(2)}:1. ` +
        `AA normal text: ${mark(ratio >= 4.5)}. AA large text: ${mark(ratio >= 3)}. ` +
        `AAA normal text: ${mark(ratio >= 7)}. AAA large text: ${mark(ratio >= 4.5)}.`;
    }
    fgIn.addEventListener('input', paint);
    bgIn.addEventListener('input', paint);
    fgIn.addEventListener('change', calc);
    bgIn.addEventListener('change', calc);
    calc();
  }

  function initForm() {
    const form = $('#fb-form');
    const summary = $('#fb-errors');
    const success = $('#fb-success');
    const fields = [
      { id: 'fb-name', err: 'fb-name-err', label: 'Name', test: (v) => v.trim().length > 0, msg: 'Enter your name.' },
      { id: 'fb-email', err: 'fb-email-err', label: 'Email', test: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()), msg: 'Enter a valid email address, like name@example.com.' },
      { id: 'fb-msg', err: 'fb-msg-err', label: 'Message', test: (v) => v.trim().length >= 10, msg: 'Enter a message of at least 10 characters.' },
    ];

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      success.hidden = true;
      const problems = [];
      fields.forEach((f) => {
        const input = document.getElementById(f.id);
        const err = document.getElementById(f.err);
        if (f.test(input.value)) {
          input.removeAttribute('aria-invalid');
          err.hidden = true;
          err.textContent = '';
        } else {
          input.setAttribute('aria-invalid', 'true');
          err.hidden = false;
          err.textContent = f.msg;
          problems.push(f);
        }
      });

      if (problems.length) {
        summary.textContent = '';
        const p = document.createElement('p');
        p.textContent = `There ${problems.length === 1 ? 'is 1 problem' : `are ${problems.length} problems`} with your form:`;
        const ul = document.createElement('ul');
        problems.forEach((f) => {
          const li = document.createElement('li');
          const a = document.createElement('a');
          a.href = `#${f.id}`;
          a.textContent = `${f.label}: ${f.msg}`;
          a.addEventListener('click', (ev) => { ev.preventDefault(); document.getElementById(f.id).focus(); });
          li.appendChild(a);
          ul.appendChild(li);
        });
        summary.append(p, ul);
        summary.hidden = false;
        summary.focus();
      } else {
        summary.hidden = true;
        success.textContent = 'Thank you! Your feedback was validated successfully (demo only: nothing was sent).';
        success.hidden = false;
        form.reset();
        success.focus();
      }
    });
  }

  function initPrint() {
    $('#print-report').addEventListener('click', () => {
      document.body.classList.add('print-report-only');
      window.print();
    });
    window.addEventListener('afterprint', () => document.body.classList.remove('print-report-only'));
  }

  initNav();
  initMetrics();
  initSimulated();
  initLazyDemo();
  initOptimizers();
  initChecker();
  initContrast();
  initForm();
  initPrint();
})();
