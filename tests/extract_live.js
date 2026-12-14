// 本物の Claude か Gemini で、求人票の読み取り（gas/Code.gs の extract_）を試す
// 使い方：  ANTHROPIC_API_KEY=… node tests/extract_live.js <求人票.pdf または 写真.jpg ...>    （Claude）
//           （既定は claude-haiku-5-5。変えるなら CLAUDE_MODEL=claude-opus-5-5 を足す）
//           GEMINI_API_KEY=…    node tests/extract_live.js <求人票.pdf または 写真.jpg ...>    （Gemini）
// キーは環境変数から読むだけ（チャットやファイルには書かない）。送るのは、指定したファイルだけ
const fs = require('fs'), vm = require('vm'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const ck = process.env.ANTHROPIC_API_KEY, gk = process.env.GEMINI_API_KEY;
if (!ck && !gk) { console.error('環境変数 ANTHROPIC_API_KEY か GEMINI_API_KEY を入れてください'); process.exit(1); }
console.log('使うAI：' + (ck ? 'Claude' : 'Gemini'));
const paths = process.argv.slice(2);
if (!paths.length) { console.error('求人票のファイルを指定してください'); process.exit(1); }
const mimeOf = p => /\.pdf$/i.test(p) ? 'application/pdf' : /\.png$/i.test(p) ? 'image/png' : /\.webp$/i.test(p) ? 'image/webp' : 'image/jpeg';
const files = paths.map(p => ({ mime: mimeOf(p), data: fs.readFileSync(p).toString('base64') }));
// ヘッダー（鍵）とボディは、ファイル経由で curl に渡す（コマンドラインに鍵を出さない）
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'exlive-')); fs.chmodSync(dir, 0o700);
const ctx = {
  console: { log: m => console.log('  [ログ]', m), error: m => console.error('  [エラー]', m) }, JSON, Date, Math, String, Number, RegExp, Array, Object, Error, Logger: { log: () => {} },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => k === 'CLAUDE_KEY' ? (ck || null) : k === 'GEMINI_KEY' ? (gk || null) : k === 'CLAUDE_MODEL' ? (process.env.CLAUDE_MODEL || null) : null }) },
  UrlFetchApp: { fetch: (url, o) => {
    const hf = path.join(dir, 'h.txt'), bf = path.join(dir, 'b.json');
    fs.writeFileSync(hf, Object.keys(o.headers).map(k => k + ': ' + o.headers[k]).join('\n') + '\nContent-Type: application/json\n', { mode: 0o600 });
    fs.writeFileSync(bf, o.payload, { mode: 0o600 });
    const t0 = Date.now();
    const out = execFileSync('curl', ['-s', '-m', '120', '-w', '\n%{http_code}', '-H', '@' + hf, '--data-binary', '@' + bf, url], { maxBuffer: 64 * 1024 * 1024 }).toString();
    const i = out.lastIndexOf('\n'); ctx.__ms = Date.now() - t0;
    return { getResponseCode: () => Number(out.slice(i + 1)), getContentText: () => out.slice(0, i) };
  } }
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'gas', 'Code.gs'), 'utf8'), ctx);
try {
  const r = ctx.extract_(files);
  console.log('かかった時間：' + (ctx.__ms / 1000).toFixed(1) + '秒');
  console.log(JSON.stringify(r, null, 2));
} finally { fs.rmSync(dir, { recursive: true, force: true }); }
