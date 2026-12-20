import fs from 'node:fs';

// Fast bulk IBAN checksum validator (ISO 13616 mod-97).
// Graded entry point: `node main.ts` with stdin closed — reads the *.in
// file(s) in /input and writes /output/<id>.out for each.
// Fallback: if /input has no *.in files, read stdin and write stdout.
// One candidate per line; output "<CC> VALID" / "<CC> INVALID"
// ("XX INVALID" when fewer than 2 leading ASCII letters).
//
// Single pass over the raw bytes: spaces skipped, a-z upper-cased as they
// come. A valid IBAN is pure ASCII, so byte-wise checks give the same
// answers as character-wise ones; any non-ASCII byte simply fails the
// pattern (and can never be one of the two leading ASCII letters).
// The mod-97 runs over the rearranged string by folding characters from
// position 4 onward as they arrive and the first 4 at end of line,
// reducing only when the accumulator grows large — no BigInt, no regex,
// and no per-line string building beyond the answer itself.

function processBuffer(buf) {
  const out = [];
  const n = buf.length;

  // Per-line state, reset at each LF.
  let len = 0; // cleaned length (spaces removed)
  let cc0 = 0; // first cleaned byte, upper-cased
  let cc1 = 0; // second cleaned byte, upper-cased
  let head = 0; // first 4 cleaned bytes packed for the rearranged fold
  let ok = true; // pattern /^[A-Z]{2}\d{2}[A-Z0-9]*$/ so far
  let acc = 0; // running mod-97 accumulator (reduced lazily)
  let dirty = false; // current line has any byte at all (incl. spaces)

  for (let i = 0; i < n; i++) {
    const b = buf[i];
    if (b === 10) {
      // End of line: fold the first 4 characters (moved to the end).
      if (ok && len >= 15 && len <= 34) {
        let h = head;
        for (let k = 0; k < 4; k++) {
          const c = (h >> (24 - 8 * k)) & 255;
          if (acc > 1000000000) acc %= 97;
          acc = c >= 48 && c <= 57 ? acc * 10 + (c - 48) : acc * 100 + (c - 55);
        }
        ok = acc % 97 === 1;
      } else {
        ok = false;
      }
      const cc =
        cc0 >= 65 && cc0 <= 90 && cc1 >= 65 && cc1 <= 90
          ? String.fromCharCode(cc0, cc1)
          : 'XX';
      out.push(cc + (ok ? ' VALID\n' : ' INVALID\n'));
      len = 0;
      cc0 = 0;
      cc1 = 0;
      head = 0;
      ok = true;
      acc = 0;
      dirty = false;
      continue;
    }
    dirty = true;
    if (b === 32) continue; // strip spaces
    const c = b >= 97 && b <= 122 ? b - 32 : b; // ASCII uppercase
    if (len === 0) cc0 = c;
    else if (len === 1) cc1 = c;
    if (len < 4) head = (head << 8) | c;
    if (ok) {
      if (len < 2) {
        if (c < 65 || c > 90) ok = false;
      } else if (len < 4) {
        if (c < 48 || c > 57) ok = false; // check digits, unrestricted
      } else if (c >= 48 && c <= 57) {
        if (acc > 1000000000) acc %= 97;
        acc = acc * 10 + (c - 48);
      } else if (c >= 65 && c <= 90) {
        if (acc > 1000000000) acc %= 97;
        acc = acc * 100 + (c - 55); // A=10 .. Z=35
      } else {
        ok = false;
      }
    }
    len++;
  }

  // A final line without a trailing LF still gets its answer;
  // a trailing LF starts no further line.
  if (dirty) {
    if (ok && len >= 15 && len <= 34) {
      let h = head;
      for (let k = 0; k < 4; k++) {
        const c = (h >> (24 - 8 * k)) & 255;
        if (acc > 1000000000) acc %= 97;
        acc = c >= 48 && c <= 57 ? acc * 10 + (c - 48) : acc * 100 + (c - 55);
      }
      ok = acc % 97 === 1;
    } else {
      ok = false;
    }
    const cc =
      cc0 >= 65 && cc0 <= 90 && cc1 >= 65 && cc1 <= 90
        ? String.fromCharCode(cc0, cc1)
        : 'XX';
    out.push(cc + (ok ? ' VALID\n' : ' INVALID\n'));
  }

  return out.join('');
}

let inputFiles = [];
try {
  inputFiles = fs.readdirSync('/input').filter((f) => f.endsWith('.in'));
} catch {
  inputFiles = [];
}

if (inputFiles.length > 0) {
  fs.mkdirSync('/output', { recursive: true });
  for (const file of inputFiles) {
    const id = file.slice(0, -3);
    fs.writeFileSync('/output/' + id + '.out', processBuffer(fs.readFileSync('/input/' + file)));
  }
} else {
  process.stdout.write(processBuffer(fs.readFileSync(0)));
}
