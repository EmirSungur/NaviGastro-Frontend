/** Admin panelde menüyü etkileyen bir değişiklik kaydedildikten sonra çağrılır; /[slug]/menu ISR önbelleğini boşaltır. */
export async function revalidateMenu(slug: string): Promise<void> {
  try {
    await fetch("/api/revalidate-menu", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug }),
    });
  } catch {
    // Önbellek boşaltma başarısız olsa da işlem tamamlanmış sayılır; en kötü ihtimalle
    // menü 30sn içinde kendiliğinden güncellenir.
  }
}
