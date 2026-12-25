// 제출판 index.html 에 남은 한국어 화면 글을 island-en.js 로 미리 영어로 바꾼다(실행 중에도 island-en.js 가 바꾸지만, 받은 파일 자체에 한글이 없게).
//  node tools/portal/isle_cg_html.js <index.html> <island-en.js>   → 고친 파일을 제자리에 쓰고, 못 바꾼 글을 한 줄씩 내놓음
const fs = require("fs"), [, , file, en] = process.argv, KO = /[\u3131-\u318e\uac00-\ud7a3]/;
const { T } = require(require("path").resolve(en));
const ent = s => s.replace(/&nbsp;/g, "\u00a0").replace(/&amp;/g, "&"), unent = s => s.replace(/&(?!#?\w+;)/g, "&amp;").replace(/\u00a0/g, "&nbsp;");
const left = [], tr = (s, ctx) => { const v = T(ent(s), ctx); if (KO.test(v)) left.push(s.trim().slice(0, 80)); return v; };
let h = fs.readFileSync(file, "utf8");
// 글줄 안 스크립트: 큰따옴표 글만(화면에 쓰는 안내 문장)
h = h.replace(/(<script>)([\s\S]*?)(<\/script>)/g, (m, a, b, c) => a + b.replace(/"((?:[^"\\\n]|\\.)*)"/g, (q, s) => KO.test(s) ? JSON.stringify(tr(s)) : q).replace(/\/\/[^\n]*[\u3131-\u318e\uac00-\ud7a3][^\n]*/g, "") + c);
// 꼬리표 속성
h = h.replace(/\b(title|aria-label|placeholder|alt)="([^"]*)"/g, (m, k, s) => KO.test(s) ? `${k}="${unent(tr(s)).replace(/"/g, "&quot;")}"` : m);
// 꼬리표 사이 글(스크립트·스타일 안은 건너뜀)
let out = "", i = 0; const re = /<(script|style)\b[\s\S]*?<\/\1>|>([^<]+)</g; let m;
while ((m = re.exec(h))) { if (m[2] == null || !KO.test(m[2])) continue; const s = m[2], b = /<b>$/.test(h.slice(0, m.index + 1).slice(-3)) ? "" : ""; out += h.slice(i, m.index + 1) + unent(tr(s, b)); i = m.index + 1 + s.length; re.lastIndex = i; }
h = out + h.slice(i);
fs.writeFileSync(file, h);
for (const s of new Set(left)) console.log(s);
