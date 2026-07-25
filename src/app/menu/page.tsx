export default function MenuFallbackPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background px-6 text-center">
      <h1 className="text-xl font-bold">Menüye erişmek için QR kodu okutun</h1>
      <p className="max-w-xs text-sm text-muted-foreground">
        Her restoranın kendine özel bir menü bağlantısı vardır. Lütfen masadaki QR kodu okutun.
      </p>
    </div>
  );
}
