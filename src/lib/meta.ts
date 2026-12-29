export const base=process.env.NEXT_PUBLIC_SITE_URL ? new URL(process.env.NEXT_PUBLIC_SITE_URL).origin : process.env.VERCEL_PROJECT_PRODUCTION_URL ? "https://"+process.env.VERCEL_PROJECT_PRODUCTION_URL : "https://rankfight-genrank.vercel.app";
export function meta(title:string,description:string,path:string){
 return {title,description,alternates:{canonical:path},openGraph:{title,description,url:path,images:[base+"/og?title="+encodeURIComponent(title)]}}
}
