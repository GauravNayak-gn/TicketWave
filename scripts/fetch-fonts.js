// Fetches Google Fonts CSS, downloads the woff2 files with clean names and
// generates frontend/src/fonts.css with matching @font-face rules.
const fs = require('node:fs');
const path = require('node:path');

const UA =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';
const ROOT = path.resolve(__dirname, '..');
const DEST = path.join(ROOT, 'frontend', 'public', 'fonts');
const CSS_OUT = path.join(ROOT, 'frontend', 'src', 'fonts.css');

const FAMILIES = [
  'Fraunces:ital,opsz,wght@0,9..144,300..900;1,9..144,300..900',
  'Space+Grotesk:wght@300..700',
  'IBM+Plex+Mono:ital,wght@0,400;0,500;0,600',
];

async function main() {
  fs.mkdirSync(DEST, { recursive: true });
  const seen = new Set();
  const faces = [];

  for (const family of FAMILIES) {
    const url = `https://fonts.googleapis.com/css2?family=${family}&display=swap`;
    const css = await (await fetch(url, { headers: { 'User-Agent': UA } })).text();

    // Pair each subset comment with the @font-face block it introduces.
    const re = /\/\*\s*([a-z-]+)\s*\*\/\s*@font-face\s*\{([^}]+)\}/g;
    let m;
    while ((m = re.exec(css)) !== null) {
      const subset = m[1];
      const body = m[2];
      if (subset !== 'latin' && subset !== 'latin-ext') continue;

      const srcUrl = body.match(/url\((https:[^)]+\.woff2)\)/)?.[1];
      const familyName = body.match(/font-family:\s*'([^']+)'/)?.[1];
      const style = body.match(/font-style:\s*(\w+)/)?.[1] ?? 'normal';
      const weight = body.match(/font-weight:\s*([\d ]+?);/)?.[1]?.trim() ?? '400';
      const unicode = body.match(/unicode-range:\s*([^;]+);/)?.[1]?.trim();
      if (!srcUrl || !familyName || !unicode) continue;

      const slug = familyName.toLowerCase().replace(/\s+/g, '-');
      const key = `${slug}|${style}|${weight}|${subset}`;
      if (seen.has(key)) continue;
      seen.add(key);

      const file = `${slug}-${style}-${weight.replace(/\s+/g, '_')}-${subset}.woff2`;
      const buf = Buffer.from(await (await fetch(srcUrl)).arrayBuffer());
      fs.writeFileSync(path.join(DEST, file), buf);
      faces.push({ familyName, style, weight, unicode, file });
    }
  }

  const cssText = faces
    .map(
      (f) => `/* ${f.familyName} · ${f.style} · w${f.weight} — self-hosted, subset */
@font-face {
  font-family: '${f.familyName}';
  font-style: ${f.style};
  font-weight: ${f.weight};
  font-display: swap;
  src: url('/fonts/${f.file}') format('woff2');
  unicode-range: ${f.unicode};
}`,
    )
    .join('\n\n');
  fs.writeFileSync(CSS_OUT, `${cssText}\n`);
  console.log(`fonts.css written with ${faces.length} @font-face rules`);

  for (const f of fs.readdirSync(DEST).sort()) {
    console.log(`${f}  ${fs.statSync(path.join(DEST, f)).size} bytes`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
