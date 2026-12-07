import { cache } from 'react';
import { one, rows, sql } from '@/lib/db';
import type { Kind } from './model';

export type SiteCard = {
  id: string; kind: Kind; slug: string; title: string; summary: string;
  state: 'draft' | 'published'; access: 'public' | 'members';
  sort_order: number; featured: boolean; show_answers: boolean;
  image_id: string | null; file_id: string | null; published_at: Date | null; updated_at: Date;
  fields: Record<string,string>;
};
export type SiteItem = SiteCard & { body: string; answer_id: string | null };
export type Search = Record<string, string | string[] | undefined>;
export const valueOf = (input: Search, key: string) => {
  const value = input[key];
  return (typeof value === 'string' ? value : '').trim().slice(0,120);
};
const publicFields = sql`fields - 'correct' - 'explanation'`;
const allColumns = sql`id, kind, slug, title, summary, state, access, sort_order, featured, show_answers,
  image_id, file_id, published_at, updated_at`;
const published = sql`state = 'published' AND published_at <= now()`;
const publicOnly = sql`${published} AND access = 'public'`;
const order = sql`featured DESC, sort_order, published_at DESC, id`;
export const siteItem = cache((kind: Kind, slug: string, members = false) => one<SiteItem>(sql`
  SELECT ${allColumns}, body,
    CASE WHEN show_answers THEN answer_id END AS answer_id,
    CASE WHEN show_answers THEN fields ELSE ${publicFields} END AS fields
  FROM site_content WHERE kind=${kind} AND slug=${slug} AND ${published}
    AND (access='public' OR ${members})`));
export const siteSettings = cache(async () => {
  const [site, profile] = await Promise.all([siteItem('site','main'),siteItem('profile','teacher')]);
  if (!site || !profile) throw new Error('Public site configuration is missing');
  return { site, profile };
});
export const section = (kind: Kind, count = 50) => rows<SiteItem>(sql`
  SELECT ${allColumns}, body, NULL::uuid AS answer_id, ${publicFields} AS fields
  FROM site_content WHERE kind=${kind} AND ${publicOnly}
  ORDER BY sort_order, published_at DESC, id LIMIT ${count}`);
export const pageSize = 12;
const searchTerm = (s: string) => '%' + s.replace(/[\\%_]/g, char => '\\' + char) + '%';
export function listing(kind: Kind, input: Search, members = false, size = pageSize, recent = false) {
  const page = Math.max(1,Math.min(1000,Number.parseInt(valueOf(input,'page'),10) || 1));
  const q = valueOf(input,'q');
  const filters = ['grade','chapter','topic','difficulty','category','format','textbook','exam']
    .flatMap(key => {
      const value = valueOf(input,key);
      return value ? [sql`AND fields->>${key} = ${value}`] : [];
    });
  const matches = q ? sql`AND concat_ws(' ',title,summary,body,fields->>'tags',fields->>'topic') ILIKE ${searchTerm(q)}` : sql``;
  const ordering = recent ? sql`published_at DESC, id` : order;
  return rows<SiteCard>(sql`SELECT ${allColumns}, ${publicFields} AS fields FROM site_content
    WHERE kind=${kind} AND ${published} AND (access='public' OR ${members})
    ${matches} ${sql.join(filters,sql` `)} ORDER BY ${ordering}
    LIMIT ${size+1} OFFSET ${(page-1)*size}`);
}
export function filterValues(kind: Kind, key: string, members = false) {
  return rows<{value: string}>(sql`SELECT DISTINCT fields->>${key} AS value FROM site_content
    WHERE kind=${kind} AND ${published} AND (access='public' OR ${members})
      AND coalesce(fields->>${key},'') <> '' ORDER BY value LIMIT 200`);
}
export function sitemapItems() {
  return rows<{ kind: Kind; slug: string; updated_at: Date }>(sql`
    SELECT kind,slug,updated_at FROM site_content WHERE ${publicOnly} AND kind IN ('question','resource','article')
    ORDER BY kind, slug LIMIT 45000`);
}
export function adminItems(kind: Kind, page: number, query = '') {
  return rows<SiteCard>(sql`SELECT ${allColumns}, '{}'::jsonb AS fields FROM site_content
    WHERE kind=${kind} AND title ILIKE ${searchTerm(query)}
    ORDER BY updated_at DESC,id LIMIT 31 OFFSET ${(page-1)*30}`);
}
export function adminItem(kind: Kind, id: string) {
  return one<SiteItem>(sql`SELECT * FROM site_content WHERE kind=${kind} AND id=${id}`);
}
export const isMember = (user: { must_change: boolean } | undefined) => !!user && !user.must_change;
