'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { identity, limit } from '@/lib/auth';
import { audit, db, json, one, sql } from '@/lib/db';
import { formText, kinds, parseContent, sectionKeys, statuses, uuidSchema, type Kind } from '@/lib/site/model';

type State = { error?: string; success?: string };
async function editor() {
  const user = await identity();
  if (user?.role === 'teacher' && !user.must_change && await limit('site-admin:' + user.id,160,3600)) return user;
}
export async function saveContent(kind: Kind, id: string | null, _: State, form: FormData): Promise<State> {
  const user = await editor();
  if (!user || !Object.hasOwn(kinds,kind) || (id && !uuidSchema.safeParse(id).success)) return { error:'دسترسی مجاز نیست.' };
  const parsed = parseContent(kind,form);
  if (!parsed.data) return { error: parsed.error };
  const item = parsed.data;
  if ((kind === 'site' && (!id || item.slug !== 'main')) ||
      (kind === 'profile' && (!id || item.slug !== 'teacher')) ||
      (kind === 'section' && (!id || !sectionKeys.includes(item.slug)))) return { error:'شناسهٔ این بخش ثابت است.' };
  let saved: { id: string } | undefined;
  try {
    saved = await db.transaction(async tx => {
      for (const [media, image] of [[item.imageId,true],[item.fileId,false],[item.answerId,false]] as const) {
        if (!media) continue;
        const row = await one<{mime:string}>(sql`SELECT mime FROM site_media WHERE id=${media} FOR KEY SHARE`,tx);
        if (!row || image !== row.mime.startsWith('image/')) return;
      }
      const values = sql`${item.slug},${item.title},${item.summary},${item.body},${json(item.fields)},${item.state},
        ${item.access},${item.sortOrder},${item.featured},${item.showAnswers},${item.imageId},${item.fileId},${item.answerId}`;
      const columns = sql`slug,title,summary,body,fields,state,access,sort_order,featured,show_answers,image_id,file_id,answer_id`;
      const row = id
        ? await one<{id:string}>(sql`UPDATE site_content SET (${columns})=(${values}),updated_at=now(),
            published_at=CASE WHEN ${item.state}='published' THEN coalesce(published_at,now()) ELSE published_at END
            WHERE id=${id} AND kind=${kind}

            AND date_trunc('milliseconds',updated_at) = date_trunc('milliseconds',${formText(form,'revision')}::timestamptz)
            AND (published_at IS NULL OR slug=${item.slug}) RETURNING id`,tx)
        : await one<{id:string}>(sql`INSERT INTO site_content (kind,${columns},published_at)
            VALUES (${kind},${values},CASE WHEN ${item.state}='published' THEN now() END) RETURNING id`,tx);
      if (row) await audit(tx,user.id,'save','site_content',row.id,{ kind, state:item.state });
      return row;
    });
  } catch (error) {
    const code = (error as {cause?:{code?:string}}).cause?.code;
    return { error: code === '23505' ? 'این شناسه از قبل استفاده شده است.' : 'ذخیره انجام نشد. دوباره تلاش کنید.' };
  }
  if (!saved) return { error: 'رسانه، شناسه و نسخهٔ رکورد را بررسی کنید. برای ویرایش هم‌زمان صفحه را تازه‌سازی کنید.' };
  revalidatePath('/', 'layout');
  if (!id) redirect('/website/' + kind + '/' + saved.id);
  return { success:'تغییرات ذخیره شد.' };
}

export async function deleteContent(kind: Kind, id: string, _: State, form: FormData): Promise<State> {
  const user = await editor();
  if (!user || !uuidSchema.safeParse(id).success || !Object.hasOwn(kinds,kind) ||
      ['site','profile','section'].includes(kind) || formText(form,'confirm') !== 'on') return { error:'حذف مجاز نیست.' };
  await db.transaction(async tx => {
    const deleted = await one<{id:string}>(sql`DELETE FROM site_content WHERE id=${id} AND kind=${kind} RETURNING id`,tx);
    if (deleted) await audit(tx,user.id,'delete','site_content',id,{ kind });
  });
  revalidatePath('/', 'layout');
  redirect('/website/' + kind);
}

export async function updateConsultation(id: string, _: State, form: FormData): Promise<State> {
  const user = await editor();
  const status = formText(form,'status'), notes = formText(form,'notes').trim();
  if (!user || !uuidSchema.safeParse(id).success || !Object.hasOwn(statuses,status) || notes.length > 3000)
    return { error:'داده یا دسترسی نامعتبر است.' };
  const updated = await db.transaction(async tx => {
    const row = await one(sql`UPDATE site_consultations SET status=${status},notes=${notes},updated_at=now()
      WHERE id=${id} AND date_trunc('milliseconds',updated_at)=${formText(form,'revision')}::timestamptz RETURNING id`,tx);
    if (row) await audit(tx,user.id,'update','site_consultation',id,{ status });
    return row;
  }).catch(() => undefined);
  revalidatePath('/website/consultations');
  return updated ? { success:'وضعیت درخواست ذخیره شد.' } : { error:'ذخیره انجام نشد. صفحه را تازه‌سازی کنید.' };
}

export async function deleteMedia(id: string, _: State, form: FormData): Promise<State> {
  const user = await editor();
  if (!user || !uuidSchema.safeParse(id).success || formText(form,'confirm') !== 'on') return { error:'حذف مجاز نیست.' };
  const deleted = await db.transaction(async tx => {
    const row = await one(sql`DELETE FROM site_media WHERE id=${id} RETURNING id`,tx);
    if (row) await audit(tx,user.id,'delete','site_media',id);
    return row;
  }).catch(() => undefined);
  revalidatePath('/website/media');
  return deleted ? { success:'فایل حذف شد.' } : { error:'فایل یافت نشد یا هنوز در محتوا استفاده می‌شود.' };
}
