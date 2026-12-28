-- Role użytkowników (admin / teacher), właściciel wpisów strony klasy i stały adres strony klasy.

alter table users add column if not exists role text not null default 'teacher';
-- dotychczasowi użytkownicy to Łukasz (lista ALLOWED_EMAILS) – zostają adminami
update users set role = 'admin';

alter table site_sections add column if not exists owner_id text;
alter table site_items add column if not exists owner_id text;
alter table site_files add column if not exists owner_id text;

-- istniejące wpisy należą do pierwszego (jedynego) użytkownika
update site_sections set owner_id = (select id from users order by created_at limit 1) where owner_id is null;
update site_items set owner_id = (select id from users order by created_at limit 1) where owner_id is null;
update site_files set owner_id = (select id from users order by created_at limit 1) where owner_id is null;

create index if not exists site_items_owner on site_items (owner_id);
create index if not exists site_sections_owner on site_sections (owner_id);

-- adres strony klasy (/site/<slug>) zapisany raz; zmiana nazwy klasy go nie zmienia
create table if not exists site_classes (
  class_id text primary key,
  owner_id text not null,
  slug text not null unique
);
