import type { MetadataRoute } from 'next';
import { canIndex, origin } from '@/lib/site/seo';
export default function robots(): MetadataRoute.Robots {
  if (!canIndex) return { rules:{userAgent:'*',disallow:['/','/api/site-media/']} };
  return { rules:{userAgent:'*',allow:['/','/api/site-media/'],disallow:[
    '/website','/login','/dashboard','/profile','/schools','/students','/attendance','/calendar',
    '/exams','/questions','/grades','/reports','/settings','/take','/notifications','/api/',
  ]}, sitemap:origin+'/sitemap.xml',host:origin };
}
