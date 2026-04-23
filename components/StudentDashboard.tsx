'use client';

import { useState, useEffect } from 'react';
import { supabase, Profile, Complaint } from '@/lib/supabase';
import { PlusCircle, Clock, CheckCircle, XCircle, AlertCircle, Loader2 } from 'lucide-react';
import { format } from 'date-fns';

export function StudentDashboard({ profile }: { profile: Profile }) {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('hostel');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const loadComplaints = async () => {
      if (!supabase) return;

      const { data, error } = await supabase
        .from('complaints')
        .select(`
          *,
          complaint_messages (
            id,
            complaint_id,
            sender_id,
            audience,
            message,
            created_at
          )
        `)
        .eq('student_id', profile.id)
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

    // Set up realtime subscription
    if (!supabase) return;

    const subscription = supabase
      .channel('public:complaints')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'complaints',
        filter: `student_id=eq.${profile.id}`
      }, () => {
        loadComplaints();
      })
      .subscribe();

    return () => {
      mounted = false;
      if (supabase) supabase.removeChannel(subscription);
    };
  }, [profile.id]);

  const fetchComplaints = async () => {
    if (!supabase) return;

    const { data, error } = await supabase
      .from('complaints')
      .select(`
        *,
        complaint_messages (
          id,
          complaint_id,
          sender_id,
          audience,
          message,
          created_at
        )
      `)
      .eq('student_id', profile.id)
      .order('created_at', { ascending: false });

    if (data) {
      setComplaints(data as Complaint[]);
    } else if (error) {
      console.error('Error fetching complaints:', error);
    }
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    if (!supabase) return;

    const { error } = await supabase.from('complaints').insert([
      {
        title,
        description,
        category,
        student_id: profile.id,
        status: 'pending'
      }
    ]);

    if (error) {
      setError(error.message);
      setSubmitting(false);
    } else {
      setTitle('');
      setDescription('');
      setCategory('hostel');
      setShowForm(false);
      setSubmitting(false);
      fetchComplaints();
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending': return <Clock className="h-5 w-5 text-yellow-500" />;
      case 'in-progress': return <AlertCircle className="h-5 w-5 text-blue-500" />;
      case 'resolved': return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'rejected': return <XCircle className="h-5 w-5 text-red-500" />;
      default: return <Clock className="h-5 w-5 text-gray-500" />;
    }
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

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:justify-between sm:items-center">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">My Complaints</h2>
            <p className="text-sm text-slate-600 mt-1">Track submissions and follow responses from the admin team.</p>
          </div>
          <button
            onClick={() => setShowForm(!showForm)}
            className="w-full sm:w-auto justify-center inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            {showForm ? 'Cancel' : (
              <>
                <PlusCircle className="h-5 w-5 mr-2" />
                Raise Complaint
              </>
            )}
          </button>
        </div>
      </div>

      {showForm && (
        <div className="bg-white shadow-sm rounded-xl p-4 sm:p-6 mb-6 border border-slate-200">
          <h3 className="text-lg font-semibold text-slate-900 mb-1">New Complaint</h3>
          <p className="text-sm text-slate-600 mb-4">Share the issue clearly so the team can resolve it quickly.</p>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="category" className="block text-sm font-medium text-gray-700">Category</label>
              <select
                id="category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-slate-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md border"
              >
                <option value="hostel">Hostel & Mess</option>
                <option value="academic">Academic</option>
                <option value="infrastructure">Infrastructure & IT</option>
                <option value="administrative">Administrative</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label htmlFor="title" className="block text-sm font-medium text-gray-700">Subject</label>
              <input
                type="text"
                id="title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 block w-full border border-slate-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                placeholder="Brief summary of the issue"
              />
            </div>

            <div>
              <label htmlFor="description" className="block text-sm font-medium text-gray-700">Description</label>
              <textarea
                id="description"
                required
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1 block w-full border border-slate-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                placeholder="Provide detailed information about your complaint..."
              />
            </div>

            {error && (
              <div className="text-red-600 text-sm bg-red-50 p-3 rounded-md border border-red-200">
                {error}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto justify-center inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
              >
                {submitting ? <Loader2 className="h-5 w-5 animate-spin mr-2" /> : null}
                Submit Complaint
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        </div>
      ) : complaints.length === 0 ? (
        <div className="bg-white shadow-sm rounded-xl border border-slate-200 p-8 sm:p-12 text-center">
          <CheckCircle className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No complaints</h3>
          <p className="mt-1 text-sm text-gray-500">You have not raised any complaints yet.</p>
        </div>
      ) : (
        <div className="bg-white shadow-sm border border-slate-200 overflow-hidden rounded-xl">
          <ul className="divide-y divide-gray-200">
            {complaints.map((complaint) => (
              <li key={complaint.id}>
                <div className="px-4 py-4 sm:px-6 hover:bg-slate-50 transition-colors">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start sm:items-center min-w-0">
                      <p className="text-sm font-semibold text-slate-900 break-words">{complaint.title}</p>
                      <span className="ml-2 px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-slate-100 text-slate-700 capitalize">
                        {complaint.category}
                      </span>
                    </div>
                    <div className="flex-shrink-0 flex sm:ml-2">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full items-center ${getStatusBadge(complaint.status)}`}>
                        {getStatusIcon(complaint.status)}
                        <span className="ml-1 capitalize">{complaint.status.replace('-', ' ')}</span>
                      </span>
                    </div>
                  </div>
                  <div className="mt-2 sm:flex sm:justify-between sm:gap-4">
                    <div className="sm:flex">
                      <p className="flex items-center text-sm text-gray-500 break-words">
                        {complaint.description}
                      </p>
                    </div>
                    <div className="mt-2 flex items-center text-sm text-slate-500 sm:mt-0">
                      <p>
                        Raised on {format(new Date(complaint.created_at), 'MMM d, yyyy')}
                      </p>
                    </div>
                  </div>
                  {complaint.admin_response && (
                    <div className="mt-3 bg-gray-50 p-3 rounded-md border border-gray-200">
                      <p className="text-xs font-semibold text-gray-700 mb-1">Admin Response:</p>
                      <p className="text-sm text-gray-600">{complaint.admin_response}</p>
                    </div>
                  )}
                  {(complaint.complaint_messages || [])
                    .filter((m) => m.audience === 'student')
                    .map((msg) => (
                      <div key={msg.id} className="mt-3 bg-blue-50 p-3 rounded-md border border-blue-100">
                        <p className="text-xs font-semibold text-blue-700 mb-1">Employee Update:</p>
                        <p className="text-sm text-slate-700">{msg.message}</p>
                      </div>
                    ))}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
