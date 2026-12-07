import { rows, sql, one } from '@/lib/db';
import { normalizeDigits, statuses } from './model';
export type Consultation = {
  id: string; full_name: string; phone: string; grade: string; category: string;
  goal: string; method: string; details: string; notes: string; status: string;
  created_at: Date; updated_at: Date;
};
export function consultationList(status: string, query: string, count: number, offset = 0) {
  const filter = Object.hasOwn(statuses,status) ? sql`AND status=${status}` : sql``;
  const term = '%' + normalizeDigits(query).replace(/[\\%_]/g,c => '\\' + c) + '%';
  return rows<Consultation>(sql`SELECT id,full_name,phone,grade,category,goal,method,details,notes,status,created_at,updated_at
    FROM site_consultations WHERE (full_name ILIKE ${term} OR phone ILIKE ${term} OR category ILIKE ${term}) ${filter}
    ORDER BY created_at DESC,id LIMIT ${count} OFFSET ${offset}`);
}
export function consultationById(id: string) {
  return one<Consultation>(sql`SELECT id,full_name,phone,grade,category,goal,method,details,notes,status,created_at,updated_at
    FROM site_consultations WHERE id=${id}`);
}
export function csvCell(value: string) {
  const safe = /^[\s\uFEFF]*[=+@-]|^[\t\r\n]/.test(value) ? "'" + value : value;
  return '"' + safe.replaceAll('"','""') + '"';
}
