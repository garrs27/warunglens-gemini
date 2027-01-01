import assert from "node:assert";
import { SAMPLE, checkLedger, toCSV, parseExtraction } from "./app.js";

// Sample is internally consistent: 136000+55500+66000+54000 = 311500
let c = checkLedger(SAMPLE);
assert.equal(c.computedTotal, 311500);
assert.deepEqual(c.flags, []);

// Printed-total mismatch must be flagged, never silently trusted
c = checkLedger({ ...SAMPLE, printedTotal: 300000 });
assert.equal(c.flags.length, 1);
assert.match(c.flags[0], /diff -11500/);

// Suspicious lines flagged
c = checkLedger({ items: [{ name: "x", qty: 0, unitPrice: 5 }], printedTotal: 0 });
assert.match(c.flags.join(), /suspicious/);

// CSV shape + escaping
const csv = toCSV({ store: 'A "B"', date: "2027-01-01", currency: "IDR",
  items: [{ name: "Kopi, sachet", qty: 10, unitPrice: 1500 }] });
assert.match(csv, /"A ""B""/);
assert.match(csv, /"Kopi, sachet","10","1500","15000"/);

// Extraction parsing: fenced JSON, snake_case tolerance, no invented items
const r = parseExtraction('```json\n{"store":"W","currency":"IDR","items":[{"name":"Teh","qty":2,"unit_price":5000}],"printed_total":10000}\n```');
assert.equal(r.items[0].unitPrice, 5000);
assert.equal(r.printedTotal, 10000);
assert.throws(() => parseExtraction('{"nope":1}'), /no items/);

console.log("ALL-TESTS-PASS");

// --- Security regressions (Lane6e): XSS / NaN / CSV injection ---
import { escapeHtml, finiteNumber } from "./app.js";
// XSS: model-extracted strings must never reach innerHTML raw
assert.equal(escapeHtml('<img src=x onerror="alert(1)">'),
  "&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
assert.equal(escapeHtml("a & 'b'"), "a &amp; &#39;b&#39;");
// NaN/Infinity never poison totals or flags
assert.equal(finiteNumber("abc"), 0);
assert.equal(finiteNumber(Infinity), 0);
c = checkLedger({ items: [{ name: "x", qty: "abc", unitPrice: NaN },
                          { name: "ok", qty: 2, unitPrice: 5000 }],
                  printedTotal: "bukan angka" });
assert.equal(c.computedTotal, 10000);
assert.ok(Number.isFinite(c.computedTotal));
assert.match(c.flags.join(), /suspicious line: x/);
assert.match(c.flags.join(), /printed total unreadable/);
const bad = parseExtraction('{"store":"<script>1</script>","items":[null,{"name":"Teh","qty":"NaN","unitPrice":"Infinity"}],"printedTotal":"xyz"}');
assert.equal(bad.items[1].qty, 0); assert.equal(bad.items[1].unitPrice, 0);
assert.equal(bad.printedTotal, null);
// CSV formula injection: =, +, -, @, leading-space variants neutralised
const evil = toCSV({ store: "=cmd|' /C calc'!A0", date: "2027-01-01", currency: "IDR",
  items: [{ name: "@SUM(1+1)", qty: 1, unitPrice: 100 },
          { name: "  +2+2", qty: "abc", unitPrice: NaN },
          { name: "-2+3", qty: 1, unitPrice: 5 }] });
assert.match(evil, /"'=cmd/); assert.match(evil, /"'@SUM/);
assert.match(evil, /"' {2}\+2\+2"/); assert.match(evil, /"'-2\+3"/);
assert.doesNotMatch(evil, /NaN/);
console.log("SECURITY-TESTS-PASS");
