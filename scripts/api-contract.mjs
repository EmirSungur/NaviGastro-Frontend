// Backend API sözleşmesi (OpenAPI) ↔ frontend tipleri.
//
//   node scripts/api-contract.mjs gen    backend sözleşmesini api/openapi.json'a kopyalar, src/api/schema.d.ts'i üretir
//   node scripts/api-contract.mjs check  (1) schema.d.ts, api/openapi.json'dan üretilenle aynı mı?
//                                        (2) api/openapi.json, backend'in güncel sözleşmesiyle aynı mı?
//
// Backend sözleşmesinin yeri: BACKEND_SPEC ortam değişkeni, yoksa yan klasör ../NaviGastro-Backend/openapi/openapi.json.
// (2) için backend'e erişilemezse uyarı verilir ve atlanır; (1) her zaman çalışır.
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const LOCAL = "api/openapi.json";
const TYPES = "src/api/schema.d.ts";
const BACKEND = process.env.BACKEND_SPEC ?? "../NaviGastro-Backend/openapi/openapi.json";

const read = (p) => readFileSync(p, "utf8").replace(/\r\n/g, "\n");

function generate(spec, out) {
  execFileSync(process.execPath, ["node_modules/openapi-typescript/bin/cli.js", spec, "-o", out], { stdio: "ignore" });
}

function fail(message) {
  console.error(`✗ ${message}`);
  process.exit(1);
}

const command = process.argv[2];

if (command === "gen") {
  if (existsSync(BACKEND)) {
    copyFileSync(BACKEND, LOCAL);
    console.log(`Backend sözleşmesi kopyalandı: ${BACKEND} → ${LOCAL}`);
  } else if (!existsSync(LOCAL)) {
    fail(`Backend sözleşmesi bulunamadı (${BACKEND}) ve ${LOCAL} yok.`);
  } else {
    console.warn(`Uyarı: backend sözleşmesi bulunamadı (${BACKEND}); mevcut ${LOCAL} kullanılıyor.`);
  }
  generate(LOCAL, TYPES);
  console.log(`Tipler üretildi: ${TYPES}`);
} else if (command === "check") {
  if (!existsSync(LOCAL)) fail(`${LOCAL} yok. 'npm run gen:api' çalıştırın.`);

  // (1) Üretilmiş tipler, kopyalanan sözleşmeyle uyumlu mu?
  const tmp = join(mkdtempSync(join(tmpdir(), "navigastro-api-")), "schema.d.ts");
  generate(LOCAL, tmp);
  if (read(tmp) !== read(TYPES)) {
    fail(`${TYPES}, ${LOCAL} ile uyumsuz. 'npm run gen:api' çalıştırıp sonucu commit edin.`);
  }
  console.log("✓ Tipler, kopyalanan sözleşmeyle uyumlu.");

  // (2) Kopyalanan sözleşme, backend'in güncel sözleşmesiyle aynı mı?
  if (existsSync(BACKEND)) {
    if (read(BACKEND) !== read(LOCAL)) {
      fail(`Backend sözleşmesi değişmiş (${BACKEND}). 'npm run gen:api' çalıştırıp tipleri güncelleyin ve commit edin.`);
    }
    console.log("✓ Kopya, backend'in güncel sözleşmesiyle aynı.");
  } else {
    console.warn(`Uyarı: backend sözleşmesi bulunamadı (${BACKEND}); kopyanın güncelliği doğrulanamadı.`);
  }
} else {
  fail("Kullanım: node scripts/api-contract.mjs gen|check");
}
