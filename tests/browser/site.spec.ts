import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { Client } from 'pg';
import { hashPassword } from '../../lib/password';

const origin=process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:3300';
const marker=Date.now().toString(36);
const slug='qa-chemistry-'+marker;
const privateAnswer='پاسخ محفوظ '+marker;
const pdf=Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n');
async function login(page:Page,login=process.env.E2E_ADMIN_LOGIN ?? 'qa.teacher',secret=process.env.E2E_ADMIN_PASSWORD ?? 'Local-QA-teacher-1234') {
  await page.goto('/login');
  await page.getByLabel('نام کاربری',{exact:true}).fill(login);
  await page.getByLabel('رمز عبور',{exact:true}).fill(secret);
  await page.getByRole('button',{name:'ورود به سامانه'}).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}
async function fixture(sql:string,parameters:unknown[]) {
  const db=new Client({connectionString:process.env.TEST_DATABASE_URL});
  await db.connect();
  try { return await db.query(sql,parameters); }
  finally { await db.end(); }
}
test.beforeEach(()=>test.skip(!process.env.TEST_DATABASE_URL,'Use a disposable PostgreSQL database.'));
test('Persian responsive homepage, public routes, accessibility and indexing',async ({page,request})=>{
  for (const width of [1440,820,390,320]) {
    await page.setViewportSize({width,height:900});
    const response=await page.goto('/');
    expect(response?.status()).toBe(200);
    await expect(page.locator('html')).toHaveAttribute('lang','fa');
    await expect(page.locator('html')).toHaveAttribute('dir','rtl');
    await expect(page.getByRole('heading',{level:1})).toContainText('شیمی را عمیق یاد بگیرید');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await page.getByLabel('منوی اصلی').filter({visible:true}).click();
  await expect(page.getByRole('navigation',{name:'منوی موبایل'})).toBeVisible();
  const canonical = await page.locator('link[rel=canonical]').getAttribute('href');
  expect(new URL(canonical ?? '').href).toBe('https://www.majidshimi.ir/');
  const accessibility=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
  expect(accessibility.violations).toEqual([]);
  for (const path of ['/about','/classes','/question-bank','/resources','/blog','/consultation','/contact','/privacy'])
    expect((await request.get(path)).status(),path).toBe(200);
  expect((await request.get('/page-does-not-exist')).status()).toBe(404);
  expect((await request.get('/question-bank/missing')).status()).toBe(404);
  const map=await (await request.get('/sitemap.xml')).text();
  expect(map).toContain('https://www.majidshimi.ir/question-bank');
  expect(map).not.toContain('/website');
  const robots=await (await request.get('/robots.txt')).text();
  expect(robots).toContain('Disallow: /website');
  expect((await request.get('/dashboard',{maxRedirects:0})).headers().location).toBe('/login');
  expect((await request.get('/api/site-consultations/export')).status()).toBe(404);
});
test('teacher publishes and hides a question, its answer sheet and indexed URL',async ({page,browser})=>{
  const guest=await browser.newContext();
  try {
    await login(page);
    const upload=await page.request.post('/api/site-media',{headers:{origin},multipart:{file:{name:'qa.pdf',mimeType:'application/pdf',buffer:pdf}}});
    expect(upload.status()).toBe(201);
    const {id:media}=await upload.json();
    expect((await guest.request.get('/api/site-media/'+media)).status()).toBe(404);
    const blocked=await page.request.post('/api/site-media',{headers:{origin},multipart:{file:{name:'qa.svg',mimeType:'image/svg+xml',buffer:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>')}}});
    expect(blocked.status()).toBe(400);
    await page.goto('/website/question/new');
    await page.getByLabel('عنوان',{exact:true}).fill('سوال شیمی '+marker);
    await page.getByLabel('شناسهٔ نشانی (با خط تیره)').fill(slug);
    await page.getByLabel('متن کامل',{exact:true}).fill('فرمول $\\ce{CO2}$ از چه اتم‌هایی تشکیل شده است؟');
    await page.getByRole('combobox',{name:'پایه',exact:true}).selectOption('10');
    await page.getByLabel('فصل',{exact:true}).fill('آزمایش '+marker);
    await page.getByLabel('مبحث',{exact:true}).fill('مولکول');
    await page.getByLabel('سطح دشواری').selectOption('medium');
    await page.getByLabel('پاسخ درست',{exact:true}).fill(privateAnswer);
    await page.locator('input[name=answerId]').fill(media);
    await page.getByRole('button',{name:'ذخیره',exact:true}).click();
    await expect(page).toHaveURL(/\/website\/question\/[a-f0-9-]+$/);
    expect((await guest.request.get('/question-bank/'+slug)).status()).toBe(404);
    await page.getByRole('link',{name:'پیش‌نمایش نسخهٔ ذخیره‌شده'}).click();
    await expect(page.getByText('پیش‌نمایش · سوال شیمی '+marker)).toBeVisible();
    await page.getByRole('link',{name:'بازگشت به ویرایش'}).click();
    await page.getByRole('combobox',{name:'وضعیت',exact:true}).selectOption('published');
    await page.getByRole('button',{name:'ذخیره',exact:true}).click();
    await expect(page.getByRole('status')).toContainText('تغییرات ذخیره شد');
    const anonymous=await guest.newPage();
    await anonymous.goto('/question-bank?q='+marker+'&grade=10&difficulty=medium');
    await expect(anonymous.getByRole('link',{name:'سوال شیمی '+marker,exact:true})).toBeVisible();
    await anonymous.getByRole('link',{name:'سوال شیمی '+marker,exact:true}).click();
    await expect(anonymous.locator('.katex')).toBeVisible();
    await expect(anonymous.getByText(privateAnswer)).toHaveCount(0);
    expect((await guest.request.get('/api/site-media/'+media)).status()).toBe(404);
    expect(await (await guest.request.get('/sitemap.xml')).text()).toContain('/question-bank/'+slug);
    await page.reload();
    await page.getByLabel('نمایش پاسخ در صفحه سوال').check();
    await page.getByRole('button',{name:'ذخیره',exact:true}).click();
    await expect(page.getByRole('status')).toContainText('تغییرات ذخیره شد');
    await anonymous.reload();
    await anonymous.getByText('پاسخ و راه‌حل',{exact:true}).click();
    await expect(anonymous.getByText(privateAnswer)).toBeVisible();
    const publicFile=await guest.request.get('/api/site-media/'+media);
    expect(publicFile.status()).toBe(200);
    expect(publicFile.headers()['content-disposition']).toContain('attachment');
    await page.reload();
    await page.getByRole('combobox',{name:'وضعیت',exact:true}).selectOption('draft');
    await page.getByRole('button',{name:'ذخیره',exact:true}).click();
    await expect(page.getByRole('status')).toContainText('تغییرات ذخیره شد');
    expect((await guest.request.get('/question-bank/'+slug)).status()).toBe(404);
    expect((await guest.request.get('/api/site-media/'+media)).status()).toBe(404);
  } finally { await guest.close(); }
});
test('consultation consent, duplicate handling, protected queue, status and CSV',async ({page,browser})=>{
  const fullName='کاربر آزمایشی '+marker;
  const phone = ('091'+String(Date.now()).slice(-8)).replace(/[0-9]/g,digit=>'۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);
  async function submit() {
    await page.goto('/consultation');
    await page.getByLabel('نام و نام خانوادگی').fill(fullName);
    await page.getByLabel('شماره همراه').fill(phone);
    await page.getByLabel('پایه تحصیلی').selectOption('12');
    await page.getByLabel('نوع مشاوره').selectOption('general');
    await page.getByLabel('هدف تحصیلی').fill('برنامه مطالعاتی '+marker);
    await page.getByLabel('روش ارتباطی ترجیحی').selectOption('sms');
    await page.getByRole('checkbox').check();
    await page.getByRole('button',{name:'ثبت درخواست مشاوره'}).click();
    await expect(page.getByRole('heading',{name:'درخواست ثبت شد'})).toBeVisible();
  }
  await submit();
  await submit();
  expect((await fixture('SELECT id FROM site_consultations WHERE full_name=$1',[fullName])).rowCount).toBe(1);
  const student=await browser.newPage();
  const studentLogin='site.student.'+marker;
  const studentSecret='QA-Student-Site-2026';
  await fixture("INSERT INTO users(role,login,password,name) VALUES ('student',$1,$2,$3)",[
    studentLogin,await hashPassword(studentSecret),'دانش‌آموز آزمایشی',
  ]);
  await login(student,studentLogin,studentSecret);
  await student.goto('/website');
  await expect(student).toHaveURL(/\/dashboard$/);
  expect((await student.request.get('/api/site-consultations/export')).status()).toBe(404);
  await student.close();
  await login(page);
  await page.goto('/website/consultations?q='+marker);
  await page.getByRole('link',{name:fullName}).click();
  const state = page.getByRole('combobox',{name:'وضعیت',exact:true});
  await state.selectOption('contacted');
  await expect(state).toHaveValue('contacted');
  await page.getByLabel('یادداشت خصوصی مدیر').fill('یادداشت مصنوعی');
  await page.getByRole('button',{name:'ذخیره',exact:true}).click();
  await expect(page.getByRole('status')).toContainText('وضعیت درخواست ذخیره شد');
  const csv=await page.request.get('/api/site-consultations/export?status=contacted&q='+marker);
  expect(csv.ok()).toBe(true);
  expect(await csv.text()).toContain(fullName);
  expect(await csv.text()).not.toContain('یادداشت مصنوعی');
});

test('article tables, restricted resources, and uploaded image conversion',async ({page,browser})=>{
  const guest=await browser.newContext();
  try {
    await login(page);
    const sharp=(await import('sharp')).default;
    const buffer=await sharp({create:{width:48,height:32,channels:3,background:'#366e65'}}).png().toBuffer();
    const image=await page.request.post('/api/site-media',{headers:{origin},multipart:{file:{name:'chemistry.png',mimeType:'image/png',buffer}}});
    const document=await page.request.post('/api/site-media',{headers:{origin},multipart:{file:{name:'chemistry.pdf',mimeType:'application/pdf',buffer:pdf}}});
    expect(image.status()).toBe(201);
    expect(document.status()).toBe(201);
    const {id:imageId}=await image.json();
    const {id:fileId}=await document.json();
    await page.goto('/website/resource/new');
    await page.getByLabel('عنوان',{exact:true}).fill('جزوه آزمایشی '+marker);
    await page.getByLabel('شناسهٔ نشانی (با خط تیره)').fill('qa-resource-'+marker);
    await page.getByRole('combobox',{name:'وضعیت',exact:true}).selectOption('published');
    await page.getByRole('combobox',{name:'دسترسی',exact:true}).selectOption('members');
    await page.locator('input[name=imageId]').fill(imageId);
    await page.locator('input[name=fileId]').fill(fileId);
    await page.getByRole('button',{name:'ذخیره',exact:true}).click();
    await expect(page).toHaveURL(/\/website\/resource\/[a-f0-9-]+$/);
    expect((await guest.request.get('/resources/qa-resource-'+marker)).status()).toBe(404);
    expect((await guest.request.get('/api/site-media/'+fileId)).status()).toBe(404);
    const restricted=await page.request.get('/resources/qa-resource-'+marker);
    expect(restricted.status()).toBe(200);
    expect(await restricted.text()).toContain('noindex');
    expect((await page.request.get('/api/site-media/'+imageId)).headers()['content-type']).toBe('image/webp');
    expect(await (await guest.request.get('/sitemap.xml')).text()).not.toContain('qa-resource-'+marker);

    await page.goto('/website/article/new');
    await page.getByLabel('عنوان',{exact:true}).fill('روش مطالعه آزمایشی '+marker);
    await page.getByLabel('شناسهٔ نشانی (با خط تیره)').fill('qa-article-'+marker);
    await page.getByLabel('متن کامل',{exact:true}).fill('## فصل اول\n\n| ماده | مقدار |\n| --- | --- |\n| آب | ۱ مول |\n\n## فصل دوم\n\nاین متن برای آزمون محلی است.');
    await page.getByLabel('عنوان سئو',{exact:true}).fill('عنوان سئوی آزمایشی '+marker);
    await page.getByRole('combobox',{name:'وضعیت',exact:true}).selectOption('published');
    await page.getByRole('button',{name:'ذخیره',exact:true}).click();
    await expect(page).toHaveURL(/\/website\/article\/[a-f0-9-]+$/);
    const reader=await guest.newPage();
    await reader.goto('/blog/qa-article-'+marker);
    await expect(reader).toHaveTitle(new RegExp('عنوان سئوی آزمایشی '+marker));
    await expect(reader.getByRole('navigation',{name:'فهرست مقاله'})).toBeVisible();
    await expect(reader.getByRole('table').getByRole('cell',{name:'۱ مول'})).toBeVisible();
    expect(await (await guest.request.get('/sitemap.xml')).text()).toContain('/blog/qa-article-'+marker);
  } finally { await guest.close(); }
});
