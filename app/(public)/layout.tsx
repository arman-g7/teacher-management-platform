import type { ReactNode } from 'react';
import localFont from 'next/font/local';
import { siteSettings } from '@/lib/site/data';
import { PublicShell } from '@/components/site/shell';
import './public.css';
const arabic = localFont({
  src: '../../node_modules/@fontsource-variable/vazirmatn/files/vazirmatn-arabic-wght-normal.woff2',
  variable: '--ps-font-arabic', weight: '100 900', display: 'optional', adjustFontFallback: false,
});
const latin = localFont({
  src: '../../node_modules/@fontsource-variable/vazirmatn/files/vazirmatn-latin-wght-normal.woff2',
  variable: '--ps-font-latin', weight: '100 900', display: 'optional', adjustFontFallback: false,
});
export const dynamic = 'force-dynamic';
export default async function Layout({children}:{children:ReactNode}) {
  const {site} = await siteSettings();
  return <PublicShell site={site} fonts={arabic.variable + " " + latin.variable}>{children}</PublicShell>;
}
