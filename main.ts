// Whitespace squeezer: collapse every run of spaces/tabs to one space,
// trim each line, keep blank lines and the exact newline structure.
//
// Works on raw bytes. In UTF-8, the bytes 0x20 (space), 0x09 (tab) and
// 0x0A (newline) only ever stand for themselves: every byte of a
// multi-byte sequence is >= 0x80, so non-ASCII text passes through
// untouched without decoding. Compaction is in place in the single
// buffer read from disk (output is never longer than input), then one
// write of the used prefix.
//
// Two passes, chosen by sampling delimiter density in chunks spread
// over the file (both are exact; only speed differs):
//  - sparse delimiters (<2% in every sampled chunk, e.g. long lines):
//    jump between delimiters with Buffer.indexOf (memchr) and copy each
//    content run with Buffer.copy (memmove), caching the next position
//    of each delimiter byte so total scanning stays linear.
//  - otherwise: alternating tight run loops — content bytes (> 0x20)
//    copied in one inner loop, space/tab runs skipped in another, so
//    the per-byte work is a single comparison. While nothing has been
//    squeezed yet (w === i) content is only scanned, not copied.
import { readFileSync, writeSync } from "node:fs";

const buf = readFileSync(process.argv[2]);
const n = buf.length;
let w = 0;

let sparse = false;
if (n >= 262144) {
  sparse = true;
  const chunks = 16;
  const size = 16384;
  for (let c = 0; c < chunks && sparse; c++) {
    const start = Math.floor(((n - size) * c) / (chunks - 1));
    let delim = 0;
    for (let i = start; i < start + size; i++) {
      const b = buf[i];
      if (b === 0x20 || b === 0x09 || b === 0x0a) delim++;
    }
    if (delim * 50 >= size) sparse = false; // >= 2% delimiters
  }
}

if (sparse) {
  let i = 0;
  let lineStart = true;
  let pending = false;
  let ns = buf.indexOf(0x20, 0);
  let nt = buf.indexOf(0x09, 0);
  let nn = buf.indexOf(0x0a, 0);
  if (ns < 0) ns = n;
  if (nt < 0) nt = n;
  if (nn < 0) nn = n;
  while (i < n) {
    let j = ns < nt ? ns : nt;
    if (nn < j) j = nn;
    if (j > i) {
      if (pending) {
        buf[w++] = 0x20;
        pending = false;
      }
      lineStart = false;
      if (w !== i) buf.copy(buf, w, i, j);
      w += j - i;
      i = j;
    }
    while (i < n) {
      const b = buf[i];
      if (b === 0x0a) {
        pending = false;
        lineStart = true;
        buf[w++] = 0x0a;
        i++;
      } else if (b === 0x20 || b === 0x09) {
        if (!lineStart) pending = true;
        i++;
      } else break;
    }
    if (ns < i) {
      ns = buf.indexOf(0x20, i);
      if (ns < 0) ns = n;
    }
    if (nt < i) {
      nt = buf.indexOf(0x09, i);
      if (nt < 0) nt = n;
    }
    if (nn < i) {
      nn = buf.indexOf(0x0a, i);
      if (nn < 0) nn = n;
    }
  }
} else {
  let i = 0;
  while (i < n) {
    let b = buf[i];
    if (b === 0x20 || b === 0x09) {
      // Leading whitespace, or a whitespace-only line: drop the run.
      i++;
      while (i < n && ((b = buf[i]) === 0x20 || b === 0x09)) i++;
      if (i >= n) break;
      if (buf[i] === 0x0a) {
        buf[w++] = 0x0a;
        i++;
        continue;
      }
    } else if (b === 0x0a) {
      buf[w++] = 0x0a;
      i++;
      continue;
    }
    // Content run.
    if (w === i) {
      while (i < n && buf[i] > 0x20) i++;
      w = i;
    } else {
      while (i < n && buf[i] > 0x20) buf[w++] = buf[i++];
    }
    if (i >= n) break;
    b = buf[i];
    if (b === 0x0a) {
      buf[w++] = 0x0a;
      i++;
      continue;
    }
    if (b === 0x20 || b === 0x09) {
      i++;
      while (i < n && ((b = buf[i]) === 0x20 || b === 0x09)) i++;
      if (i >= n) break;
      if (buf[i] === 0x0a) {
        buf[w++] = 0x0a;
        i++;
        continue;
      }
      buf[w++] = 0x20;
      continue;
    }
    buf[w++] = b; // other control byte: content, kept as-is
    i++;
  }
}

if (w > 0) writeSync(1, buf, 0, w);
