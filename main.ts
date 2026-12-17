import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
let name = '';
try {
  for (const f of readdirSync(inDir)) if (f.endsWith('.in')) { name = f; break; }
} catch {}
const data = name ? readFileSync(join(inDir, name)) : readFileSync(0);

let out = new Uint8Array(1 << 16);
let op = 0;
function ensure(n) {
  if (op + n > out.length) {
    const bigger = new Uint8Array(Math.max(out.length * 2, op + n));
    bigger.set(out.subarray(0, op));
    out = bigger;
  }
}
const codes = new Uint8Array(40);

function emit(len, ok) {
  ensure(11);
  if (len >= 2 && codes[0] >= 65 && codes[0] <= 90 && codes[1] >= 65 && codes[1] <= 90) {
    out[op++] = codes[0]; out[op++] = codes[1];
  } else { out[op++] = 88; out[op++] = 88; }
  out[op++] = 32;
  if (ok) { out[op++] = 86; out[op++] = 65; out[op++] = 76; out[op++] = 73; out[op++] = 68; }
  else { out[op++] = 73; out[op++] = 78; out[op++] = 86; out[op++] = 65; out[op++] = 76; out[op++] = 73; out[op++] = 68; }
  out[op++] = 10;
}

let len = 0;
let bad = false;
let started = false;
function finishLine() {
  let ok = false;
  if (!bad && len >= 15 && len <= 34) {
    let r = 0;
    for (let i = 4; i < len; i++) {
      const c = codes[i];
      r = c >= 65 ? (r * 100 + c - 55) % 97 : (r * 10 + c - 48) % 97;
    }
    for (let i = 0; i < 4; i++) {
      const c = codes[i];
      r = c >= 65 ? (r * 100 + c - 55) % 97 : (r * 10 + c - 48) % 97;
    }
    ok = r === 1;
  }
  emit(len, ok);
  len = 0; bad = false; started = false;
}

for (let i = 0; i < data.length; i++) {
  let c = data[i];
  if (c === 10) { finishLine(); continue; }
  started = true;
  if (c === 32) continue;
  if (c >= 97 && c <= 122) c -= 32;
  if (len < 40) codes[len] = c;
  if (len < 2) { if (c < 65 || c > 90) bad = true; }
  else if (len < 4) { if (c < 48 || c > 57) bad = true; }
  else if (!((c >= 65 && c <= 90) || (c >= 48 && c <= 57))) bad = true;
  len++;
}
// Input ends with LF per rules, so a trailing partial line only occurs
// when the final LF is missing; answer it too.
if (started) finishLine();

if (name) writeFileSync(join(outDir, name.slice(0, -3) + '.out'), out.subarray(0, op));
else process.stdout.write(out.subarray(0, op));
