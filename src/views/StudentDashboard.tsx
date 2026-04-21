import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LayoutDashboard, 
  FileText, 
  ScrollText, 
  LogOut, 
  Menu, 
  X, 
  Bell, 
  Award, 
  BookOpen, 
  History,
  Send,
  Loader2,
  ChevronRight,
  User
} from 'lucide-react';
import { cn, formatGPA } from '../lib/utils';
import { useSSE } from '../hooks/useSSE';

interface StudentDashboardProps {
  user: any;
}

export default function StudentDashboard({ user }: StudentDashboardProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'results' | 'transcripts' | 'settings'>('overview');
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const [results, setResults] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [destination, setDestination] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Password Change Form
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwdLoading, setPwdLoading] = useState(false);
  const [msg, setMsg] = useState({ text: '', type: '' });

  const fetchData = useCallback(async () => {
    try {
      const endpoints = ['/api/student/results', '/api/student/transcript-requests'];
      const responses = await Promise.all(endpoints.map(url => fetch(url)));
      
      const [resultsData, requestsData] = await Promise.all(responses.map(async (res) => {
        if (!res.ok) return [];
        try {
          return await res.json();
        } catch (e) {
          console.error('Error parsing JSON:', e);
          return [];
        }
      }));

      setResults(Array.isArray(resultsData) ? resultsData : []);
      setRequests(Array.isArray(requestsData) ? requestsData : []);
    } catch (err) {
      console.error('fetchData error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Handle Live Updates
  useSSE((data) => {
    if (data.type === 'STATUS_UPDATE') {
      fetchData();
    }
  });

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/login';
  };

  const handleRequestTranscript = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    await fetch('/api/student/transcript-request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ destination }),
    });
    setSubmitting(false);
    setRequestModalOpen(false);
    setDestination('');
    fetchData();
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      setMsg({ text: 'New passwords do not match', type: 'error' });
      return;
    }
    setPwdLoading(true);
    setMsg({ text: '', type: '' });
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: pwdForm.currentPassword, newPassword: pwdForm.newPassword }),
      });
      const data = await res.json();
      if (res.ok) {
        setMsg({ text: 'Password updated successfully!', type: 'success' });
        setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      } else {
        setMsg({ text: data.message, type: 'error' });
      }
    } catch (err) {
      setMsg({ text: 'Failed to update password', type: 'error' });
    } finally {
      setPwdLoading(false);
    }
  };

  const NavItem = ({ id, icon: Icon, label }: { id: any, icon: any, label: string }) => (
    <button
      onClick={() => {
        setActiveTab(id);
        setSidebarOpen(false);
      }}
      className={cn(
        "flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all duration-200",
        activeTab === id 
          ? "bg-emerald-50 text-emerald-700 shadow-sm ring-1 ring-emerald-100" 
          : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
      )}
    >
      <Icon className={cn("h-5 w-5", activeTab === id ? "text-emerald-600" : "text-gray-400")} />
      {label}
    </button>
  );

  return (
    <div className="flex min-h-screen bg-[#FDFDFD] font-sans">
      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-50 w-64 transform bg-white border-r border-slate-200 p-6 transition-transform duration-300 ease-in-out lg:static lg:translate-x-0",
        isSidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="flex flex-col h-full">
          <div className="mb-10 flex items-center gap-3 px-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-700 text-white font-bold text-xl">
              C
            </div>
            <div className="flex flex-col leading-tight">
              <span className="text-sm font-bold text-slate-900">CRESCENT</span>
              <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">University Abeokuta</span>
            </div>
          </div>

          <nav className="flex-1 space-y-1">
            <button
              onClick={() => { setActiveTab('overview'); setSidebarOpen(false); }}
              className={cn("nav-link w-full", activeTab === 'overview' ? "bg-emerald-600 text-white shadow-sm" : "text-slate-500 hover:bg-slate-50 hover:text-slate-900")}
            >
              <LayoutDashboard size={18} /> Dashboard
            </button>
            <button
              onClick={() => { setActiveTab('results'); setSidebarOpen(false); }}
              className={cn("nav-link w-full", activeTab === 'results' ? "bg-emerald-600 text-white shadow-sm" : "text-slate-500 hover:bg-slate-50 hover:text-slate-900")}
            >
              <FileText size={18} /> Academic Results
            </button>
            <button
              onClick={() => { setActiveTab('transcripts'); setSidebarOpen(false); }}
              className={cn("nav-link w-full", activeTab === 'transcripts' ? "bg-emerald-600 text-white shadow-sm" : "text-slate-500 hover:bg-slate-50 hover:text-slate-900")}
            >
              <History size={18} /> Transcript Request
            </button>
            <button
              onClick={() => { setActiveTab('settings'); setSidebarOpen(false); }}
              className={cn("nav-link w-full", activeTab === 'settings' ? "bg-emerald-600 text-white shadow-sm" : "text-slate-500 hover:bg-slate-50 hover:text-slate-900")}
            >
              <User size={18} /> Account Settings
            </button>
          </nav>

          <div className="mt-auto pt-6 border-t border-slate-100 flex items-center gap-3">
             <div className="h-8 w-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                <User size={16} />
             </div>
             <div className="flex flex-col overflow-hidden">
                <p className="text-xs font-bold text-slate-900 truncate">{user.name}</p>
                <p className="text-[10px] text-slate-500 font-medium">{user.id}</p>
             </div>
          </div>
          <button onClick={handleLogout} className="mt-4 flex items-center gap-2 text-xs font-bold text-red-500 hover:text-red-600 transition-colors uppercase tracking-widest px-2">
            <LogOut size={14} /> Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 overflow-y-auto bg-page-bg">
        <header className="flex justify-between items-start p-8 mb-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Student Dashboard</h1>
            <p className="text-sm text-slate-500">Welcome back to the Academic Records System</p>
          </div>
          <div className="flex items-center gap-4 bg-white px-4 py-2 rounded-full border border-slate-200">
            <div className="w-2 h-2 bg-emerald-500 rounded-full shadow-[0_0_0_2px_rgba(16,185,129,0.2)]" />
            <span className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">SSE Live Connected</span>
          </div>
        </header>

        <div className="px-8 pb-8 max-w-6xl mx-auto space-y-6">
          <AnimatePresence mode="wait">
            {loading ? (
              <div className="flex h-64 items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
              </div>
            ) : (
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                {activeTab === 'overview' && (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div className="minimal-card p-6">
                         <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1 leading-none">Cumulative GPA</p>
                         <div className="flex items-baseline gap-2 mt-2">
                            <span className="text-3xl font-bold text-slate-900">{formatGPA(results)}</span>
                            <span className="text-emerald-600 text-xs font-bold">First Class</span>
                         </div>
                         <div className="w-full bg-slate-100 h-1.5 rounded-full mt-4 overflow-hidden">
                            <motion.div initial={{ width: 0 }} animate={{ width: '90%' }} className="bg-emerald-500 h-full rounded-full" />
                         </div>
                      </div>

                      <div className="minimal-card p-6">
                         <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1 leading-none">Total Units Earned</p>
                         <div className="flex items-baseline gap-2 mt-2">
                            <span className="text-3xl font-bold text-slate-900">{results.reduce((s, r) => s + r.units, 0)}</span>
                            <span className="text-slate-400 text-xs font-bold">of 140</span>
                         </div>
                         <div className="w-full bg-slate-100 h-1.5 rounded-full mt-4 overflow-hidden">
                            <motion.div initial={{ width: 0 }} animate={{ width: '88%' }} className="bg-blue-500 h-full rounded-full" />
                         </div>
                      </div>

                      <div className="minimal-card p-6">
                         <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1 leading-none">Transcript Status</p>
                         <div className="flex items-baseline gap-2 mt-2">
                            <span className="text-3xl font-bold text-slate-900">{requests.filter(r => r.status === 'Pending').length.toString().padStart(2, '0')}</span>
                            <span className="text-amber-600 text-xs font-bold">Pending Approval</span>
                         </div>
                         <div className="w-full bg-slate-100 h-1.5 rounded-full mt-4 overflow-hidden">
                            <motion.div initial={{ width: 0 }} animate={{ width: '33%' }} className="bg-amber-500 h-full rounded-full" />
                         </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                      <div className="lg:col-span-3 minimal-card flex flex-col">
                        <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-white rounded-t-xl sticky top-0">
                          <h3 className="font-bold text-slate-800 text-sm">Recent Semester Results</h3>
                          <button onClick={() => setActiveTab('results')} className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest hover:underline">View History</button>
                        </div>
                        <div className="overflow-x-auto">
                          <table className="w-full text-left">
                            <thead className="bg-slate-50 text-[10px] uppercase font-bold text-slate-500">
                              <tr>
                                <th className="px-5 py-3">Course Code</th>
                                <th className="px-5 py-3">Title</th>
                                <th className="px-5 py-3">Units</th>
                                <th className="px-5 py-3">Grade</th>
                                <th className="px-5 py-3 text-right">GP</th>
                              </tr>
                            </thead>
                            <tbody className="text-[13px] text-slate-700 font-medium">
                              {results.slice(0, 5).map(res => (
                                <tr key={res.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                                  <td className="px-5 py-3 font-mono text-xs">{res.course_code}</td>
                                  <td className="px-5 py-3 truncate max-w-[150px]">{res.title}</td>
                                  <td className="px-5 py-3">{res.units}</td>
                                  <td className="px-5 py-3"><span className="font-bold text-emerald-600">{res.grade}</span></td>
                                  <td className="px-5 py-3 text-right tabular-nums">{res.grade_point.toFixed(1)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        <div className="p-5 mt-auto bg-slate-50/50 border-t border-slate-100">
                          <div className="flex justify-between items-center text-sm">
                            <span className="font-bold text-slate-500 uppercase tracking-widest text-[10px]">Current Semester GPA</span>
                            <span className="font-bold text-slate-900 border-b-2 border-emerald-500 pb-0.5">{formatGPA(results.slice(0, 5))} / 5.00</span>
                          </div>
                        </div>
                      </div>

                      <div className="lg:col-span-2 flex flex-col gap-6">
                        <div className="minimal-card flex-1">
                          <div className="p-5 border-b border-slate-100">
                            <h3 className="font-bold text-slate-800 text-sm">Transcript Tracking</h3>
                          </div>
                          <div className="p-6 space-y-5">
                            {requests.length > 0 ? (
                              requests.slice(0, 3).map((req, i) => (
                                <div key={req.id} className="relative pl-6 border-l-2 border-slate-100 last:border-0 pb-2">
                                  <div className={cn(
                                    "absolute -left-[7px] top-0 w-3 h-3 rounded-full",
                                    req.status === 'Completed' ? "bg-emerald-500" : "bg-blue-500 animate-pulse"
                                  )} />
                                  <p className={cn(
                                    "text-[10px] font-bold uppercase tracking-widest",
                                    req.status === 'Completed' ? "text-emerald-600" : "text-blue-600"
                                  )}>{req.status}</p>
                                  <p className="text-sm font-bold text-slate-800 mt-0.5">{req.destination}</p>
                                  <p className="text-[10px] text-slate-400 font-medium">Requested {new Date(req.request_date).toLocaleDateString()}</p>
                                </div>
                              ))
                            ) : (
                                <p className="text-xs text-slate-400 italic text-center py-4">No active requests found</p>
                            )}
                          </div>
                        </div>
                        
                        <div className="minimal-card bg-emerald-900 p-6 text-white border-0">
                          <h3 className="font-bold text-sm mb-2">New Transcript Request</h3>
                          <p className="text-xs text-emerald-100/70 mb-5 leading-relaxed">
                            Initiate a new request for official academic records for international or local delivery.
                          </p>
                          <button 
                            onClick={() => setRequestModalOpen(true)}
                            className="w-full bg-emerald-500 hover:bg-emerald-400 text-white font-bold py-2.5 rounded-lg text-xs transition active:scale-95"
                          >
                            Start New Application
                          </button>
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {activeTab === 'results' && (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                        <FileText className="h-5 w-5 text-emerald-600" />
                        Academic Transcript History
                      </h2>
                    </div>
                    {[...new Set(results.map(r => r.semester_name))].map(sem => (
                      <div key={sem as string} className="minimal-card overflow-hidden">
                        <div className="px-5 py-3 bg-slate-50 border-b border-slate-100 font-bold text-[10px] text-slate-500 uppercase tracking-widest">{sem as string}</div>
                        <div className="overflow-x-auto">
                          <table className="w-full text-left">
                             <thead>
                                <tr className="border-b border-slate-50 text-[10px] uppercase font-bold text-slate-400">
                                   <th className="px-5 py-2">Course</th>
                                   <th className="px-5 py-2">Units</th>
                                   <th className="px-5 py-2">Grade</th>
                                   <th className="px-5 py-2 text-right">Points</th>
                                </tr>
                             </thead>
                             <tbody className="text-sm font-medium text-slate-700">
                               {results.filter(r => r.semester_name === sem).map(res => (
                                 <tr key={res.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/30">
                                   <td className="px-5 py-3">
                                     <div className="text-sm font-bold text-slate-900">{res.course_code}</div>
                                     <div className="text-[11px] text-slate-500">{res.title}</div>
                                   </td>
                                   <td className="px-5 py-3 text-slate-500">{res.units}</td>
                                   <td className="px-5 py-3 font-bold text-emerald-600">{res.grade}</td>
                                   <td className="px-5 py-3 text-right tabular-nums text-slate-900 font-bold">{res.grade_point.toFixed(1)}</td>
                                 </tr>
                               ))}
                             </tbody>
                          </table>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === 'transcripts' && (
                   <div className="space-y-6">
                    <div className="flex items-center justify-between">
                       <h2 className="text-xl font-bold text-slate-900">Transcript Applications</h2>
                       <button onClick={() => setRequestModalOpen(true)} className="text-xs font-bold text-emerald-600 hover:underline px-4 cursor-pointer">+ New Request</button>
                    </div>
                    <div className="grid grid-cols-1 gap-4">
                      {requests.length === 0 ? (
                        <div className="bg-slate-50 rounded-2xl p-16 text-center text-slate-400 border border-slate-200 border-dashed">
                          No transcript requests found in your history.
                        </div>
                      ) : (
                        requests.map(req => (
                          <div key={req.id} className="minimal-card p-5 flex items-center justify-between group">
                            <div className="space-y-1">
                              <div className="flex items-center gap-3">
                                <span className="font-bold text-slate-900">{req.destination}</span>
                                <span className={cn(
                                  "status-pill",
                                  req.status === 'Pending' ? "bg-amber-100 text-amber-700" :
                                  req.status === 'Processing' ? "bg-blue-100 text-blue-700" :
                                  "bg-emerald-100 text-emerald-700"
                                )}>
                                  {req.status}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-500 font-medium">Requested on {new Date(req.request_date).toLocaleDateString()} • {new Date(req.request_date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                            </div>
                            <div className="text-right">
                              <span className="text-[9px] font-bold text-slate-300 uppercase block mb-1">REFERENCE</span>
                              <span className="font-mono text-xs text-slate-600 font-bold">#TR-{req.id.toString().padStart(5, '0')}</span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                   </div>
                )}

                {activeTab === 'settings' && (
                  <div className="max-w-2xl">
                    <div className="flex items-center gap-2 mb-6">
                       <User className="h-5 w-5 text-emerald-600" />
                       <h2 className="text-xl font-bold text-slate-900">Security Settings</h2>
                    </div>
                    
                    <div className="minimal-card p-8">
                       <h3 className="text-sm font-bold text-slate-900 mb-2">Change Password</h3>
                       <p className="text-xs text-slate-500 mb-6 font-medium">Update your account password to ensure security.</p>
                       
                       <form onSubmit={handlePasswordChange} className="space-y-4">
                          <div className="space-y-1">
                             <label className="text-[10px] font-bold uppercase text-slate-400">Current Password</label>
                             <input 
                              type="password" 
                              required 
                              value={pwdForm.currentPassword}
                              onChange={e => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm focus:ring-2 focus:ring-emerald-500/20 outline-none transition" 
                             />
                          </div>
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-1">
                               <label className="text-[10px] font-bold uppercase text-slate-400">New Password</label>
                               <input 
                                type="password" 
                                required 
                                value={pwdForm.newPassword}
                                onChange={e => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm focus:ring-2 focus:ring-emerald-500/20 outline-none transition" 
                               />
                            </div>
                            <div className="space-y-1">
                               <label className="text-[10px] font-bold uppercase text-slate-400">Confirm New Password</label>
                               <input 
                                type="password" 
                                required 
                                value={pwdForm.confirmPassword}
                                onChange={e => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })}
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm focus:ring-2 focus:ring-emerald-500/20 outline-none transition" 
                               />
                            </div>
                          </div>

                          {msg.text && (
                            <div className={cn(
                              "p-3 rounded-lg text-xs font-bold",
                              msg.type === 'success' ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"
                            )}>
                              {msg.text}
                            </div>
                          )}

                          <button 
                            type="submit" 
                            disabled={pwdLoading}
                            className="bg-emerald-600 text-white font-bold px-8 py-3 rounded-xl hover:bg-emerald-700 transition disabled:opacity-50"
                          >
                            {pwdLoading ? 'Updating...' : 'Update Password'}
                          </button>
                       </form>
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Request Transcript Modal */}
      <AnimatePresence>
        {requestModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setRequestModalOpen(false)}
              className="absolute inset-0 bg-emerald-950/20 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg overflow-hidden rounded-[32px] bg-white p-8 shadow-2xl"
            >
              <button 
                onClick={() => setRequestModalOpen(false)}
                className="absolute right-6 top-6 p-2 text-gray-400 hover:text-gray-900 transition-colors"
              >
                <X className="h-6 w-6" />
              </button>

              <div className="mb-8 flex flex-col items-center gap-4 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-emerald-100 text-emerald-600">
                  <FileText className="h-8 w-8" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-2xl font-bold text-gray-900 tracking-tight">New Transcript Request</h2>
                  <p className="text-sm text-gray-500">Submit your academic details to a target institution.</p>
                </div>
              </div>

              <form onSubmit={handleRequestTranscript} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest text-emerald-800/60 ml-1">Destination Institution</label>
                  <textarea
                    required
                    placeholder="e.g. University of Lagos, School of Postgraduate Studies"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    className="h-32 w-full resize-none rounded-2xl border-none bg-emerald-50/50 p-4 text-sm font-medium outline-none ring-1 ring-emerald-100 focus:ring-2 focus:ring-emerald-500 transition-all placeholder:text-emerald-200"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-2xl bg-emerald-900 py-4 text-sm font-bold text-white transition-all hover:bg-emerald-800 active:scale-95 disabled:opacity-50"
                >
                  {submitting ? <Loader2 className="h-5 w-5 animate-spin mx-auto" /> : 'Confirm & Send Request'}
                </button>
                
                <p className="text-[10px] text-center text-gray-400 px-8">
                  By clicking confirm, you authorize Crescent University to prepare and send your official transcripts to the stated destination.
                </p>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
