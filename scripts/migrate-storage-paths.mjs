// Eski (restoran klasörü olmayan) storage dosyalarını restaurants/<id>/... altına taşır.
// Admin girişi gerektirir (service role gerekmez, storage.move + DB update için
// oturum açmış adminin RLS yetkisi yeterlidir).
//
// Kullanım:
//   MIGRATE_ADMIN_EMAIL=... MIGRATE_ADMIN_PASSWORD=... node scripts/migrate-storage-paths.mjs
//
// Not: sadece taşıdığı dosyaların URL'sini o dosyayı referans eden
// products/categories/settings satırlarında günceller. Hiçbir tabloda
// referansı bulunamayan dosyalar silinmez, sadece raporlanır.

import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";

const envFile = fs.readFileSync(new URL("../.env.local", import.meta.url), "utf-8");
const env = Object.fromEntries(
  envFile
    .split("\n")
    .filter((l) => l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
    }),
);

const ADMIN_EMAIL = process.env.MIGRATE_ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.MIGRATE_ADMIN_PASSWORD;

if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error("MIGRATE_ADMIN_EMAIL ve MIGRATE_ADMIN_PASSWORD ortam değişkenleri zorunludur.");
  process.exit(1);
}

const BUCKET = "menu-images";
const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

function publicUrlFor(path) {
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

async function listAllFiles(prefix) {
  const { data, error } = await supabase.storage.from(BUCKET).list(prefix, { limit: 1000 });
  if (error) {
    console.error(`Liste alınamadı (${prefix || "/"}):`, error.message);
    return [];
  }
  let files = [];
  for (const entry of data ?? []) {
    const path = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.id === null) {
      // klasör
      files = files.concat(await listAllFiles(path));
    } else {
      files.push(path);
    }
  }
  return files;
}

async function findOwningRestaurant(url) {
  const tables = [
    { table: "products", column: "image_url" },
    { table: "categories", column: "image_url" },
    { table: "settings", column: "logo_url" },
    { table: "settings", column: "cover_image_url" },
  ];
  for (const { table, column } of tables) {
    const { data } = await supabase.from(table).select(`id, restaurant_id, ${column}`).eq(column, url).limit(1);
    if (data && data.length > 0) {
      return { table, column, row: data[0] };
    }
  }
  return null;
}

async function main() {
  const { error: authError } = await supabase.auth.signInWithPassword({
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
  });
  if (authError) {
    console.error("Giriş başarısız:", authError.message);
    process.exit(1);
  }

  console.log("Bucket taranıyor...");
  const allFiles = await listAllFiles("");
  const legacyFiles = allFiles.filter((p) => !p.startsWith("restaurants/"));

  console.log(`${legacyFiles.length} eski (klasörsüz) dosya bulundu.`);

  let moved = 0;
  let orphaned = 0;

  for (const oldPath of legacyFiles) {
    const oldUrl = publicUrlFor(oldPath);
    const owner = await findOwningRestaurant(oldUrl);

    if (!owner) {
      console.log(`  ? sahipsiz (referans bulunamadı): ${oldPath}`);
      orphaned++;
      continue;
    }

    const topFolder = oldPath.split("/")[0]; // products / categories / logo / cover
    const fileName = oldPath.split("/").pop();
    const newPath = `restaurants/${owner.row.restaurant_id}/${topFolder}/${fileName}`;

    const { error: moveError } = await supabase.storage.from(BUCKET).move(oldPath, newPath);
    if (moveError) {
      console.error(`  ✗ taşınamadı: ${oldPath} (${moveError.message})`);
      continue;
    }

    const newUrl = publicUrlFor(newPath);
    const { error: updateError } = await supabase
      .from(owner.table)
      .update({ [owner.column]: newUrl })
      .eq("id", owner.row.id);

    if (updateError) {
      console.error(`  ✗ DB güncellenemedi (dosya taşındı ama URL eski kaldı): ${oldPath} (${updateError.message})`);
      continue;
    }

    console.log(`  ✓ ${oldPath} → ${newPath}`);
    moved++;
  }

  console.log(`Bitti. ${moved} dosya taşındı, ${orphaned} dosya sahipsiz (dokunulmadı).`);
  process.exit(0);
}

main();
