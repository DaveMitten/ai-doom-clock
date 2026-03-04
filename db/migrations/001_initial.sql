-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- PREDICTIONS TABLE
create table predictions (
  id uuid primary key default uuid_generate_v4(),
  claimant text not null,
  claimant_title text,
  claimant_company text,
  claimant_image_url text,
  quote text not null,
  summary text not null,
  prediction_type text not null,
  deadline_date date,
  deadline_raw text,
  deadline_confidence text default 'estimated',
  source_url text not null,
  source_name text,
  published_at date,
  status text default 'pending',
  status_note text,
  virality_score integer default 0,
  times_shared integer default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  posted_twitter boolean default false,
  posted_linkedin boolean default false,
  posted_at timestamptz,
  content_hash text unique
);

-- SOCIAL POSTS TABLE
create table social_posts (
  id uuid primary key default uuid_generate_v4(),
  prediction_id uuid references predictions(id) on delete cascade,
  platform text not null,
  post_type text not null,
  content text not null,
  status text default 'draft',
  posted_at timestamptz,
  platform_post_id text,
  created_at timestamptz default now()
);

-- SCRAPE RUNS TABLE
create table scrape_runs (
  id uuid primary key default uuid_generate_v4(),
  ran_at timestamptz default now(),
  articles_found integer default 0,
  predictions_added integer default 0,
  status text default 'success',
  error_message text
);

-- INDEXES
create index idx_predictions_deadline on predictions(deadline_date);
create index idx_predictions_status on predictions(status);
create index idx_predictions_type on predictions(prediction_type);

-- ROW LEVEL SECURITY
alter table predictions enable row level security;
alter table social_posts enable row level security;
alter table scrape_runs enable row level security;

create policy "Public can read predictions" on predictions for select using (true);
create policy "Service role can manage predictions" on predictions for all using (auth.role() = 'service_role');
create policy "Service role can manage social posts" on social_posts for all using (auth.role() = 'service_role');
create policy "Service role can manage scrape runs" on scrape_runs for all using (auth.role() = 'service_role');

-- SEED DATA
insert into predictions (claimant, claimant_title, claimant_company, quote, summary, prediction_type, deadline_date, deadline_raw, deadline_confidence, source_url, source_name, published_at, virality_score, content_hash) values
('Mustafa Suleyman', 'CEO of Microsoft AI', 'Microsoft', 'Either being a lawyer or an accountant or a project manager or a marketing person—most of those tasks will be fully automated by an AI within the next 12 to 18 months.', 'All white-collar jobs automated within 18 months', 'automation', '2027-08-12', '12 to 18 months', 'estimated', 'https://fortune.com/2026/02/13/when-will-ai-kill-white-collar-office-jobs-18-months-microsoft-mustafa-suleyman/', 'Financial Times / Fortune', '2026-02-12', 9, md5('Mustafa Suleyman' || 'All white-collar jobs automated within 18 months')),
('Dario Amodei', 'CEO', 'Anthropic', 'I simultaneously think that AI will disrupt 50% of entry-level white-collar jobs over 1–5 years, while also thinking we may have AI that is more capable than everyone in only 1–2 years.', '50% of entry-level jobs gone; AI smarter than everyone in 2 years', 'job_loss', '2027-05-28', '1–2 years for AI supremacy; 1–5 years for job loss', 'estimated', 'https://www.axios.com/2025/05/28/ai-jobs-white-collar-unemployment-anthropic', 'Axios', '2025-05-28', 8, md5('Dario Amodei' || '50% of entry-level jobs gone; AI smarter than everyone in 2 years')),
('Sam Altman', 'CEO', 'OpenAI', 'We believe that, in 2025, we may see the first AI agents join the workforce and materially change the output of companies.', 'AI agents joining the workforce and changing company output in 2025', 'automation', '2025-12-31', 'in 2025', 'exact', 'https://www.axios.com/2025/01/10/ai-agents-sam-altman-workers', 'Axios', '2025-01-10', 7, md5('Sam Altman' || 'AI agents joining the workforce and changing company output in 2025')),
('Sam Altman', 'CEO', 'OpenAI', 'Some areas, I think just like totally, totally gone. Customer support—when you call customer support, you''re on an AI, and that''s fine.', 'Customer support jobs totally, totally gone to AI', 'job_loss', '2026-07-22', 'imminent / already happening', 'vague', 'https://www.finalroundai.com/blog/openai-ceo-sam-altman-ai-jobs-disappear-2025', 'Federal Reserve Meeting', '2025-07-22', 6, md5('Sam Altman' || 'Customer support jobs totally, totally gone to AI')),
('Elon Musk', 'CEO', 'xAI / Tesla', 'I think we are quite close to digital superintelligence. It may happen this year. If it doesn''t happen this year, next year for sure.', 'Digital superintelligence arriving in 2025 or 2026 for sure', 'agi', '2026-12-31', 'this year or next year for sure', 'estimated', 'https://futurism.com/elon-musk-ai-prediction', 'Multiple sources', '2025-01-01', 9, md5('Elon Musk' || 'Digital superintelligence arriving in 2025 or 2026 for sure')),
('Mark Zuckerberg', 'CEO', 'Meta', 'I would guess that sometime in the next 12 to 18 months, we''ll reach the point where most of the code that''s going toward these efforts is written by AI. And I don''t mean autocomplete.', 'Most of Meta''s code written by AI within 18 months', 'automation', '2026-08-01', '12 to 18 months', 'estimated', 'https://www.lesswrong.com/posts/69qnNx8S7wkSKXJFY/2025-in-ai-predictions', 'Various', '2025-02-01', 7, md5('Mark Zuckerberg' || 'Most of Meta''s code written by AI within 18 months')),
('Jim Farley', 'CEO', 'Ford', 'AI will cut in half the number of white-collar jobs in the U.S.', 'AI will halve all white-collar jobs in the US', 'job_loss', '2028-01-01', 'unspecified near-term', 'vague', 'https://fortune.com/2026/02/13/when-will-ai-kill-white-collar-office-jobs-18-months-microsoft-mustafa-suleyman/', 'Fortune', '2025-05-01', 6, md5('Jim Farley' || 'AI will halve all white-collar jobs in the US')),
('Elon Musk', 'CEO', 'xAI / Tesla', 'If you define AGI as smarter than the smartest human, I think it''s probably next year, within two years.', 'AGI smarter than any human by 2026', 'agi', '2026-12-31', 'next year, within two years', 'estimated', 'https://futurism.com/elon-musk-ai-prediction', 'Reuters / Business Insider', '2024-04-09', 8, md5('Elon Musk' || 'AGI smarter than any human by 2026'));
