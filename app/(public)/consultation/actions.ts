'use server';

import { headers } from 'next/headers';
import { limit } from '@/lib/auth';
import { db, one, sql } from '@/lib/db';
import { digest } from '@/lib/password';
import { consultationSchema, formText } from '@/lib/site/model';

type State = { error?: string; success?: string };
const confirmation = 'درخواست شما ثبت شد. برای پیگیری از روش ارتباطی انتخاب‌شده استفاده می‌شود.';
export async function submitConsultation(_: State, form: FormData): Promise<State> {
  const txt = (key: string) => formText(form,key);
  const h = await headers();
  if (h.get('sec-fetch-site') === 'cross-site') return { error:'درخواست معتبر نیست.' };
  if (txt('website')) return { success:confirmation };
  const validated = consultationSchema.safeParse({
    requestKey:txt('requestKey'), fullName:txt('fullName'), phone:txt('phone'), grade:txt('grade'),
    category:txt('category'), goal:txt('goal'), method:txt('method'), details:txt('details'), consent:txt('consent'),
  });
  if (!validated.success) return { error:'لطفاً اطلاعات الزامی، شماره همراه ایران و رضایت پیگیری را بررسی کنید.' };
  const item = validated.data;
  const ip = (h.get('x-vercel-forwarded-for') || 'local').split(',')[0].trim().slice(0,100);
  const fingerprint = digest(JSON.stringify([item.phone,item.fullName,item.category,item.goal,item.details]));
  try {
    if (!(await limit('site-consultation-ip:' + ip,12,3600))) return { error:'تعداد درخواست‌ها زیاد است. بعداً دوباره تلاش کنید.' };
    const seen = await one(sql`SELECT id FROM site_consultations WHERE request_key=${item.requestKey} AND fingerprint=${fingerprint}`);
    if (seen) return { success:confirmation };
    if (!(await limit('site-consultation-phone:' + item.phone,5,3600))) return { error:'تعداد درخواست‌ها زیاد است. بعداً دوباره تلاش کنید.' };
    const accepted = await db.transaction(async tx => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtextextended(${fingerprint},724))`);
      const duplicate = await one(sql`SELECT id FROM site_consultations
        WHERE fingerprint=${fingerprint} AND created_at > now()-interval '30 minutes'`,tx);
      if (duplicate) return true;
      const category = await one<{title:string}>(sql`SELECT title FROM site_content
        WHERE kind='category' AND slug=${item.category} AND state='published' AND access='public'`,tx);
      if (!category) return false;
      const inserted = await one(sql`INSERT INTO site_consultations
        (request_key,fingerprint,full_name,phone,grade,category,goal,method,details)
        VALUES (${item.requestKey},${fingerprint},${item.fullName},${item.phone},${item.grade},${category.title},${item.goal},${item.method},${item.details})
        ON CONFLICT(request_key) DO NOTHING RETURNING id`,tx);
      return !!inserted;
    });
    return accepted ? { success:confirmation } : { error:'صفحه را تازه‌سازی کنید و نوع مشاوره را دوباره انتخاب کنید.' };
  } catch {
    return { error:'ثبت درخواست در حال حاضر ممکن نیست. کمی بعد دوباره تلاش کنید.' };
  }
}
