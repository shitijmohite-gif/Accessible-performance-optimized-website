# Web Performance and Accessibility Optimizer

A responsive demo dashboard about web performance and accessibility, built with plain HTML, CSS and JavaScript (no libraries).

## Project structure

```
index.html     Page structure and content
style.css      Styling (white and blue theme, responsive, print rules)
script.js      All interactive features
report.md      Written project report
assets/        logo.svg, hero.svg, sample-1.svg, sample-2.svg, sample-3.svg
```

## How to run locally

### Option 1: Open the file (quickest)
1. Download or unzip the project folder.
2. Double-click `index.html` (or right-click, then "Open with", then Chrome/Edge/Firefox).

Everything works this way, but "Transferred size" in the performance panel may show "n/a".

### Option 2: Run a local server (recommended for real measurements)
1. Install Python 3 from python.org if you do not have it.
2. Open a terminal in the project folder.
3. Run: `python -m http.server 8000` (on some systems use `python3`)
4. Open http://localhost:8000 in your browser.
5. Press `Ctrl + C` in the terminal to stop the server.

With VS Code you can also install the "Live Server" extension, right-click `index.html` and choose "Open with Live Server".

## How to use the app

1. **Home**: read the overview and click **Get Started**.
2. **Performance**: see real measurements for this page, switch the simulated before/after data, scroll the lazy-loading demo, and try the CSS de-duplicator and the minifier.
3. **Accessibility**: click **Load sample with problems**, then **Check pasted HTML**. Or click **Check this page**. Try the contrast calculator.
4. **Compare / Testing**: see the before/after code and links to Lighthouse, WebPageTest, WAVE and Axe.
5. **Report**: click **Print or save as PDF**, then choose "Save as PDF" as the destination.

## Real vs simulated data

| Item | Type |
|---|---|
| Load time, DOM ready, transfer size, requests, LCP, CLS | **Real** (browser Performance API) |
| Accessibility checker, contrast calculator, minifier, CSS de-duplicator | **Real** (run on your input) |
| Before/after performance table and score | **Simulated** (labelled in the page) |

## Testing the project

- **Lighthouse:** open the page in Chrome, press `F12`, open the *Lighthouse* tab, tick Performance and Accessibility, click *Analyze page load*.
- **WAVE / Axe:** install the browser extension and run it on the page.
- **WebPageTest:** requires the site to be published online (for example with GitHub Pages).
- **Keyboard test:** use only `Tab`, `Shift+Tab`, `Enter` and `Space`.

## Browser support

Current Chrome, Edge, Firefox and Safari. Largest Contentful Paint and layout shift readings need a Chromium-based browser and may show "n/a" elsewhere.
