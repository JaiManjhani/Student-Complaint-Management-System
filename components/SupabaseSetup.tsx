import React from 'react';
import { AlertCircle } from 'lucide-react';

export function SupabaseSetup() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-8 px-4 sm:py-12 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-3xl">
        <div className="bg-white py-6 px-4 shadow sm:rounded-lg sm:px-8 border border-red-200">
          <div className="flex items-center justify-center text-red-600 mb-4">
            <AlertCircle className="h-12 w-12" />
          </div>
          <h2 className="text-center text-2xl font-bold text-gray-900 mb-4">
            Supabase Configuration Missing
          </h2>
          <div className="text-sm text-gray-700 space-y-4">
            <p>
              To use the JUET Complaint Portal, you need to configure your Supabase project.
            </p>
            <ol className="list-decimal pl-5 space-y-2">
              <li>Create a project on <a href="https://supabase.com" target="_blank" rel="noreferrer" className="text-blue-600 hover:underline">Supabase</a>.</li>
              <li>Get your Project URL and anon key from Project Settings &gt; API.</li>
              <li>Add them to a <code className="text-xs bg-gray-100 px-1 rounded">.env</code> file in the project root (or <code className="text-xs bg-gray-100 px-1 rounded">.env.local</code>), then restart the dev server:
                <ul className="list-disc pl-5 mt-1 text-xs font-mono bg-gray-100 p-2 rounded">
                  <li>NEXT_PUBLIC_SUPABASE_URL</li>
                  <li>NEXT_PUBLIC_SUPABASE_ANON_KEY</li>
                </ul>
              </li>
              <li>Run the following SQL in your Supabase SQL Editor to set up the schema:</li>
            </ol>
            <div className="bg-gray-900 text-gray-100 p-3 rounded text-[11px] sm:text-xs font-mono overflow-x-auto">
              <pre>{`-- Create profiles table
create table public.profiles (
  id uuid references auth.users on delete cascade not null primary key,
  role text not null check (role in ('student', 'employee', 'admin')),
  name text not null,
  email text not null,
  enrollment_number text
);

-- Create complaints table
create table public.complaints (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  description text not null,
  category text not null,
  status text not null default 'pending' check (status in ('pending', 'in-progress', 'resolved', 'rejected')),
  student_id uuid references public.profiles(id) on delete cascade not null,
  admin_response text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS
alter table public.profiles enable row level security;
alter table public.complaints enable row level security;

-- Profiles policies
create policy "Public profiles are viewable by everyone." on profiles for select using (true);
create policy "Users can insert their own profile." on profiles for insert with check (auth.uid() = id);
create policy "Users can update own profile." on profiles for update using (auth.uid() = id);

-- Complaints policies
create policy "Students can view their own complaints" on complaints for select using (auth.uid() = student_id);
create policy "Admins can view all complaints" on complaints for select using (
  exists (select 1 from profiles where id = auth.uid() and role = 'admin')
);
create policy "Students can insert complaints" on complaints for insert with check (auth.uid() = student_id);
create policy "Admins can update complaints" on complaints for update using (
  exists (select 1 from profiles where id = auth.uid() and role = 'admin')
);

-- Employee messages (student + admin communication)
create table public.complaint_messages (
  id uuid default gen_random_uuid() primary key,
  complaint_id uuid references public.complaints(id) on delete cascade not null,
  sender_id uuid references public.profiles(id) on delete cascade not null,
  audience text not null check (audience in ('student', 'admin')),
  message text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.complaint_messages enable row level security;

create policy "Employees can insert messages" on complaint_messages for insert with check (
  sender_id = auth.uid()
  and exists (select 1 from profiles where id = auth.uid() and role = 'employee')
);
create policy "Students can view own messages" on complaint_messages for select using (
  audience = 'student' and exists (
    select 1 from complaints where complaints.id = complaint_id and complaints.student_id = auth.uid()
  )
);
create policy "Admins can view internal employee notes" on complaint_messages for select using (
  audience = 'admin' and exists (
    select 1 from profiles where id = auth.uid() and role = 'admin'
  )
);`}</pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
