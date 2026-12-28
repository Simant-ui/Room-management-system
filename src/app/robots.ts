import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base = process.env.APP_URL || "https://rms.jazclothing.com";
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/marketplace", "/help", "/login", "/register"],
        disallow: ["/admin", "/dashboard", "/tenant", "/change-password", "/pay/", "/api/"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
