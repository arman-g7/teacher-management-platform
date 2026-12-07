import { identity, limit } from '@/lib/auth';
import { audit, db } from '@/lib/db';
import { genericPrivate } from '@/lib/site/media';
import { consultationList, csvCell } from '@/lib/site/consultations';
import { choice, grades, methods, statuses } from '@/lib/site/model';

export async function GET(req: Request) {
  const user = await identity();
  if (!user || user.must_change || user.role !== 'teacher') return new Response(null,{status:404,headers:genericPrivate});
  if (!(await limit('site-export:' + user.id,10,3600))) return new Response(null,{status:429,headers:genericPrivate});
  const params = new URL(req.url).searchParams;
  const records = await consultationList(params.get('status')?.slice(0,20) ?? '',params.get('q')?.slice(0,120) ?? '',10001);
  if (records.length > 10000) return new Response('لطفاً برای دریافت خروجی از فیلتر استفاده کنید.',{status:422,headers:genericPrivate});
  const lines = [
    ['نام','شماره تماس','پایه','نوع مشاوره','هدف','روش ارتباط','توضیحات','وضعیت','زمان ثبت'],
    ...records.map(r => [r.full_name,r.phone,choice(grades,r.grade),r.category,r.goal,choice(methods,r.method),r.details,choice(statuses,r.status),r.created_at.toISOString()]),
  ];
  await audit(db,user.id,'export','site_consultation','csv',{ count:records.length });
  return new Response('\uFEFF' + lines.map(line => line.map(csvCell).join(',')).join('\r\n'), { headers:{
    ...genericPrivate, 'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="consultations.csv"',
  }});
}
