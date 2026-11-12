"use client";

// page.tsx hatayı yeniden fırlatır (ISR'ye yazılmasın); Next son başarılı sayfayı sunar, yoksa bu ekran çıkar.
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
