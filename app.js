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

export function checkLedger(r) {
  const flags = [];
  let computedTotal = 0;
  for (const i of r.items) {
    if (!(i.qty > 0) || !(i.unitPrice >= 0)) flags.push(`suspicious line: ${i.name}`);
    computedTotal += i.qty * i.unitPrice;
  }
  if (r.printedTotal != null && Math.abs(computedTotal - r.printedTotal) > 0.5)
    flags.push(`printed total ${r.printedTotal} != computed ${computedTotal} (diff ${r.printedTotal - computedTotal})`);
  return { computedTotal, flags };
}

export function toCSV(r) {
  const esc = s => `"${String(s).replaceAll('"', '""')}"`;
  const rows = [["store","date","currency","item","qty","unitPrice","lineTotal"]];
  for (const i of r.items)
    rows.push([r.store||"", r.date||"", r.currency||"", i.name, i.qty, i.unitPrice, i.qty*i.unitPrice]);
  return rows.map(row => row.map(esc).join(",")).join("\n") + "\n";
}

export function parseExtraction(text) {
  const clean = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  const obj = JSON.parse(clean);
  if (!Array.isArray(obj.items)) throw new Error("extraction has no items array");
  obj.items = obj.items.map(i => ({
    name: String(i.name ?? "item"),
    qty: Number(i.qty ?? 1),
    unitPrice: Number(i.unitPrice ?? i.unit_price ?? 0)
  }));
  obj.printedTotal = obj.printedTotal ?? obj.printed_total ?? null;
  if (obj.printedTotal != null) obj.printedTotal = Number(obj.printedTotal);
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
