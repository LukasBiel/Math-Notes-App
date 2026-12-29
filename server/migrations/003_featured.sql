-- Wyróżnione materiały: pokazują się na górze strony klasy w sekcji „Now”.
alter table site_items add column if not exists featured boolean not null default false;
