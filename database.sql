-- Task Manager Extended – database schema (Supabase / PostgreSQL)
-- Run in: Supabase Dashboard → SQL Editor → New query → Run
-- Use a NEW Supabase project (demo database), not the one from Practical Assignment 1.

-- 1. Categories (the "one" side of the relationship)
create table if not exists categories (
  id   bigint generated always as identity primary key,
  name text not null
);

-- 2. Tasks (the "many" side): each task belongs to one category
create table if not exists tasks (
  id          bigint generated always as identity primary key,
  title       text not null,
  description text,
  completed   boolean not null default false,
  category_id bigint references categories(id) on delete restrict
);

-- Speeds up filtering tasks by category
create index if not exists tasks_category_id_idx on tasks(category_id);

-- 3. Give the public API role access to the demo tables
-- (needed when "Grant API access to new tables automatically" is off in Supabase)
grant usage on schema public to anon;
grant select, insert on categories to anon;
grant select, insert, update, delete on tasks to anon;

-- 4. Row Level Security
-- Demo app without login: the public (anon) role may read and write the demo tables.
alter table categories enable row level security;
alter table tasks      enable row level security;

create policy "demo read categories"   on categories for select to anon using (true);
create policy "demo insert categories" on categories for insert to anon with check (true);

create policy "demo read tasks"   on tasks for select to anon using (true);
create policy "demo insert tasks" on tasks for insert to anon with check (true);
create policy "demo update tasks" on tasks for update to anon using (true) with check (true);
create policy "demo delete tasks" on tasks for delete to anon using (true);

-- 5. Sample data
insert into categories (name) values ('University'), ('Work'), ('Personal');

insert into tasks (title, description, completed, category_id) values
  ('Prepare Quarkus presentation', 'Team Project – IT, topic A12', false, 1),
  ('Study for the exam',           'Revise graphs and relations',  false, 1),
  ('Submit lab assignment',        'Task Manager Extended',        true,  1),
  ('Write weekly report',          'Send it to the team lead',     false, 2),
  ('Buy groceries',                null,                           true,  3);

-- Example query: tasks with their category name (same as the REST call
-- GET /tasks?select=*,categories(name))
-- select t.id, t.title, t.completed, c.name as category
-- from tasks t left join categories c on c.id = t.category_id
-- order by t.id;
