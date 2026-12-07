import type { MetadataRoute } from 'next';
import { sitemapItems } from '@/lib/site/data';
import { canIndex, itemPath, publicUrl } from '@/lib/site/seo';
export const dynamic = 'force-dynamic';
const paths: Record<string,string> = {question:'question-bank',resource:'resources',article:'blog'};
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!canIndex) return [];
  const items = await sitemapItems();
  return [
    ...['/','/about','/classes','/question-bank','/resources','/blog','/consultation','/contact','/privacy'].map(path=>({url:publicUrl(path)})),
    ...items.map(item=>({url:publicUrl(itemPath(paths[item.kind],item.slug)),lastModified:item.updated_at})),
  ];
}
