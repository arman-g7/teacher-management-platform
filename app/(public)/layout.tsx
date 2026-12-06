import type { ReactNode } from 'react';
import { siteSettings } from '@/lib/site/data';
import { PublicShell } from '@/components/site/shell';
import './public.css';
export const dynamic = 'force-dynamic';
export default async function Layout({children}:{children:ReactNode}) {
  const {site} = await siteSettings();
  return <PublicShell site={site}>{children}</PublicShell>;
}
