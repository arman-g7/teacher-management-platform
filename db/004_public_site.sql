CREATE TABLE site_media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  mime text NOT NULL CHECK (mime IN ('image/png','image/jpeg','image/webp','application/pdf')),
  content bytea NOT NULL CHECK (octet_length(content) BETWEEN 1 AND 3000000),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE site_content (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('site','profile','section','service','question','resource','article','announcement','faq','category')),
  slug text NOT NULL CHECK (char_length(slug) BETWEEN 1 AND 100),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160),
  summary text NOT NULL DEFAULT '',
  body text NOT NULL DEFAULT '',
  fields jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(fields) = 'object'),
  state text NOT NULL DEFAULT 'draft' CHECK (state IN ('draft','published')),
  access text NOT NULL DEFAULT 'public' CHECK (access IN ('public','members')),
  sort_order integer NOT NULL DEFAULT 0,
  featured boolean NOT NULL DEFAULT false,
  show_answers boolean NOT NULL DEFAULT false,
  image_id uuid REFERENCES site_media,
  file_id uuid REFERENCES site_media,
  answer_id uuid REFERENCES site_media,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz,
  UNIQUE (kind, slug)
);
CREATE INDEX site_public_listing ON site_content (kind, featured DESC, sort_order, published_at DESC, id)
  WHERE state = 'published';
CREATE INDEX site_question_filters ON site_content ((fields->>'grade'), (fields->>'chapter'), (fields->>'difficulty'))
  WHERE state = 'published' AND access = 'public' AND kind = 'question';
CREATE INDEX site_image_references ON site_content (image_id) WHERE image_id IS NOT NULL;
CREATE INDEX site_file_references ON site_content (file_id) WHERE file_id IS NOT NULL;
CREATE INDEX site_answer_references ON site_content (answer_id) WHERE answer_id IS NOT NULL;

CREATE TABLE site_consultations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_key uuid NOT NULL UNIQUE,
  fingerprint text NOT NULL,
  full_name text NOT NULL,
  phone text NOT NULL,
  grade text NOT NULL CHECK (grade IN ('10','11','12','graduate','other')),
  category text NOT NULL,
  goal text NOT NULL,
  method text NOT NULL CHECK (method IN ('call','sms')),
  details text NOT NULL DEFAULT '',
  consent_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','progress','contacted','completed','archived')),
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX site_consultation_queue ON site_consultations (status, created_at DESC);
CREATE INDEX site_consultation_duplicates ON site_consultations (fingerprint, created_at DESC);

INSERT INTO site_content (kind,slug,title,summary,body,fields,state,published_at)
VALUES
('site','main','مجید شیمی','آموزش مفهومی شیمی دبیرستان و کنکور با استاد مجید رضایی',
 'اطلاعات فرم مشاوره برای بررسی و پیگیری همان درخواست استفاده می‌شود و در اختیار عموم قرار نمی‌گیرد. اطلاعات حساس، اطلاعات مدرسه یا مدارک هویتی خود را در فرم وارد نکنید.',
 '{"english":"MAJID SHIMI","primaryLabel":"درخواست مشاوره","primaryUrl":"/consultation","secondaryLabel":"مشاهده بانک سوالات","secondaryUrl":"/question-bank","eyebrow":"آموزش شیمی دبیرستان و کنکور","heroTitle":"شیمی را عمیق یاد بگیرید، نه فقط برای آزمون.","copyright":"مجید شیمی"}',
 'published',now()),
('profile','teacher','استاد مجید رضایی','مدرس شیمی دبیرستان و کنکور، دبیر دبیرستان‌های تیزهوشان',
 'آموزش مفهومی و تخصصی شیمی دبیرستان و کنکور با استاد مجید رضایی، کارشناسی ارشد شیمی فیزیک و دبیر دبیرستان‌های تیزهوشان، با تمرکز بر یادگیری عمیق، تحلیل مسائل و آمادگی برای آزمون‌های نهایی و کنکور سراسری.',
 '{"qualification":"کارشناسی ارشد شیمی فیزیک","philosophy":"درک مفاهیم و تحلیل مسئله در کنار آمادگی برای امتحانات نهایی و کنکور.","specialties":"شیمی دبیرستان، شیمی کنکور و آموزش شیمی دانش‌آموزان تیزهوشان"}',
 'published',now()),
('category','general','مشاورهٔ آموزشی شیمی','','','{}','published',now());

INSERT INTO site_content (kind,slug,title,summary,sort_order,state,published_at) VALUES
('section','about','درباره استاد','آشنایی با استاد مجید رضایی و رویکرد آموزشی ایشان',10,'published',now()),
('section','services','کلاس‌ها و خدمات آموزشی','',20,'published',now()),
('section','questions','بانک سوالات شیمی','سوالات، نمونه آزمون‌ها و پاسخ‌های تشریحی',30,'published',now()),
('section','recent','تازه‌های آموزشی','جزوه‌ها، منابع و نوشته‌های آموزشی',40,'published',now()),
('section','announcements','اطلاعیه‌ها','',50,'published',now()),
('section','faq','سوالات متداول','',60,'published',now()),
('section','contact','ارتباط با استاد','',70,'published',now());

INSERT INTO site_content (kind,slug,title,sort_order) VALUES
('service','grade-10','تدریس شیمی پایه دهم',10),
('service','grade-11','تدریس شیمی پایه یازدهم',20),
('service','grade-12','تدریس شیمی پایه دوازدهم',30),
('service','final-exams','آمادگی امتحانات نهایی',40),
('service','entrance-exams','آمادگی کنکور سراسری',50),
('service','private-lessons','کلاس‌های خصوصی شیمی',60),
('service','group-lessons','کلاس‌های گروهی',70),
('service','gifted','آموزش ویژه دانش‌آموزان تیزهوشان',80),
('service','planning','مشاوره و برنامه‌ریزی مطالعاتی',90),
('service','problem-solving','رفع اشکال تخصصی شیمی',100);
