'use client';

import { useState, useEffect } from 'react';
import { supabase, Profile, Complaint } from '@/lib/supabase';
import { Loader2, Search, Filter, MessageSquare } from 'lucide-react';
import { format } from 'date-fns';

export function AdminDashboard({ profile }: { profile: Profile }) {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  // Resolution state
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [status, setStatus] = useState<'pending' | 'in-progress' | 'resolved' | 'rejected'>('in-progress');
  const [adminResponse, setAdminResponse] = useState('');
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    let mounted = true;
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

      if (mounted) {
        if (data) {
          setComplaints(data as Complaint[]);
        } else if (error) {
          console.error('Error fetching complaints:', error);
        }
        setLoading(false);
      }
    };

    loadComplaints();

    if (!supabase) return;

    const subscription = supabase
      .channel('public:complaints')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'complaints'
      }, () => {
        loadComplaints();
      })
      .subscribe();

    return () => {
      mounted = false;
      if (supabase) supabase.removeChannel(subscription);
    };
  }, []);

  const fetchComplaints = async () => {
    if (!supabase) return;

    // We need to join with profiles to get student details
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

    if (data) {
      setComplaints(data as Complaint[]);
    } else if (error) {
      console.error('Error fetching complaints:', error);
    }
    setLoading(false);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedComplaint || !supabase) return;

    setUpdating(true);

    const { error } = await supabase
      .from('complaints')
      .update({
        status,
        admin_response: adminResponse,
        updated_at: new Date().toISOString()
      })
      .eq('id', selectedComplaint.id);

    if (!error) {
      setSelectedComplaint(null);
      setAdminResponse('');
      fetchComplaints();
    } else {
      console.error('Error updating complaint:', error);
    }

    setUpdating(false);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'in-progress': return 'bg-blue-100 text-blue-800';
      case 'resolved': return 'bg-green-100 text-green-800';
      case 'rejected': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const filteredComplaints = complaints.filter(c => {
    const matchesFilter = filter === 'all' || c.status === filter;
    const matchesSearch =
      c.title.toLowerCase().includes(search.toLowerCase()) ||
      c.description.toLowerCase().includes(search.toLowerCase()) ||
      (c.profiles?.name && c.profiles.name.toLowerCase().includes(search.toLowerCase())) ||
      (c.profiles?.enrollment_number && c.profiles.enrollment_number.toLowerCase().includes(search.toLowerCase()));

    return matchesFilter && matchesSearch;
  });

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">Complaint Management</h2>
            <p className="text-sm text-slate-600 mt-1">Review, prioritize, and resolve student complaints.</p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
            <div className="relative rounded-md shadow-sm w-full sm:w-72">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-4 w-4 text-gray-400" />
              </div>
              <input
                type="text"
                className="focus:ring-blue-500 focus:border-blue-500 block w-full pl-10 sm:text-sm border-gray-300 rounded-md py-2 border"
                placeholder="Search complaints..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="relative rounded-md shadow-sm flex items-center w-full sm:w-44">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Filter className="h-4 w-4 text-gray-400" />
              </div>
              <select
                className="focus:ring-blue-500 focus:border-blue-500 block w-full pl-10 pr-10 sm:text-sm border-gray-300 rounded-md py-2 border appearance-none"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                <option value="all">All Status</option>
                <option value="pending">Pending</option>
                <option value="in-progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        </div>
      ) : (
        <div className="bg-white shadow-sm border border-slate-200 overflow-hidden rounded-xl">
          {filteredComplaints.length === 0 ? (
            <div className="p-8 sm:p-12 text-center text-gray-500">
              No complaints found matching your criteria.
            </div>
          ) : (
            <ul className="divide-y divide-gray-200">
              {filteredComplaints.map((complaint) => (
                <li key={complaint.id}>
                  <div className="px-4 py-4 sm:px-6 hover:bg-slate-50">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-start sm:items-center min-w-0">
                        <p className="text-sm font-semibold text-slate-900 break-words">{complaint.title}</p>
                        <span className="ml-2 px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-slate-100 text-slate-700 capitalize">
                          {complaint.category}
                        </span>
                      </div>
                      <div className="flex-shrink-0 flex sm:ml-2">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full capitalize ${getStatusBadge(complaint.status)}`}>
                          {complaint.status.replace('-', ' ')}
                        </span>
                      </div>
                    </div>

                    <div className="mt-2 text-sm text-gray-600 break-words">
                      <p>{complaint.description}</p>
                    </div>

                    <div className="mt-2 sm:flex sm:justify-between sm:gap-4 items-start sm:items-center">
                      <div className="sm:flex text-sm text-gray-500">
                        <p className="font-medium text-gray-700 mr-4 break-words">
                          {complaint.profiles?.name} ({complaint.profiles?.enrollment_number})
                        </p>
                        <p>
                          {format(new Date(complaint.created_at), 'MMM d, yyyy h:mm a')}
                        </p>
                      </div>

                      <div className="mt-3 sm:mt-0 w-full sm:w-auto">
                        <button
                          onClick={() => {
                            setSelectedComplaint(complaint);
                            setStatus(complaint.status);
                            setAdminResponse(complaint.admin_response || '');
                          }}
                          className="w-full sm:w-auto justify-center inline-flex items-center px-3 py-1.5 border border-gray-300 shadow-sm text-xs font-medium rounded text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                        >
                          <MessageSquare className="h-4 w-4 mr-1" />
                          Update Status
                        </button>
                      </div>
                    </div>

                    {complaint.admin_response && (
                      <div className="mt-3 bg-gray-50 p-3 rounded-md border border-gray-200">
                        <p className="text-xs font-semibold text-gray-700 mb-1">Admin Response:</p>
                        <p className="text-sm text-gray-600">{complaint.admin_response}</p>
                      </div>
                    )}
                    {(complaint.complaint_messages || [])
                      .filter((m) => m.audience === 'admin')
                      .map((msg) => (
                        <div key={msg.id} className="mt-3 bg-violet-50 p-3 rounded-md border border-violet-100">
                          <p className="text-xs font-semibold text-violet-700 mb-1">Employee Note:</p>
                          <p className="text-sm text-slate-700">{msg.message}</p>
                        </div>
                      ))}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Update Modal */}
      {selectedComplaint && (
        <div className="fixed inset-0 z-50" aria-labelledby="modal-title" role="dialog" aria-modal="true">
          <div
            className="absolute inset-0 bg-gray-500/75"
            aria-hidden="true"
            onClick={() => setSelectedComplaint(null)}
          />
          <div className="relative z-10 flex min-h-full items-end sm:items-center justify-center p-2 sm:p-4">
            <div className="w-full max-w-lg rounded-t-xl sm:rounded-lg bg-white text-left shadow-xl">
              <form onSubmit={handleUpdate}>
                <div className="px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                  <h3 className="text-lg leading-6 font-medium text-gray-900" id="modal-title">
                    Update Complaint
                  </h3>
                  <div className="mt-2">
                    <p className="text-sm text-gray-500 mb-4">
                      Updating status for: <span className="font-medium text-gray-900">{selectedComplaint.title}</span>
                    </p>

                    <div className="space-y-4">
                      <div>
                        <label htmlFor="status" className="block text-sm font-medium text-gray-700">Status</label>
                        <select
                          id="status"
                          value={status}
                          onChange={(e) => setStatus(e.target.value as any)}
                          className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-blue-500"
                        >
                          <option value="pending">Pending</option>
                          <option value="in-progress">In Progress</option>
                          <option value="resolved">Resolved</option>
                          <option value="rejected">Rejected</option>
                        </select>
                      </div>

                      <div>
                        <label htmlFor="response" className="block text-sm font-medium text-gray-700">Admin Response</label>
                        <textarea
                          id="response"
                          rows={4}
                          value={adminResponse}
                          onChange={(e) => setAdminResponse(e.target.value)}
                          className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-blue-500"
                          placeholder="Provide a response or update to the student..."
                        />
                      </div>
                    </div>
                  </div>
                </div>
                <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                  <button
                    type="submit"
                    disabled={updating}
                    className="w-full inline-flex justify-center rounded-md border border-transparent bg-blue-600 px-4 py-2 text-base font-medium text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 sm:ml-3 sm:w-auto sm:text-sm disabled:opacity-50"
                  >
                    {updating ? <Loader2 className="h-5 w-5 animate-spin mr-2" /> : null}
                    Save Update
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedComplaint(null)}
                    className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 bg-white px-4 py-2 text-base font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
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
