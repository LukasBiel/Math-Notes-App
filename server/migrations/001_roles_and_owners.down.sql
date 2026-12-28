-- Cofnięcie 001: usuwa role, właścicieli i zapisane adresy stron klas (adresy znów liczone z nazw klas).

drop table if exists site_classes;
drop index if exists site_items_owner;
drop index if exists site_sections_owner;
alter table site_files drop column if exists owner_id;
alter table site_items drop column if exists owner_id;
alter table site_sections drop column if exists owner_id;
alter table users drop column if exists role;
