import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NaviGastro | Dijital Menü",
  description:
    "NaviGastro; kafe ve restoranlar için geliştirilmiş, mobil uyumlu, kullanıcı dostu ve hızlı " +
    "bir QR menü çözümüdür. Şık, kişiselleştirilebilir tasarımı; çoklu dil desteği ve çoklu " +
    "işletme yapısıyla markanıza özel profesyonel bir dijital menü deneyimi sunar.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
