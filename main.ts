// The Best Advice I Ever Got — make.fun bounty entry.
// A dependency-free Node script (built-ins only). It validates the entry
// against the gate in the bounty RULES, writes it to output/entry.txt,
// then reads the file back and fails if the bytes differ.

import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ENTRY =
  "My estranged brother told me at the funeral, \"You don't get to grieve a man you spent thirty years ignoring,\" and I still hear it every time I miss my kids' birthdays.";

const MAX_CHARS = 200;
const OUTPUT_PATH = join(process.cwd(), "output", "entry.txt");

// The gate in the bounty RULES counts characters, not words: entry.txt must
// be UTF-8 text of 1 to 200 characters. The judge brief adds that the entry
// is a single sentence, so we enforce exactly one terminal period as well.
function validateEntry(text) {
  if (text.length === 0 || text.trim().length === 0) {
    throw new Error("entry is empty");
  }
  if (text.length > MAX_CHARS) {
    throw new Error(`entry is ${text.length} chars, over the ${MAX_CHARS} cap`);
  }
  const periods = (text.match(/\./g) || []).length;
  if (periods !== 1 || !text.endsWith(".")) {
    throw new Error("entry must be a single sentence ending in one period");
  }
}

function writeEntry(text, outPath) {
  validateEntry(text);
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, text, "utf8");
  const roundTrip = readFileSync(outPath, "utf8");
  if (roundTrip !== text) {
    throw new Error("round-trip mismatch: entry.txt differs from the entry");
  }
}

function selfTest() {
  const dir = mkdtempSync(join(tmpdir(), "best-advice-test-"));
  try {
    const out = join(dir, "entry.txt");
    // Bad inputs are rejected by the intended rule.
    const bad = [
      ["", "empty"],
      ["   ", "whitespace only"],
      ["x".repeat(201) + ".", "over the 200-char cap"],
      ["Two sentences. Really two.", "two sentences"],
      ["No terminal period", "no terminal period"],
    ];
    for (const [text, why] of bad) {
      let threw = false;
      try {
        writeEntry(text, out);
      } catch {
        threw = true;
      }
      if (!threw) throw new Error(`self-test: bad input accepted (${why})`);
    }
    // A 200-char entry is accepted, and the real entry round-trips byte-identical.
    writeEntry("y".repeat(199) + ".", out);
    writeEntry(ENTRY, out);
    if (readFileSync(out, "utf8") !== ENTRY) {
      throw new Error("self-test: real entry did not round-trip");
    }
    console.log("self-test: all checks passed");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function main() {
  if (process.argv.includes("--self-test")) {
    selfTest();
    return;
  }
  writeEntry(ENTRY, OUTPUT_PATH);
  console.log(`wrote ${ENTRY.length} chars to ${OUTPUT_PATH}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main();
}
