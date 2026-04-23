'use client';

import { useEffect, useState } from 'react';
import { supabase, Profile, Complaint } from '@/lib/supabase';
import { Loader2, Search, SendHorizontal, UserRoundCheck } from 'lucide-react';
import { format } from 'date-fns';

export function EmployeeDashboard({ profile }: { profile: Profile }) {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [audience, setAudience] = useState<'student' | 'admin'>('student');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const loadComplaints = async () => {
    if (!supabase) return;
    const { data, error } = await supabase
      .from('complaints')
      .select(`
        *,
        profiles:student_id (name, enrollment_number, email),
        complaint_messages (
          id,
          complaint_id,
          sender_id,
          audience,
          message,
          created_at
        )
      `)
      .order('created_at', { ascending: false });

    if (!error && data) {
      setComplaints(data as Complaint[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadComplaints();
  }, []);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !selectedComplaint || !message.trim()) return;
    setSending(true);

    const { error } = await supabase.from('complaint_messages').insert([
      {
        complaint_id: selectedComplaint.id,
        sender_id: profile.id,
        audience,
        message: message.trim(),
      },
    ]);

    if (!error) {
      setMessage('');
      setSelectedComplaint(null);
      await loadComplaints();
    }
    setSending(false);
  };

  const filtered = complaints.filter((c) => {
    const query = search.toLowerCase();
    return (
      c.title.toLowerCase().includes(query) ||
      c.description.toLowerCase().includes(query) ||
      c.profiles?.name?.toLowerCase().includes(query) ||
      c.profiles?.enrollment_number?.toLowerCase().includes(query)
    );
  });

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">Employee Desk</h2>
            <p className="mt-1 text-sm text-slate-600">Coordinate with students and keep admins updated.</p>
          </div>
          <div className="relative rounded-md shadow-sm w-full sm:w-80">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-gray-400" />
            </div>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search complaints..."
              className="block w-full border border-gray-300 rounded-md py-2 pl-10 pr-3 text-sm focus:border-blue-500 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        </div>
      ) : (
        <div className="bg-white shadow-sm border border-slate-200 overflow-hidden rounded-xl">
          {filtered.length === 0 ? (
            <div className="p-8 sm:p-12 text-center text-gray-500">No complaints available.</div>
          ) : (
            <ul className="divide-y divide-gray-200">
              {filtered.map((complaint) => (
                <li key={complaint.id}>
                  <div className="px-4 py-4 sm:px-6 hover:bg-slate-50">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 break-words">{complaint.title}</p>
                        <p className="text-xs text-slate-500">
                          {complaint.profiles?.name} ({complaint.profiles?.enrollment_number || 'N/A'})
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          setSelectedComplaint(complaint);
                          setAudience('student');
                        }}
                        className="w-full sm:w-auto inline-flex items-center justify-center rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                      >
                        <UserRoundCheck className="h-4 w-4 mr-1" />
                        Send Message
                      </button>
                    </div>

                    <p className="mt-2 text-sm text-slate-600 break-words">{complaint.description}</p>
                    <p className="mt-2 text-xs text-slate-500">
                      Raised on {format(new Date(complaint.created_at), 'MMM d, yyyy h:mm a')}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {selectedComplaint && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-gray-500/75" onClick={() => setSelectedComplaint(null)} />
          <div className="relative z-10 flex min-h-full items-end sm:items-center justify-center p-2 sm:p-4">
            <div className="w-full max-w-lg rounded-t-xl sm:rounded-lg bg-white text-left shadow-xl">
              <form onSubmit={handleSendMessage}>
                <div className="px-4 pt-5 pb-4 sm:p-6">
                  <h3 className="text-lg font-medium text-gray-900">Send Message</h3>
                  <p className="mt-1 text-sm text-gray-600">
                    Complaint: <span className="font-medium">{selectedComplaint.title}</span>
                  </p>

                  <div className="mt-4 space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Audience</label>
                      <select
                        value={audience}
                        onChange={(e) => setAudience(e.target.value as 'student' | 'admin')}
                        className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-blue-500"
                      >
                        <option value="student">Student (guidance/updates)</option>
                        <option value="admin">Admin (internal escalation)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Message</label>
                      <textarea
                        rows={4}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        required
                        placeholder="Type guidance, resolution plan, or escalation note..."
                        className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-blue-500"
                      />
                    </div>
                  </div>
                </div>
                <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                  <button
                    type="submit"
                    disabled={sending}
                    className="w-full sm:w-auto inline-flex justify-center rounded-md border border-transparent bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {sending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <SendHorizontal className="h-4 w-4 mr-2" />}
                    Send
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedComplaint(null)}
                    className="mt-3 sm:mt-0 sm:mr-3 w-full sm:w-auto inline-flex justify-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
