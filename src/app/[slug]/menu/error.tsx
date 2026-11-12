"use client";

// Menü verisi alınamazsa (ör. backend geçici olarak kapalı) hata ISR önbelleğine yazılmasın
// diye page.tsx hatayı yeniden fırlatır; Next son başarılı sayfayı sunmaya devam eder, yoksa bu ekran görünür.
export default function MenuError() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background px-6 text-center">
      <h1 className="text-xl font-bold">Menü şu anda yüklenemiyor</h1>
      <p className="max-w-xs text-sm text-muted-foreground">
        Lütfen birazdan tekrar deneyin. Sorun devam ederse restorana bildirin.
      </p>
    </div>
  );
}
