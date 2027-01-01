// WarungLens core: the model reads, deterministic code verifies.
export const SAMPLE = {
  store: "Warung Bu Sari (sample)", date: "2027-01-01", currency: "IDR",
  items: [
    { name: "Beras 5kg", qty: 2, unitPrice: 68000 },
    { name: "Minyak goreng 1L", qty: 3, unitPrice: 18500 },
    { name: "Gula pasir 1kg", qty: 4, unitPrice: 16500 },
    { name: "Telur 1kg", qty: 2, unitPrice: 27000 }
  ],
  printedTotal: 311500
};

// Model output is untrusted (a receipt photo can carry injected text):
// everything rendered or exported must be escaped / sanitised first.
export function escapeHtml(v) {
  return String(v ?? "").replace(/[&<>"']/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
// Finite number or fallback: NaN/Infinity/non-numeric strings never propagate.
export function finiteNumber(v, fallback = 0) {
  if (typeof v === "string" && !/[0-9]/.test(v)) return fallback;
  const n = typeof v === "string" ? Number(v.replace(/[^0-9.\-]/g, "")) : Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export function checkLedger(r) {
  const flags = [];
  let computedTotal = 0;
  const items = Array.isArray(r?.items) ? r.items : [];
  if (!items.length) flags.push("no line items");
  for (const i of items) {
    const qty = finiteNumber(i?.qty, NaN), unitPrice = finiteNumber(i?.unitPrice, NaN);
    if (!Number.isFinite(qty) || !Number.isFinite(unitPrice) || qty <= 0 || unitPrice < 0) {
      flags.push(`suspicious line: ${i?.name ?? "item"}`);
      continue; // never let a bad line poison the total with NaN
    }
    computedTotal += qty * unitPrice;
  }
  const printed = r?.printedTotal == null ? null : finiteNumber(r.printedTotal, NaN);
  if (printed != null && !Number.isFinite(printed)) flags.push("printed total unreadable");
  else if (printed != null && Math.abs(computedTotal - printed) > 0.5)
    flags.push(`printed total ${printed} != computed ${computedTotal} (diff ${printed - computedTotal})`);
  return { computedTotal, flags };
}

export function toCSV(r) {
  // CSV/formula injection: a cell starting with = + - @ (or tab/CR, optionally
  // after spaces) executes as a formula in Excel/Sheets. Neutralise with a
  // leading apostrophe, then apply standard CSV quoting.
  const esc = v => {
    let s = String(v ?? "");
    if (/^[\s\t\r]*[=+\-@|%]/.test(s)) s = "'" + s;
    return `"${s.replaceAll('"', '""')}"`;
  };
  const rows = [["store","date","currency","item","qty","unitPrice","lineTotal"]];
  for (const i of (Array.isArray(r?.items) ? r.items : [])) {
    const qty = finiteNumber(i?.qty), unitPrice = finiteNumber(i?.unitPrice);
    rows.push([r.store||"", r.date||"", r.currency||"", i?.name ?? "item",
               qty, unitPrice, qty * unitPrice]);
  }
  return rows.map(row => row.map(esc).join(",")).join("\n") + "\n";
}

export function parseExtraction(text) {
  const clean = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  const obj = JSON.parse(clean);
  if (!Array.isArray(obj.items)) throw new Error("extraction has no items array");
  obj.store = obj.store == null ? null : String(obj.store);
  obj.date = obj.date == null ? null : String(obj.date);
  obj.currency = String(obj.currency ?? "IDR");
  obj.items = obj.items.map(i => ({
    name: String(i?.name ?? "item"),
    qty: finiteNumber(i?.qty ?? 1),
    unitPrice: finiteNumber(i?.unitPrice ?? i?.unit_price ?? 0)
  }));
  obj.printedTotal = obj.printedTotal ?? obj.printed_total ?? null;
  if (obj.printedTotal != null) {
    const n = finiteNumber(obj.printedTotal, NaN);
    obj.printedTotal = Number.isFinite(n) ? n : null;
  }
  return obj;
}

const PROMPT = `You are reading a photo of a small-shop receipt or price board (often Indonesian).
Return ONLY JSON, no markdown, in exactly this shape:
{"store": string|null, "date": string|null, "currency": string,
 "items": [{"name": string, "qty": number, "unitPrice": number}],
 "printedTotal": number|null}
Use plain numbers without thousand separators. If a value is unreadable, use null (or omit the line) — never invent prices.`;

export async function extractWithGemini(file, apiKey, model = "gemini-2.5-flash") {
  const b64 = await new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(String(fr.result).split(",")[1]);
    fr.onerror = rej;
    fr.readAsDataURL(file);
  });
  const resp = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    { method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({ contents: [{ parts: [
        { text: PROMPT },
        { inline_data: { mime_type: file.type || "image/jpeg", data: b64 } }
      ]}], generationConfig: { responseMimeType: "application/json", temperature: 0 } }) });
  if (!resp.ok) throw new Error(`Gemini API ${resp.status}: ${(await resp.text()).slice(0, 200)}`);
  const data = await resp.json();
  const text = data?.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") || "";
  if (!text) throw new Error("empty Gemini response");
  return parseExtraction(text);
}
