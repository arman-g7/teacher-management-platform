import { identity } from '@/lib/auth';
import { one, sql } from '@/lib/db';
import { uuidSchema } from '@/lib/site/model';
import { genericPrivate } from '@/lib/site/media';
import { isMember } from '@/lib/site/data';

export async function GET(_: Request, {params}: {params:Promise<{id:string}>}) {
  const {id} = await params;
  if (!uuidSchema.safeParse(id).success) return new Response(null,{status:404,headers:genericPrivate});
  const user = await identity();
  const admin = isMember(user) && user?.role === 'teacher';
  const file = await one<{mime:string;content:Buffer}>(sql`SELECT m.mime,m.content FROM site_media m WHERE m.id=${id}
    AND (${admin} OR EXISTS (
      SELECT 1 FROM site_content c WHERE c.state='published' AND c.published_at<=now()
      AND (c.access='public' OR ${isMember(user)})
      AND (c.image_id=m.id OR c.file_id=m.id OR (c.answer_id=m.id AND c.show_answers))
    ))`);
  if (!file) return new Response(null,{status:404,headers:genericPrivate});
  return new Response(new Uint8Array(file.content),{ headers:{
    ...genericPrivate, 'Content-Type':file.mime, 'Content-Security-Policy':"default-src 'none'; sandbox",
    'Content-Disposition':file.mime === 'application/pdf' ? 'attachment; filename="majid-shimi.pdf"' : 'inline',
  }});
}
