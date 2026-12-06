import { NextRequest } from 'next/server';
import sharp from 'sharp';
import { identity, limit } from '@/lib/auth';
import { audit, db, one, sql } from '@/lib/db';
import { sameOrigin } from '@/lib/http';
import { genericPrivate, maxUpload, mediaType } from '@/lib/site/media';

export async function POST(req: NextRequest) {
  const user = await identity();
  const error = (text: string,status: number) => Response.json({ error:text },{ status,headers:genericPrivate });
  if (!user || user.role !== 'teacher' || user.must_change || !sameOrigin(req)) return error('دسترسی مجاز نیست.',403);
  if (!(await limit('site-upload:' + user.id,30,3600))) return error('سقف بارگذاری موقتاً پر شده است.',429);
  if (Number(req.headers.get('content-length')) > maxUpload + 65536) return error('حداکثر حجم فایل ۳ مگابایت است.',413);
  let file: FormDataEntryValue | null;
  try { file = (await req.formData()).get('file'); } catch { return error('فایل خوانده نشد.',400); }
  if (!(file instanceof File) || file.size < 16 || file.size > maxUpload) return error('اندازهٔ فایل مجاز نیست.',400);
  let content = Buffer.from(await file.arrayBuffer());
  let mime = mediaType(content);
  if (!mime || (file.type && file.type !== 'application/octet-stream' && file.type !== mime))
    return error('فقط PNG، JPEG، WebP و PDF معتبر پذیرفته می‌شود.',400);
  if (mime.startsWith('image/')) {
    try {
      content = Buffer.from(await sharp(content, { limitInputPixels: 24000000 })
        .rotate().resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 82 }).toBuffer());
      mime = 'image/webp';
    } catch {
      return error('تصویر معتبر نیست یا ابعاد آن بیش از حد مجاز است.',400);
    }
    if (content.length > maxUpload) return error('حجم تصویر بیش از حد مجاز است.',413);
  }
  const name = file.name.replace(/[\x00-\x1f\x7f/\\]/g,'_').trim().slice(0,140) || 'document';
  const stored = await db.transaction(async tx => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(4263904)`);
    const used = await one<{bytes:number}>(sql`SELECT coalesce(sum(octet_length(content)),0)::int AS bytes FROM site_media`,tx);
    if ((used?.bytes ?? 0) + content.length > 50000000) return;
    const row = await one<{id:string;name:string}>(sql`INSERT INTO site_media(name,mime,content)
      VALUES (${name},${mime},${content}) RETURNING id,name`,tx);
    if (row) await audit(tx,user.id,'upload','site_media',row.id);
    return row;
  }).catch(() => null);
  if (stored === null) return error('ذخیرهٔ فایل انجام نشد.',500);
  if (!stored) return error('فضای رسانه پر است. رسانه‌های بدون استفاده را حذف کنید.',409);
  return Response.json(stored,{ status:201,headers:genericPrivate });
}
