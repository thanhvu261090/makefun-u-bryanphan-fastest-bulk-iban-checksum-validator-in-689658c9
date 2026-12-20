import fs from 'node:fs';

// Fast bulk IBAN checksum validator (ISO 13616 mod-97).
// Graded entry point: `node main.ts` with stdin closed — reads the *.in
// file(s) in /input and writes /output/<id>.out for each.
// Fallback: if /input has no *.in files, read stdin and write stdout.
// One candidate per line; output "<CC> VALID" / "<CC> INVALID"
// ("XX INVALID" when fewer than 2 leading ASCII letters).
// Whole-file read + array join keeps per-line overhead minimal for bulk runs.

function processText(text) {
  if (text.length === 0) return '';
  const lines = text.split('\n');
  // A trailing newline terminates the last line; it is not an extra line.
  if (lines[lines.length - 1] === '') lines.pop();

  const out = new Array(lines.length);
  for (let n = 0; n < lines.length; n++) {
    let line = lines[n];
    if (line.charCodeAt(line.length - 1) === 13) line = line.slice(0, -1); // CRLF

    // Strip spaces and uppercase (ASCII only) in one pass.
    // Non-ASCII characters are kept as-is so they fail validation below
    // and never count toward the country code.
    let s = '';
    for (let i = 0; i < line.length; i++) {
      const c = line.charCodeAt(i);
      if (c === 32) continue; // space
      s += c >= 97 && c <= 122 ? String.fromCharCode(c - 32) : line[i];
    }

    const c0 = s.charCodeAt(0);
    const c1 = s.charCodeAt(1);
    // Note: a literal "XX" country code is a real CC and can be VALID;
    // track "has two leading letters" separately from the printed CC.
    const hasCc = c0 >= 65 && c0 <= 90 && c1 >= 65 && c1 <= 90;
    const cc = hasCc ? s.slice(0, 2) : 'XX';

    let valid = false;
    const len = s.length;
    if (
      len >= 15 &&
      len <= 34 &&
      hasCc &&
      s.charCodeAt(2) >= 48 && s.charCodeAt(2) <= 57 &&
      s.charCodeAt(3) >= 48 && s.charCodeAt(3) <= 57
    ) {
      // Rearranged mod-97: chars [4..] then [0..3], letters A-Z -> 10-35.
      // Incremental remainder, no BigInt. Check digits are unrestricted
      // (00/01/99 allowed); validity is purely length + charset + mod 97.
      let mod = 0;
      let ok = true;
      for (let k = 0; k < len; k++) {
        const c = s.charCodeAt(k < len - 4 ? k + 4 : k - (len - 4));
        if (c >= 48 && c <= 57) {
          mod = (mod * 10 + (c - 48)) % 97;
        } else if (c >= 65 && c <= 90) {
          mod = (mod * 100 + (c - 55)) % 97; // A=10 .. Z=35
        } else {
          ok = false;
          break;
        }
      }
      valid = ok && mod === 1;
    }

    out[n] = cc + (valid ? ' VALID' : ' INVALID');
  }
  return out.length ? out.join('\n') + '\n' : '';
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
    const text = fs.readFileSync('/input/' + file, 'utf8');
    fs.writeFileSync('/output/' + id + '.out', processText(text));
  }
} else {
  const text = fs.readFileSync(0, 'utf8');
  process.stdout.write(processText(text));
}
