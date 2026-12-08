# Vistula Task Manager Extended

Practical Assignment – Advanced Task Manager & Team Collaboration · Team Project – IT · Vistula University

- **Student ID:** 73502
- **Live application:** https://dastan73502.github.io/vistula-task-manager-extended/
- **Statistics page:** https://dastan73502.github.io/vistula-task-manager-extended/statistics.html
- **Application info:** https://dastan73502.github.io/vistula-task-manager-extended/info.json

## Features

- Display, create, edit and delete tasks
- Mark tasks as completed / incomplete
- Display and create categories
- Assign a category to a task and change it (in the edit form or directly in the task list)
- Category name shown next to each task
- Filter tasks by category and by completion status (filters can be combined, e.g. *University + Incomplete*)
- Statistics page (implemented by the partner via Pull Request)
- Panel with the last REST API requests sent by the application

All data is stored in Supabase (PostgreSQL) and remains after refreshing the page.

## Technologies

HTML, CSS, JavaScript (no frameworks), Supabase REST API (PostgREST), GitHub Pages. No separate backend server.

## Project files

| File | Purpose |
|---|---|
| `index.html`, `style.css` | Main page |
| `app.js` | Tasks, categories, filters |
| `api.js` | Helper that sends requests to the Supabase REST API |
| `statistics.html` | Statistics page (partner's Pull Request) |
| `config.json` | Public Supabase configuration (project URL + publishable/anon key) |
| `info.json` | Student ID, application name, version |
| `database.sql` | SQL to create the tables, relationship, RLS policies and sample data |

## Database structure

**categories**

| Column | Type | Notes |
|---|---|---|
| id | BIGINT | Primary key, generated automatically (identity) |
| name | TEXT | Required |

**tasks**

| Column | Type | Notes |
|---|---|---|
| id | BIGINT | Primary key, generated automatically (identity) |
| title | TEXT | Required |
| description | TEXT | Optional |
| completed | BOOLEAN | Default `false` |
| category_id | BIGINT | Foreign key → `categories.id` |

## Relationship between tasks and categories

It is a **one-to-many** relationship: one category can contain many tasks, and each task belongs to one category.
The column `tasks.category_id` is a **foreign key** referencing the primary key `categories.id`.
The database therefore does not allow a task to point to a category that does not exist, and a category cannot be deleted while tasks still reference it (`ON DELETE RESTRICT`).

Because of this foreign key, Supabase can return a task together with its category name in one request: `select=*,categories(name)` (an embedded resource, equivalent to a SQL `LEFT JOIN`).

```sql
SELECT t.id, t.title, t.completed, c.name AS category
FROM tasks t LEFT JOIN categories c ON c.id = t.category_id;
```

## Row Level Security

RLS is enabled on both tables. Because this is a demonstration app without login, policies allow the public `anon` role to read categories and tasks, create categories, and create, update and delete tasks (see `database.sql`).
Only the public publishable/anon key is stored in `config.json`. The service role key and the database password are never published.

## Example REST API requests

Base URL: `https://<project-ref>.supabase.co/rest/v1` · headers: `apikey: <publishable key>`, `Content-Type: application/json`

| Method | Endpoint | Description |
|---|---|---|
| GET | `/categories?select=*` | Retrieve all categories |
| POST | `/categories` with body `{"name": "Hobby"}` | Create a category |
| GET | `/tasks?select=*,categories(name)` | Retrieve tasks with category names |
| GET | `/tasks?category_id=eq.1` | Retrieve tasks from category 1 (University) |
| GET | `/tasks?completed=eq.false` | Retrieve incomplete tasks |
| GET | `/tasks?select=*,categories(name)&category_id=eq.1&completed=eq.false` | Incomplete University tasks |
| POST | `/tasks` with body `{"title": "Read chapter 3", "category_id": 1}` | Create a task |
| PATCH | `/tasks?id=eq.1` with body `{"category_id": 2, "completed": true}` | Update a task, including its category |
| DELETE | `/tasks?id=eq.1` | Delete a task |

Example with curl:

```bash
curl "https://<project-ref>.supabase.co/rest/v1/tasks?select=*,categories(name)&completed=eq.false" \
  -H "apikey: <publishable key>"
```

Example response:

```json
[{ "id": 1, "title": "Prepare Quarkus presentation", "description": "Team Project – IT, topic A12",
   "completed": false, "category_id": 1, "categories": { "name": "University" } }]
```

## Setup

1. Create a new Supabase project (demo database).
2. Open **SQL Editor**, paste `database.sql` and run it.
3. Copy the project URL and the publishable (or legacy anon) key from **Project Settings → API** into `config.json`.
4. Push to GitHub and enable **Settings → Pages → Deploy from branch → main / root**.

## Team collaboration (Pull Requests)

Partner: Sultan, student ID 73971 (GitHub `s73971`).

- Partner's Pull Request with `statistics.html` in this repository (merged): https://github.com/dastan73502/vistula-task-manager-extended/pull/1
- My Pull Request with `statistics.html` in the partner's repository (merged): https://github.com/s73971/vistula-task-manager-extended/pull/1
