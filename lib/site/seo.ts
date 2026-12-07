import type { Metadata } from 'next';
import { siteSettings } from './data';
import { siteOrigin as origin } from './origin';
export { origin };
export const canIndex = !process.env.VERCEL_ENV || process.env.VERCEL_ENV === 'production';
export const publicUrl = (path: string) => new URL(path,origin).href;
export const itemPath = (collection: string, slug: string) => '/' + collection + '/' + encodeURIComponent(slug);
export async function pageMeta(path: string, title: string, description: string, options: {
  noindex?: boolean; photo?: string | null; imageAlt?: string; article?: {publishedTime?:string;modifiedTime:string};
} = {}): Promise<Metadata> {
  const {site} = await siteSettings();
  const fullTitle = path === '/' ? title : title + ' | ' + site.title;
  const url = publicUrl(path);
  const image = options.photo ? '/api/site-media/' + options.photo : '/majid-shimi-social.png';
  const robots = canIndex && !options.noindex;
  return {
    metadataBase: new URL(origin), title:fullTitle, description,
    alternates:{ canonical:url },
    robots:{ index:robots,follow:canIndex && !options.noindex },
    openGraph:{ title:fullTitle,description,url,siteName:site.title,locale:'fa_IR',
      images:[{url:image,alt:options.imageAlt || site.title}], ...(options.article ? {type:'article',...options.article} : {type:'website'}) },
    twitter:{ card:'summary_large_image',title:fullTitle,description,images:[image] },
    verification: path === '/' && process.env.GOOGLE_SITE_VERIFICATION ? { google:process.env.GOOGLE_SITE_VERIFICATION } : undefined,
  };
}
