# Whitespace Squeezer — Fastest in Node 22

[![make.fun · u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36](https://make.fun/badge/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36/Liamabukcubung22/ws-squeeze-3c064f36-20261225/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36/Liamabukcubung22/ws-squeeze-3c064f36-20261225/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36)

Reads the UTF-8 file named by `argv[2]` (0–50 MB, `\n` line endings) and
writes it to stdout with every run of spaces/tabs collapsed to a single
space and every line trimmed. Blank lines stay blank, the newline
structure is preserved exactly, and no trailing newline is added.

Implementation: one in-place pass over the raw bytes. In UTF-8 the bytes
for space, tab and newline only ever stand for themselves (multi-byte
sequences use bytes >= 0x80), so no decoding, string splitting or regex
is needed; the output is a prefix of the single input buffer, emitted
with one write. Delimiter density is sampled in chunks spread over the
file: sparse input (long lines) jumps between delimiters with
`Buffer.indexOf` and copies content runs with `Buffer.copy`, denser
input uses alternating tight run loops over content and whitespace.
Node standard library only, offline, deterministic.

Run: `node main.ts <input-file>`
