-- Katalog gier (główny produkt): gry online z folderu games/ i gry do druku dodawane w panelu gier.
-- Tylko nowe tabele – istniejących danych nie zmienia.

create table if not exists games (
  id text primary key,
  slug text not null unique,
  -- online: gra z folderu games/<slug>/; print: gra do druku z plikami
  kind text not null,
  -- gra online: plik startowy w folderze games/<slug>/
  entry text,
  owner_id text,
  title_en text not null default '',
  title_pl text not null default '',
  summary_en text not null default '',
  summary_pl text not null default '',
  -- link do nagrania z zasadami (np. YouTube); można też wgrać plik z rolą "video"
  video_url text,
  -- język gry: en, pl albo en,pl
  language text not null default 'en',
  -- draft / ready
  status text not null default 'draft',
  -- widoczna dla innych nauczycieli (włączane ręcznie przez admina)
  published boolean not null default false,
  position double precision not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists game_variants (
  id text primary key,
  game_id text not null references games (id) on delete cascade,
  name text not null default '',
  level_ids jsonb not null default '[]',
  topic_ids jsonb not null default '[]',
  difficulty text,
  duration_min integer,
  -- individual / pairs / groups / whole class
  group_size text,
  -- quiet / medium / loud
  noise text,
  -- free / pro
  access text not null default 'pro',
  position double precision not null default 0
);
create index if not exists game_variants_game on game_variants (game_id);

create table if not exists game_files (
  id text primary key,
  game_id text not null references games (id) on delete cascade,
  -- null = plik całej gry
  variant_id text references game_variants (id) on delete cascade,
  -- preview, video, rules, cards, board, key, script, other
  role text not null default 'other',
  lang text,
  name text not null,
  mime text not null,
  size integer not null,
  data bytea not null,
  position double precision not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists game_files_game on game_files (game_id);

-- dziennik testów gry na lekcji (bez danych uczniów: tylko liczba osób)
create table if not exists game_tests (
  id text primary key,
  game_id text not null references games (id) on delete cascade,
  variant_id text,
  owner_id text not null,
  date date not null,
  class_name text,
  students_count integer,
  real_duration_min integer,
  actual_noise text,
  questions_asked text,
  what_broke text,
  fix_next text,
  play_again boolean,
  created_at timestamptz not null default now()
);
create index if not exists game_tests_game on game_tests (game_id);
