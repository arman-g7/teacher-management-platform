import { z } from 'zod';

export const kinds = {
  site: 'تنظیمات سایت، تماس و سئو',
  profile: 'پروفایل استاد',
  section: 'بخش‌های صفحه اصلی',
  service: 'خدمات آموزشی',
  question: 'بانک سوالات عمومی',
  resource: 'منابع آموزشی',
  article: 'مقالات',
  announcement: 'اطلاعیه‌ها',
  faq: 'سوالات متداول',
  category: 'دسته‌های مشاوره',
} as const;
export type Kind = keyof typeof kinds;
export const publicKinds = { 'question-bank': 'question', resources: 'resource', blog: 'article' } as const;
export type Library = keyof typeof publicKinds;
export const grades = { '10': 'دهم', '11': 'یازدهم', '12': 'دوازدهم', graduate: 'فارغ‌التحصیل', other: 'سایر' };
export const levels = { easy: 'آسان', medium: 'متوسط', hard: 'دشوار', expert: 'بسیار دشوار', gifted: 'پیشرفته و ویژه تیزهوشان' };
export const formats = {
  choice: 'تستی چهارگزینه‌ای', written: 'تشریحی', conceptual: 'مفهومی',
  calculation: 'محاسباتی', mixed: 'ترکیبی', multistep: 'چندمرحله‌ای',
  comprehensive: 'آزمون جامع', final: 'امتحان نهایی', mock: 'آزمون آزمایشی کنکور',
};
export const resourceTypes = {
  notes: 'جزوه آموزشی', summary: 'خلاصه فصل', formula: 'فرمول‌نامه شیمی', practice: 'نمونه سوال',
  exam: 'آزمون جامع', solutions: 'پاسخ‌نامه تشریحی', tips: 'نکات کنکوری',
  study: 'برنامه مطالعاتی', final: 'آمادگی امتحانات نهایی',
};
export const statuses = { new: 'جدید', progress: 'در حال بررسی', contacted: 'تماس گرفته شد', completed: 'تکمیل‌شده', archived: 'بایگانی' };
export const methods = { call: 'تماس تلفنی', sms: 'پیامک' };
export const icons = { flask: 'بالن آزمایشگاه', book: 'کتاب', target: 'هدف', users: 'کلاس گروهی' };
export const sectionKeys = ['about','services','questions','recent','announcements','faq','contact'];
export const slugSchema = z.string().min(1).max(100).regex(/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u);
export const uuidSchema = z.string().uuid();
const clean = (max: number) => z.string().trim().max(max);
const link = clean(500).refine(value => !value || /^\/(?![/\\])[^\\\s]*$/.test(value) || httpsLink(value));
function httpsLink(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}
export type Field = { name: string; label: string; type?: 'textarea' | 'url' | 'email'; choices?: Record<string, string>; validator?: z.ZodType<string> };
const seo: Field[] = [
  { name: 'seoTitle', label: 'عنوان سئو', validator: clean(70) },
  { name: 'seoDescription', label: 'توضیحات سئو', type: 'textarea', validator: clean(180) },
];
const classification: Field[] = [
  { name: 'grade', label: 'پایه', choices: grades }, { name: 'textbook', label: 'کتاب درسی' },
  { name: 'chapter', label: 'فصل' }, { name: 'topic', label: 'مبحث' },
];
export const fieldsByKind: Record<Kind, Field[]> = {
  site: [
    { name: 'english', label: 'نام لاتین برند' }, { name: 'heroTitle', label: 'تیتر اصلی' }, { name: 'eyebrow', label: 'عنوان کوتاه بالای تیتر' },
    { name: 'primaryLabel', label: 'متن دکمه اصلی' }, { name: 'primaryUrl', label: 'پیوند دکمه اصلی', validator: link },
    { name: 'secondaryLabel', label: 'متن دکمه دوم' }, { name: 'secondaryUrl', label: 'پیوند دکمه دوم', validator: link },
    { name: 'phone', label: 'شماره تماس', validator: clean(25).refine(v => !v || /^\+?[\d\s-]{5,24}$/.test(v)) },
    { name: 'email', label: 'ایمیل', type: 'email', validator: z.union([z.literal(''), z.email().max(254)]) },
    ...Object.entries({ telegram:'تلگرام', whatsapp:'واتس‌اپ', instagram:'اینستاگرام', social:'شبکه اجتماعی دیگر' }).map(([name,label]) => ({ name, label, type: 'url' as const, validator: clean(500).refine(v => !v || httpsLink(v)) })),
    { name: 'hours', label: 'ساعت پاسخ‌گویی' }, { name: 'location', label: 'محل آموزش' },
    { name: 'copyright', label: 'متن حق نشر' }, ...seo,
  ],
  profile: [
    { name: 'qualification', label: 'مدرک تحصیلی' },
    { name: 'academic', label: 'سوابق تحصیلی', type:'textarea' },
    { name: 'teaching', label: 'سوابق تدریس', type:'textarea' },
    { name: 'philosophy', label: 'رویکرد تدریس', type:'textarea' },
    { name: 'credentials', label: 'صلاحیت‌های حرفه‌ای', type:'textarea' },
    { name: 'specialties', label: 'زمینه‌های تخصصی', type:'textarea' },
    { name: 'achievements', label: 'دستاوردهای آموزشی', type:'textarea' }, ...seo,
  ],
  section: [],
  service: [{ name: 'icon', label: 'نماد', choices: icons }, { name: 'price', label: 'قیمت تأییدشده (اختیاری)' }],
  question: [
    ...classification, { name: 'difficulty', label: 'سطح دشواری', choices: levels },
    { name: 'format', label: 'نوع سوال', choices: formats }, { name: 'exam', label: 'نوع آزمون' },
    { name: 'tags', label: 'برچسب‌ها' }, { name: 'options', label: 'گزینه‌ها (هر گزینه در یک سطر)', type: 'textarea' },
    { name: 'correct', label: 'پاسخ درست' }, { name: 'explanation', label: 'پاسخ تشریحی', type:'textarea' }, ...seo,
  ],
  resource: [...classification, { name: 'category', label: 'نوع منبع', choices: resourceTypes }, { name:'tags', label:'برچسب‌ها' }, ...seo],
  article: [{ name:'category', label:'دسته' }, { name:'tags', label:'برچسب‌ها' }, ...seo],
  announcement: [], faq: [], category: [],
};

export function choice<T extends Record<string, string>>(values: T, key: string) {
  return Object.hasOwn(values, key) ? values[key] : '';
}
export function normalizeDigits(value: string) {
  return value.replace(/[۰-۹٠-٩]/g, digit => String('۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩'.indexOf(digit) % 10));
}
export function normalizePhone(value: string) {
  return normalizeDigits(value).replace(/[\s()-]/g, '').replace(/^(?:\+98|0098)/, '0');
}
export const consultationSchema = z.object({
  requestKey: uuidSchema,
  fullName: clean(100).refine(v => v.length >= 3 && /\p{L}/u.test(v) && !/[\p{Cc}]/u.test(v)),
  phone: clean(32).transform(normalizePhone).pipe(z.string().regex(/^09\d{9}$/)),
  grade: clean(10).refine(v => !!choice(grades,v)),
  category: slugSchema,
  goal: clean(300).refine(v => v.length >= 3),
  method: clean(10).refine(v => !!choice(methods,v)),
  details: clean(1200),
  consent: z.literal('on'),
});
const itemSchema = z.object({
  title: clean(160).refine(v => v.length > 0),
  slug: slugSchema,
  summary: clean(500),
  body: clean(20000),
  state: z.enum(['draft','published']),
  access: z.enum(['public','members']),
  sortOrder: z.coerce.number().int().min(-10000).max(10000),
  featured: z.boolean(),
  showAnswers: z.boolean(),
  imageId: uuidSchema.nullable(),
  fileId: uuidSchema.nullable(),
  answerId: uuidSchema.nullable(),
});
export function formText(form: FormData, key: string) {
  const value = form.get(key);
  return typeof value === 'string' ? value : '';
}
const libraryKinds: Kind[] = ['question','resource','article'];
export function parseContent(kind: Kind, form: FormData) {
  const txt = (key: string) => formText(form,key);
  const item = itemSchema.safeParse({
    title: txt('title'), slug: txt('slug').trim().normalize('NFC'), summary: txt('summary'), body: txt('body'),
    state: kind === 'site' || kind === 'profile' ? 'published' : txt('state'),
    access: libraryKinds.includes(kind) ? txt('access') : 'public', sortOrder: normalizeDigits(txt('sortOrder')),
    featured: libraryKinds.includes(kind) && txt('featured') === 'on',
    showAnswers: kind === 'question' && txt('showAnswers') === 'on',
    imageId: txt('imageId') || null, fileId: txt('fileId') || null, answerId: kind === 'question' ? txt('answerId') || null : null,
  });
  const errors: string[] = [];
  if (!item.success) errors.push('عنوان، شناسه، وضعیت انتشار یا اطلاعات رسانه را بررسی کنید.');
  const fields: Record<string,string> = {};
  for (const field of fieldsByKind[kind]) {
    const value = field.name === 'phone' ? normalizeDigits(txt(field.name)) : txt(field.name);
    const result = (field.validator ?? clean(field.type === 'textarea' ? 10000 : 250)).safeParse(value);
    if (!result.success || (field.choices && result.data && !choice(field.choices,result.data))) {
      errors.push(field.label + ' معتبر نیست.');
      continue;
    }
    fields[field.name] = result.data;
  }
  if (!item.success) return { error: errors.join(' ') } as const;
  const data = item.data;
  if (data.state === 'published') {
    if (kind === 'question' && (!data.body && !data.fileId && !data.imageId)) errors.push('صورت سوال یا فایل سوال را وارد کنید.');
    if (kind === 'question' && fields.format === 'choice' && data.body && fields.options?.split('\n').filter(line => line.trim()).length !== 4)
      errors.push('برای سوال چهارگزینه‌ای چهار گزینه وارد کنید.');
    if (kind === 'article' && !data.body) errors.push('متن مقاله را وارد کنید.');
    if (kind === 'resource' && !data.body && !data.fileId && !data.imageId) errors.push('متن یا فایل منبع را وارد کنید.');
    if (kind === 'faq' && !data.body) errors.push('پاسخ را وارد کنید.');
  }
  return errors.length ? { error: errors.join(' ') } as const : { data: { ...data, fields } } as const;
}
