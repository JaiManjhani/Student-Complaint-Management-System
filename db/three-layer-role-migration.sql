-- 1) Allow employee role in profiles
alter table public.profiles
drop constraint if exists profiles_role_check;

alter table public.profiles
add constraint profiles_role_check
check (role in ('student', 'employee', 'admin'));

-- 2) Create complaint messages table for employee communication
create table if not exists public.complaint_messages (
  id uuid default gen_random_uuid() primary key,
  complaint_id uuid references public.complaints(id) on delete cascade not null,
  sender_id uuid references public.profiles(id) on delete cascade not null,
  audience text not null check (audience in ('student', 'admin')),
  message text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create index if not exists idx_complaint_messages_complaint_id
on public.complaint_messages (complaint_id);

create index if not exists idx_complaint_messages_sender_id
on public.complaint_messages (sender_id);

alter table public.complaint_messages enable row level security;

-- 3) Update complaints select policies so employees can view complaints
drop policy if exists "Students can view their own complaints" on public.complaints;
drop policy if exists "Admins can view all complaints" on public.complaints;
drop policy if exists "Employees can view all complaints" on public.complaints;

create policy "Students can view their own complaints"
on public.complaints
for select
using (auth.uid() = student_id);

create policy "Admins can view all complaints"
on public.complaints
for select
using (
  exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  )
);

create policy "Employees can view all complaints"
on public.complaints
for select
using (
  exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'employee'
  )
);

-- 4) Messaging policies
drop policy if exists "Students can view messages for own complaints" on public.complaint_messages;
drop policy if exists "Admins can view admin messages" on public.complaint_messages;
drop policy if exists "Employees can view all messages" on public.complaint_messages;
drop policy if exists "Employees can insert messages" on public.complaint_messages;

create policy "Students can view messages for own complaints"
on public.complaint_messages
for select
using (
  audience = 'student'
  and exists (
    select 1
    from public.complaints c
    where c.id = complaint_id and c.student_id = auth.uid()
  )
);

create policy "Admins can view admin messages"
on public.complaint_messages
for select
using (
  audience = 'admin'
  and exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  )
);

create policy "Employees can view all messages"
on public.complaint_messages
for select
using (
  exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'employee'
  )
);

create policy "Employees can insert messages"
on public.complaint_messages
for insert
with check (
  sender_id = auth.uid()
  and exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'employee'
  )
  and audience in ('student', 'admin')
);
