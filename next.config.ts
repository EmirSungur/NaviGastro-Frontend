import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

// Yüklenen görseller artık Supabase Storage yerine backend'in /uploads/** statik
// dosya sunucusundan geliyor — next/image için izinli origin, API URL'inden türetilir.
const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api";
const apiOrigin = new URL(apiUrl);

// Ortam koruması: NEXT_PUBLIC_API_URL build sırasında koda gömülür. Canlı (production) build'i
// adres verilmeden ya da yerel adresle yapılırsa, canlı site kullanıcının kendi localhost'una istek
// atardı. Yerel production denemeleri (Docker dev, CI) için ALLOW_LOCAL_API=true verilir.
if (process.env.NODE_ENV === "production" && process.env.ALLOW_LOCAL_API !== "true") {
  const configured = process.env.NEXT_PUBLIC_API_URL;
  const isLocal = configured ? ["localhost", "127.0.0.1", "[::1]", "::1"].includes(new URL(configured).hostname) : true;
  if (!configured || isLocal) {
    throw new Error(
      "Production build için NEXT_PUBLIC_API_URL, backend'in herkese açık adresi olmalı " +
        "(ör. https://api.ornek.com/api). Yerel deneme için ALLOW_LOCAL_API=true verin.",
    );
  }
}

// Next 16, görsel optimizasyonunda özel/yerel IP'lere giden istekleri SSRF
// koruması olarak engelliyor. Geliştirmede backend localhost'ta olduğu için bu
// koruma menü görsellerini bloke ediyor; bu yüzden yalnızca API adresi gerçekten
// yerelse devre dışı bırakıyoruz. Sunucuda NEXT_PUBLIC_API_URL gerçek bir alan
// adı olacağından koruma kendiliğinden yeniden devreye girer.
const isLocalApi = ["localhost", "127.0.0.1", "[::1]", "::1"].includes(apiOrigin.hostname);

const nextConfig: NextConfig = {
  output: "standalone",
  // Geliştirmede sol altta çıkan Next.js rozeti kapatıldı. (Zaten yalnızca
  // `next dev` sırasında görünür, production build'e hiç dahil edilmez.)
  // Derleme/çalışma zamanı hataları bu ayardan etkilenmez, gösterilmeye devam eder.
  devIndicators: false,
  images: {
    remotePatterns: [new URL("/uploads/**", apiOrigin.origin)],
    // next/image optimizasyonu sunucu tarafında (SSR) görseli fetch eder. API
    // adresi yerelse (localhost/127.0.0.1) bu adres tarayıcı için doğru olsa
    // bile, Docker gibi ortamlarda sunucu sürecinin kendisi için farklı bir
    // ağ konumunu işaret edebilir (ör. backend ayrı bir konteynerde). Bu
    // durumda optimizasyonu kapatıp tarayıcının orijinal URL'i doğrudan
    // çekmesine izin veriyoruz. Sunucuda NEXT_PUBLIC_API_URL gerçek bir alan
    // adı olacağından optimizasyon kendiliğinden yeniden devreye girer.
    ...(isLocalApi ? { dangerouslyAllowLocalIP: true, unoptimized: true } : {}),
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
