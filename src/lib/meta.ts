export const base = process.env.NEXT_PUBLIC_SITE_URL
  ? new URL(process.env.NEXT_PUBLIC_SITE_URL).origin
  : process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL
    : "http://localhost:3000";
export function meta(title: string, description: string, path: string) {
  title += " | 배터리 1%의 배신";
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: path,
      locale: "ko_KR",
      type: "website" as const,
    },
  };
}
export type Params = { params: Promise<{ categoryKey: string }> };

