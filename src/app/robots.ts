import { base } from "@/lib/meta";
export default function robots() {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: base + "/sitemap.xml",
  };
}
