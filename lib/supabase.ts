import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const supabase = supabaseUrl && supabaseAnonKey 
  ? createClient(supabaseUrl, supabaseAnonKey) 
  : null;

export type Profile = {
  id: string;
  role: 'student' | 'employee' | 'admin';
  name: string;
  email: string;
  enrollment_number?: string;
};

export type ComplaintMessage = {
  id: string;
  complaint_id: string;
  sender_id: string;
  audience: 'student' | 'admin';
  message: string;
  created_at: string;
  sender?: Pick<Profile, 'name' | 'role'>;
};

export type Complaint = {
  id: string;
  title: string;
  description: string;
  category: string;
  status: 'pending' | 'in-progress' | 'resolved' | 'rejected';
  student_id: string;
  created_at: string;
  updated_at: string;
  admin_response?: string;
  profiles?: Profile; // Joined data
  complaint_messages?: ComplaintMessage[];
};
