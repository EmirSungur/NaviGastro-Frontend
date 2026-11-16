import type { Category, Product } from "@/lib/types";

/** Türkçe Excel noktalı virgülü ayraç olarak bekler; dosya başındaki BOM Türkçe karakterlerin doğru açılmasını sağlar. */
const SEP = ";";
export const CSV_HEADER = ["id", "kategori", "ad_tr", "ad_en", "ad_ru", "ad_de", "fiyat", "indirimli_fiyat", "tukendi", "aktif"] as const;

function cell(value: string): string {
  return /[";\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

const yesNo = (v: boolean) => (v ? "evet" : "hayır");

export function productsToCsv(products: Product[], categories: Category[]): string {
  const catName = new Map(categories.map((c) => [c.id, c.name.tr]));
  const rows = products.map((p) =>
    [
      p.id,
      p.categoryIds.map((id) => catName.get(id) ?? "").filter(Boolean).join("|"),
      p.name.tr,
      p.name.en ?? "",
      p.name.ru ?? "",
      p.name.de ?? "",
      String(p.price).replace(".", ","),
      p.discountPrice != null ? String(p.discountPrice).replace(".", ",") : "",
      yesNo(p.isSoldOut),
      yesNo(p.isActive),
    ].map(cell),
  );
  return "﻿" + [CSV_HEADER.map(cell), ...rows].map((r) => r.join(SEP)).join("\r\n") + "\r\n";
}

/** Tırnaklı alanları, tırnak içindeki ayraç ve satır sonlarını destekleyen basit CSV ayrıştırıcı. */
export function parseCsv(text: string): string[][] {
  const clean = text.replace(/^﻿/, "");
  const sep = clean.split(/\r?\n/, 1)[0].includes(";") ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (quoted) {
      if (ch === '"' && clean[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === sep) {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && clean[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      if (row.some((c) => c.trim() !== "")) rows.push(row);
      row = [];
    } else field += ch;
  }
  row.push(field);
  if (row.some((c) => c.trim() !== "")) rows.push(row);
  return rows;
}

export type CsvReason = "columns" | "unknown_id" | "name_required" | "price_invalid" | "discount_invalid" | "category_unknown";

export interface CsvRow {
  line: number; // dosyadaki satır numarası (başlık 1)
  id: string | null;
  categoryIds: string[];
  name: { tr: string; en: string | null; ru: string | null; de: string | null };
  price: number;
  discountPrice: number | null;
  isSoldOut: boolean | null; // boşsa mevcut değer korunur
  isActive: boolean | null;
}

export interface CsvPlan {
  rows: CsvRow[];
  errors: { line: number; reason: CsvReason }[];
}

function parseNumber(text: string): number | null {
  const n = Number(text.trim().replace(",", "."));
  return text.trim() !== "" && Number.isFinite(n) && n >= 0 ? n : null;
}

function parseBool(text: string): boolean | null {
  const v = text.trim().toLowerCase();
  if (["evet", "e", "true", "1", "yes"].includes(v)) return true;
  if (["hayır", "hayir", "h", "false", "0", "no"].includes(v)) return false;
  return null;
}

/** CSV'yi doğrular: id'si olan satırlar güncelleme, id'si boş olanlar yeni ürün olur. Hatalı satırlar atlanır ve bildirilir. */
export function planCsvImport(text: string, existing: Product[], categories: Category[]): CsvPlan {
  const table = parseCsv(text);
  if (table.length === 0) return { rows: [], errors: [{ line: 1, reason: "columns" }] };
  const header = table[0].map((h) => h.trim().toLowerCase());
  const idx = Object.fromEntries(CSV_HEADER.map((h) => [h, header.indexOf(h)]));
  if (idx.ad_tr < 0 || idx.fiyat < 0) return { rows: [], errors: [{ line: 1, reason: "columns" }] };
  const get = (r: string[], name: string) => (idx[name] >= 0 ? (r[idx[name]] ?? "").trim() : "");

  const ids = new Set(existing.map((p) => p.id));
  const catByName = new Map(categories.map((c) => [c.name.tr.trim().toLowerCase(), c.id]));
  const plan: CsvPlan = { rows: [], errors: [] };

  table.slice(1).forEach((r, i) => {
    const line = i + 2;
    const fail = (reason: CsvReason) => plan.errors.push({ line, reason });
    const id = get(r, "id");
    if (id && !ids.has(id)) return fail("unknown_id");
    const nameTr = get(r, "ad_tr");
    if (!nameTr) return fail("name_required");
    const price = parseNumber(get(r, "fiyat"));
    if (price === null) return fail("price_invalid");
    const discountText = get(r, "indirimli_fiyat");
    const discount = discountText ? parseNumber(discountText) : null;
    if (discountText && (discount === null || discount >= price)) return fail("discount_invalid");
    const catText = get(r, "kategori");
    const categoryIds: string[] = [];
    for (const part of catText ? catText.split("|") : []) {
      const name = part.trim().toLowerCase();
      if (!name) continue;
      const found = catByName.get(name);
      if (!found) return fail("category_unknown");
      if (!categoryIds.includes(found)) categoryIds.push(found);
    }
    plan.rows.push({
      line,
      id: id || null,
      categoryIds,
      name: { tr: nameTr, en: get(r, "ad_en") || null, ru: get(r, "ad_ru") || null, de: get(r, "ad_de") || null },
      price,
      discountPrice: discount,
      isSoldOut: parseBool(get(r, "tukendi")),
      isActive: parseBool(get(r, "aktif")),
    });
  });
  return plan;
}
