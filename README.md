[![make.fun · u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/thanhvu261090/makefun-u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/thanhvu261090/makefun-u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)

# Fastest Bulk IBAN Checksum Validator in Node

A single-file, stdlib-only Node program (`main.ts`, plain JS, only `node:fs`) that
validates bulk IBAN candidates with the ISO 13616 mod-97 checksum, built for
speed: a single pass over the raw bytes that strips spaces, upper-cases
a-z, checks the pattern and folds the rearranged mod-97 as it goes —
no BigInt, no regex, no per-line string building.

## How it works

For each input line:

1. Strip spaces and uppercase.
2. The country code is the first two characters if both are `A-Z`,
   otherwise `XX`.
3. Valid iff the cleaned length is 15–34, it matches
   `/^[A-Z]{2}\d{2}[A-Z0-9]+$/`, and moving the first 4 characters to the
   end, replacing `A-Z` with 10–35, gives an integer ≡ 1 (mod 97).
4. Output exactly `<CC> VALID` or `<CC> INVALID` (`XX INVALID` when there
   are fewer than 2 leading ASCII letters).

The mod-97 is computed incrementally: digits fold in as
`mod = (mod*10 + d) % 97` and letters as `mod = (mod*100 + v) % 97`, so the
rearranged number is never materialized.

## Usage

File mode (judge): if `/input` contains `*.in` files, each
`/input/<id>.in` is processed to `/output/<id>.out`.

```sh
node main.ts
```

Stdin mode (otherwise): one candidate per line on stdin, results on stdout.

```sh
printf 'GB82 WEST 1234 5698 7654 32\nDE89 3704 0044 0532 0130 01\n12345\n' | node main.ts
# GB VALID
# DE INVALID
# XX INVALID
```

A trailing newline does not produce an extra output line; an internal empty
line yields `XX INVALID`.

Sanity check: 100,000 valid lines validate in roughly a quarter of a second
wall-clock on a modest VM, Node startup included.
