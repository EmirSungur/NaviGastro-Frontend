/** Menüyü etkileyen kayıttan sonra /[slug]/menu ISR önbelleğini boşaltır. */
export async function revalidateMenu(slug: string): Promise<void> {
  try {
    await fetch("/api/revalidate-menu", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug }),
    });
  } catch {
    // Başarısız olsa da işlem tamam; menü en geç 30 sn'de güncellenir.
  }
}
