import fs from 'fs';
for (const f of process.argv.slice(2)) {
  const L = fs.readFileSync(f, 'utf8').split('\n');
  L.forEach((ln, i) => {
    let q = null, k = -1;
    for (let j = 0; j < ln.length; j++) { const c = ln[j];
      if (q) { if (c === '\\') j++; else if (c === q) q = null; continue; }
      if (c === '"' || c === "'" || c === '`') { q = c; continue; }
      if (c === '/' && ln[j + 1] === '/' && ln[j - 1] !== ':') { k = j; break; }
    }
    if (k < 0) return; const cm = ln.slice(k + 2);
    if (/[;{}]|\)\s*\w+\s*[=(]|\bif \(|=>/.test(cm) && ln.slice(0, k).trim()) console.log(f + ':' + (i + 1) + ': ' + cm.slice(0, 160));
  });
}
