import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

// Yüklenen görseller artık Supabase Storage yerine backend'in /uploads/** statik
// dosya sunucusundan geliyor — next/image için izinli origin, API URL'inden türetilir.
const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080/api";
const apiOrigin = new URL(apiUrl);

// Next 16, görsel optimizasyonunda özel/yerel IP'lere giden istekleri SSRF
// koruması olarak engelliyor. Geliştirmede backend localhost'ta olduğu için bu
// koruma menü görsellerini bloke ediyor; bu yüzden yalnızca API adresi gerçekten
// yerelse devre dışı bırakıyoruz. Sunucuda NEXT_PUBLIC_API_URL gerçek bir alan
// adı olacağından koruma kendiliğinden yeniden devreye girer.
const isLocalApi = ["localhost", "127.0.0.1", "[::1]", "::1"].includes(apiOrigin.hostname);

const nextConfig: NextConfig = {
  output: "standalone",
  images: {
    remotePatterns: [new URL("/uploads/**", apiOrigin.origin)],
    ...(isLocalApi ? { dangerouslyAllowLocalIP: true } : {}),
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
