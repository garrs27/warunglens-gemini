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
