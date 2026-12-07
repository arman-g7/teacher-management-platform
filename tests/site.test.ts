import test from 'node:test';
import assert from 'node:assert/strict';
import { consultationSchema, normalizePhone, parseContent } from '../lib/site/model';
import { mediaType } from '../lib/site/media';
import { csvCell } from '../lib/site/consultations';
const sample = { requestKey:'30ef66de-8a21-4f4b-9bb4-3921ed15ef8d',fullName:'کاربر آزمایشی',
  phone:'+۹۸ ۹۱۲ ۰۰۰ ۰۰۰۰',grade:'12',category:'general',goal:'آمادگی امتحان',method:'sms',details:'',consent:'on' };
test('consultations normalize contact numbers and require consent and supported choices',()=>{
  assert.equal(normalizePhone(sample.phone),'09120000000');
  assert.equal(consultationSchema.parse(sample).phone,'09120000000');
  assert.equal(consultationSchema.safeParse({...sample,consent:''}).success,false);
  assert.equal(consultationSchema.safeParse({...sample,grade:'unknown'}).success,false);
  assert.equal(consultationSchema.safeParse({...sample,phone:'123'}).success,false);
});
test('public publishing rules validate content and assigned media and discard other fields',()=>{
  const data = new FormData();
  for (const [k,v] of Object.entries({title:'سوال شیمی',slug:'سوال-شیمی',body:'صورت سوال',format:'choice',
    state:'published',access:'public',options:'یک\nدو\nسه',owner:'untrusted'})) data.set(k,v);
  assert.ok(parseContent('question',data).error);
  data.set('options','یک\nدو\nسه\nچهار');
  const parsed = parseContent('question',data);
  assert.ok(parsed.data);
  assert.equal(Object.hasOwn(parsed.data.fields,'owner'),false);
  data.set('imageId','invalid');
  assert.ok(parseContent('question',data).error);
});
test('site link fields accept internal links and HTTPS and reject unsafe protocols',()=>{
  const data = new FormData();
  data.set('title','مجید شیمی');
  data.set('slug','main');
  data.set('primaryUrl','/consultation');
  data.set('telegram','https://t.me/majid');
  assert.ok(parseContent('site',data).data);
  for (const url of ['//example.com','/\\example.com','javascript:alert(1)','https://user:pass@example.com/']) {
    data.set('primaryUrl',url);
    assert.ok(parseContent('site',data).error,url);
  }
});
test('media signatures and CSV text are verified',()=>{
  assert.equal(mediaType(Buffer.from('%PDF-1.4\n%%EOF\n')),'');
  assert.equal(mediaType(Buffer.from('%PDF-1.4\nsample\n%%EOF\n')),'application/pdf');
  assert.equal(mediaType(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>')),'');
  assert.equal(csvCell('A"B'),'"A""B"');
  assert.equal(csvCell('  =1'),'"\'  =1"');
});
