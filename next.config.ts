import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Kullanici klasorunde baska bir lockfile oldugu icin kok dizini acikca belirtiyoruz.
  // Aksi halde Turbopack tum kullanici klasorunu izler ve her sayfa saniyelerce surer.
  outputFileTracingRoot: import.meta.dirname,
  turbopack: {
    root: import.meta.dirname,
  },
  // prisma sunucu tarafinda kendi dosyalarini okur, bundle edilmemeli.
  serverExternalPackages: ["@prisma/client"],
  outputFileTracingIncludes: {
    "/panel/denemeler/yukle": ["./data/format-profiles/**"],
  },
  experimental: {
    optimizePackageImports: ["recharts"],
    // Dinamik sayfalar varsayilan olarak her geciste yeniden istenir.
    // Bir kez acilan sayfa bu sure boyunca aninda geri gelir.
    staleTimes: {
      dynamic: 300,
      static: 600,
    },
    serverActions: {
      // Bir denemede 30+ ogrencinin sonucu yuklenebiliyor.
      bodySizeLimit: "25mb",
      allowedOrigins: ["denemely.vercel.app", "*.vercel.app"],
    },
  },
};

export default nextConfig;
