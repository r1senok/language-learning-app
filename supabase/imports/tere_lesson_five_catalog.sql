-- Optional staging-first import for lesson 5 entries without catalog UUIDs in the repository snapshot.
-- Reuses a unique published ET–RU entry or inserts a new one. No existing translation or progress is modified.
begin;

create temporary table lesson_five_missing (
  lemma text primary key, gloss text not null, part_of_speech text not null, page_label text not null
) on commit drop;

insert into lesson_five_missing values
  ('null', 'ноль', 'numeral', '41'), ('üks', 'один', 'numeral', '41'),
  ('kaks', 'два', 'numeral', '41'), ('kolm', 'три', 'numeral', '41'),
  ('neli', 'четыре', 'numeral', '41'), ('viis', 'пять', 'numeral', '41'),
  ('kuus', 'шесть', 'numeral', '41'), ('seitse', 'семь', 'numeral', '41'),
  ('kaheksa', 'восемь', 'numeral', '41'), ('üheksa', 'девять', 'numeral', '41'),
  ('kümme', 'десять', 'numeral', '41');

lock table public.vocabulary_entries, public.vocabulary_translations, public.sources in share row exclusive mode;

do $$
begin
  if exists (
    select 1
    from lesson_five_missing target
    join public.vocabulary_entries entry on entry.language_code = 'et'
      and lower(normalize(btrim(entry.lemma))) = lower(normalize(target.lemma))
    group by target.lemma
    having count(*) > 1 or not bool_and(entry.is_published and normalize(btrim(entry.lemma)) = normalize(target.lemma)
      and exists (select 1 from public.vocabulary_translations t where t.vocabulary_id = entry.id and t.language_code = 'ru'))
  ) then
    raise exception 'Lesson 5 has an ambiguous, unpublished, or untranslated catalog match. Reconcile before importing.';
  end if;
end $$;

with added as (
  insert into public.vocabulary_entries (language_code, lemma, part_of_speech, is_published)
  select 'et', target.lemma, target.part_of_speech, true
  from lesson_five_missing target
  where not exists (
    select 1 from public.vocabulary_entries entry where entry.language_code = 'et'
      and lower(normalize(btrim(entry.lemma))) = lower(normalize(target.lemma))
  )
  returning id, lemma
)
insert into public.vocabulary_translations (vocabulary_id, language_code, glosses)
select added.id, 'ru', array[target.gloss]
from added join lesson_five_missing target using (lemma);

insert into public.sources (citation, page_label, is_published)
select distinct 'TERE! A1 — урок 5 «Mis kell on?»', target.page_label, true
from lesson_five_missing target
where not exists (
  select 1 from public.sources source
  where source.citation = 'TERE! A1 — урок 5 «Mis kell on?»' and source.page_label = target.page_label
);

insert into public.vocabulary_sources (vocabulary_id, source_id)
select entry.id, source.id
from lesson_five_missing target
join public.vocabulary_entries entry on entry.language_code = 'et' and normalize(btrim(entry.lemma)) = normalize(target.lemma)
join public.sources source on source.citation = 'TERE! A1 — урок 5 «Mis kell on?»' and source.page_label = target.page_label
on conflict do nothing;

commit;
