import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, 
  FileCheck, 
  Clock, 
  Search, 
  CheckCircle, 
  XCircle, 
  MoreVertical,
  ArrowRight,
  ShieldCheck,
  LayoutGrid,
  ClipboardList,
  LogOut,
  Bell,
  SearchIcon,
  Loader2,
  RefreshCcw,
  Check,
  User,
  Edit2,
  Trash2,
  BookOpen,
  ArrowLeft,
  ExternalLink,
  UserCircle,
  FileText
} from 'lucide-react';
import { cn } from '../lib/utils';
import { useSSE } from '../hooks/useSSE';

interface AdminDashboardProps {
  user: any;
}

export default function AdminDashboard({ user }: AdminDashboardProps) {
  const [stats, setStats] = useState({ students: 0, results: 0, pendingRequests: 0 });
  const [requests, setRequests] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [admins, setAdmins] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [semesters, setSemesters] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'requests' | 'results' | 'users' | 'admins' | 'courses'>('requests');
  const [searchTerm, setSearchTerm] = useState('');
  const [notif, setNotif] = useState<string | null>(null);

  // Modals
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [showResultModal, setShowResultModal] = useState(false);
  const [showCourseModal, setShowCourseModal] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState<string | null>(null);
  const [editingCourse, setEditingCourse] = useState<string | null>(null);
  const [viewingStudentMatric, setViewingStudentMatric] = useState<string | null>(null);
  const [studentResults, setStudentResults] = useState<any[]>([]);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [showTranscriptModal, setShowTranscriptModal] = useState(false);
  const [transcriptData, setTranscriptData] = useState<any>(null);
  const [loadingTranscript, setLoadingTranscript] = useState(false);
  const [showSemesterModal, setShowSemesterModal] = useState(false);
  const [semesterName, setSemesterName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Form states
  const [studentForm, setStudentForm] = useState({ matricNo: '', fullName: '', department: '', level: 100, email: '', password: '' });
  const [adminForm, setAdminForm] = useState({ username: '', name: '', role: 'Records Officer', password: '' });
  const [resultForm, setResultForm] = useState({ matricNo: '', courseCode: '', semesterId: '', score: '' });
  const [courseForm, setCourseForm] = useState({ courseCode: '', title: '', units: 3, department: 'Computer Science', level: 100, semesterId: 1 });

  const fetchAdminData = useCallback(async () => {
    try {
      const endpoints = [
        '/api/admin/dashboard-stats',
        '/api/admin/requests',
        '/api/admin/students',
        '/api/admin/admins',
        '/api/admin/courses',
        '/api/admin/semesters'
      ];

      const responses = await Promise.all(endpoints.map(url => fetch(url)));
      
      const data = await Promise.all(responses.map(async (res) => {
        if (!res.ok) return null;
        try {
          return await res.json();
        } catch (e) {
          console.error('Error parsing JSON from', res.url, e);
          return null;
        }
      }));

      const [statsData, requestsData, studentsData, adminsData, coursesData, semestersData] = data;
      
      if (statsData) setStats(statsData.students !== undefined ? statsData : { students: 0, results: 0, pendingRequests: 0 });
      if (requestsData) setRequests(Array.isArray(requestsData) ? requestsData : []);
      if (studentsData) setStudents(Array.isArray(studentsData) ? studentsData : []);
      if (adminsData) setAdmins(Array.isArray(adminsData) ? adminsData : []);
      if (coursesData) setCourses(Array.isArray(coursesData) ? coursesData : []);
      if (semestersData) setSemesters(Array.isArray(semestersData) ? semestersData : []);

    } catch (err) {
      console.error('fetchAdminData error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAdminData();
  }, [fetchAdminData]);

  // SSE for real-time new requests
  useSSE((data) => {
    if (data.type === 'NEW_REQUEST') {
      fetchAdminData();
      setNotif('New Transcript Request Received');
      setTimeout(() => setNotif(null), 5000);
    }
  });

  useEffect(() => {
    const fetchResults = async () => {
      if (resultForm.matricNo.length > 5) { // Simple check for valid-ish matric
        try {
          const res = await fetch(`/api/admin/students/${resultForm.matricNo}/results`);
          if (res.ok) {
            const data = await res.json();
            setStudentResults(data);
          }
        } catch (e) { console.error(e); }
      }
    };
    fetchResults();
  }, [resultForm.matricNo]);

  const handleUpdateStatus = async (id: number, status: string) => {
    await fetch(`/api/admin/requests/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    fetchAdminData();
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentForm.matricNo || !studentForm.fullName || !studentForm.email) {
      setNotif('Please fill in all required fields');
      setTimeout(() => setNotif(null), 5000);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(studentForm),
      });
      
      let data;
      try {
        data = await res.json();
      } catch (e) {
        throw new Error('Failed to parse server response');
      }

      if (res.ok) {
        setNotif('Student registered successfully: ' + studentForm.matricNo);
        setShowStudentModal(false);
        setStudentForm({ matricNo: '', fullName: '', department: '', level: 100, email: '', password: '' });
        fetchAdminData();
      } else {
        setNotif(data.message || 'Failed to register student');
      }
    } catch (error: any) {
      console.error('Registration error:', error);
      setNotif('Error: ' + error.message);
    } finally {
      setSubmitting(false);
      setTimeout(() => setNotif(null), 5000);
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const url = editingAdmin ? `/api/admin/admins/${editingAdmin}` : '/api/admin/admins';
    const method = editingAdmin ? 'PATCH' : 'POST';
    
    // Don't send password if empty on edit
    const body = { ...adminForm };
    if (editingAdmin && !body.password) {
      delete (body as any).password;
    }

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (res.ok) {
        setNotif(editingAdmin ? 'Admin updated successfully' : 'Admin added successfully');
        setShowAdminModal(false);
        setEditingAdmin(null);
        setAdminForm({ username: '', name: '', role: 'Records Officer', password: '' });
        fetchAdminData();
      } else {
        alert(data.message || 'Failed to update admin');
      }
    } catch (error) {
      console.error(error);
      alert('A network error occurred. Please try again.');
    } finally {
      setSubmitting(false);
      setTimeout(() => setNotif(null), 5000);
    }
  };

  const handleDeleteAdmin = async (username: string) => {
    if (username === user.id) {
       alert('You cannot delete your own account');
       return;
    }
    if (!confirm(`Are you sure you want to delete admin "${username}"?`)) return;
    
    const res = await fetch(`/api/admin/admins/${username}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setNotif('Admin user deleted successfully');
      fetchAdminData();
    } else {
      const data = await res.json();
      alert(data.message);
    }
  };

  const handleViewProfile = async (matricNo: string) => {
    setLoadingProfile(true);
    setViewingStudentMatric(matricNo);
    try {
        const res = await fetch(`/api/admin/students/${matricNo}/results`);
        if (!res.ok) throw new Error('Failed to fetch results');
        const data = await res.json();
        setStudentResults(data);
    } catch (err) {
        console.error('Error viewing profile:', err);
        setStudentResults([]);
    } finally {
        setLoadingProfile(false);
    }
  };

  const handleUploadResult = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/results', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...resultForm, score: Number(resultForm.score) }),
    });
    if (res.ok) {
      setNotif('Result uploaded successfully');
      setShowResultModal(false);
      setResultForm({ matricNo: '', courseCode: '', semesterId: '', score: '' });
      fetchAdminData();
    } else {
      const data = await res.json();
      alert(data.message);
    }
  };

  const handleAddCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editingCourse ? `/api/admin/courses/${editingCourse}` : '/api/admin/courses';
    const method = editingCourse ? 'PATCH' : 'POST';
    
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(courseForm),
    });
    if (res.ok) {
      setNotif(editingCourse ? 'Course updated successfully' : 'Course registered successfully');
      setTimeout(() => setNotif(null), 5000);
      setShowCourseModal(false);
      setEditingCourse(null);
      setCourseForm({ courseCode: '', title: '', units: 3, department: 'Computer Science', level: 100, semesterId: 1 });
      fetchAdminData();
    } else {
      const data = await res.json();
      alert(data.message);
    }
  };

  const handleDeleteCourse = async (code: string) => {
    if (!confirm(`Are you sure you want to delete course ${code}?`)) return;
    const res = await fetch(`/api/admin/courses/${code}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setNotif('Course deleted successfully');
      fetchAdminData();
    } else {
      const data = await res.json();
      alert(data.message);
    }
  };

  const handleAddSemester = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/semesters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: semesterName }),
      });
      if (res.ok) {
        setNotif('Semester added successfully');
        setShowSemesterModal(false);
        setSemesterName('');
        fetchAdminData();
      } else {
        const data = await res.json().catch(() => ({ message: 'Failed to add semester' }));
        alert(data.message);
      }
    } catch (err) {
      console.error('Error adding semester:', err);
      alert('Network error occurred');
    }
  };

  const handlePreviewTranscript = async (matricNo: string) => {
    setLoadingTranscript(true);
    setShowTranscriptModal(true);
    try {
      const res = await fetch(`/api/admin/transcript-preview/${matricNo}`);
      if (!res.ok) throw new Error('Failed to preview transcript');
      const data = await res.json();
      setTranscriptData(data);
    } catch (err) {
      console.error('Error previewing transcript:', err);
      setTranscriptData(null);
      alert('Failed to load transcript preview');
    } finally {
      setLoadingTranscript(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/login';
  };

  const filteredRequests = Array.isArray(requests) ? requests.filter(r => 
    r.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    r.matric_no?.toLowerCase().includes(searchTerm.toLowerCase())
  ) : [];

  const filteredStudents = Array.isArray(students) ? students.filter(s => 
    s.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    s.matric_no?.toLowerCase().includes(searchTerm.toLowerCase())
  ) : [];

  const currentStudent = students.find(s => s.matric_no === viewingStudentMatric);
  const missingCourses = courses.filter(c => 
    c.department === currentStudent?.department && 
    c.level === currentStudent?.level &&
    !studentResults.find(r => r.course_code === c.course_code)
  );

  return (
    <div className="flex min-h-screen bg-[#F4F5F7] font-sans">
      {/* Admin Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 p-6 flex flex-col hidden lg:flex">
        <div className="mb-10 flex items-center gap-3 px-2">
          <div className="h-10 w-10 bg-emerald-700 rounded-lg flex items-center justify-center text-white font-bold text-xl ring-4 ring-emerald-500/10">
            C
          </div>
          <div className="flex flex-col leading-tight">
             <span className="font-bold text-sm text-slate-900 tracking-tight">ADMIN PANEL</span>
             <span className="text-[10px] text-emerald-600 font-bold uppercase tracking-widest leading-none mt-0.5">Records System</span>
          </div>
        </div>

        <nav className="flex-1 space-y-1">
          <button 
            onClick={() => setActiveTab('requests')}
            className={cn("nav-link w-full", activeTab === 'requests' ? "bg-emerald-600 text-white shadow-sm" : "bg-transparent text-slate-500 hover:bg-slate-50 hover:text-slate-900")}
          >
            <Clock size={18} /> Request Queue
          </button>
          <button 
            onClick={() => setActiveTab('results')}
            className={cn("nav-link w-full", activeTab === 'results' ? "bg-emerald-600 text-white shadow-sm" : "bg-transparent text-slate-500 hover:bg-slate-50 hover:text-slate-900")}
          >
            <FileCheck size={18} /> Result Upload
          </button>
          <button 
             onClick={() => setActiveTab('users')}
             className={cn("nav-link w-full", activeTab === 'users' ? "bg-emerald-600 text-white shadow-sm" : "bg-transparent text-slate-500 hover:bg-slate-50 hover:text-slate-900")}
          >
            <Users size={18} /> Student List
          </button>
          <button 
             onClick={() => setActiveTab('admins')}
             className={cn("nav-link w-full", activeTab === 'admins' ? "bg-emerald-600 text-white shadow-sm" : "bg-transparent text-slate-500 hover:bg-slate-50 hover:text-slate-900")}
          >
            <ShieldCheck size={18} /> User Management
          </button>
          <button 
             onClick={() => setActiveTab('courses')}
             className={cn("nav-link w-full", activeTab === 'courses' ? "bg-emerald-600 text-white shadow-sm" : "bg-transparent text-slate-500 hover:bg-slate-50 hover:text-slate-900")}
          >
            <BookOpen size={18} /> Course Catalog
          </button>
        </nav>

        <div className="mt-auto px-2">
           <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
              <div className="h-8 w-8 flex items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 font-bold text-[10px] uppercase">
                {user.name.split(' ').map((n: string) => n[0]).join('')}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-bold text-slate-900 truncate">{user.name}</span>
                <span className="text-[9px] text-slate-400 uppercase tracking-wider font-bold">Manager</span>
              </div>
           </div>
           <button 
            onClick={handleLogout}
            className="mt-4 flex w-full items-center gap-2 px-2 text-[10px] font-bold text-red-500 uppercase tracking-widest hover:text-red-600 transition-colors"
           >
             <LogOut size={14} /> Log Out
           </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 overflow-y-auto bg-page-bg">
        <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-slate-200 px-8 py-5 flex justify-between items-center">
           <div className="flex flex-col">
              <h1 className="text-xl font-bold text-slate-900">
                {activeTab === 'requests' && 'Transcript Processing'}
                {activeTab === 'results' && 'Academic Result Entry'}
                {activeTab === 'users' && 'Student Directory'}
                {activeTab === 'admins' && 'System Administrators'}
                {activeTab === 'courses' && 'Curriculum Management'}
              </h1>
              <p className="text-[11px] text-slate-500 font-medium">Monitoring school-wide record dissemination.</p>
           </div>
           
           <div className="flex items-center gap-4">
              <div className="relative hidden md:block">
                 <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                   <Search size={14} />
                 </div>
                 <input 
                    type="text" 
                    placeholder="Search by name or ID..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="bg-slate-100 border border-slate-200 rounded-full py-2 pl-10 pr-4 text-[12px] w-64 outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all font-medium"
                 />
              </div>
              <div className="h-8 w-[1px] bg-slate-200 mx-2 hidden md:block" />
              <button className="p-2 text-slate-400 hover:text-slate-900 transition-colors relative">
                <Bell size={20} />
                {notif && <span className="absolute top-2 right-2 w-2 h-2 bg-emerald-500 rounded-full border-2 border-white ring-1 ring-emerald-500/50" />}
              </button>
           </div>
        </header>

        <AnimatePresence>
           {notif && (
             <motion.div 
               initial={{ opacity: 0, y: -20, x: '-50%' }}
               animate={{ opacity: 1, y: 0, x: '-50%' }}
               exit={{ opacity: 0, y: -20, x: '-50%' }}
               className="fixed top-24 left-1/2 z-[200] bg-slate-900 text-white px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-4 border border-slate-800 min-w-[320px] justify-between"
             >
               <div className="flex items-center gap-3">
                  <div className="h-2 w-2 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                  <p className="text-[11px] font-bold uppercase tracking-widest leading-none">{notif}</p>
               </div>
               <button onClick={() => setNotif(null)} className="text-slate-500 hover:text-white transition-colors">
                 <XCircle size={18} />
               </button>
             </motion.div>
           )}
        </AnimatePresence>

        <div className="p-8 max-w-6xl mx-auto space-y-8">
          <AnimatePresence mode="wait">
            {viewingStudentMatric ? (
              <motion.div 
                key="student-profile"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-8"
              >
                {/* Profile Header */}
                <div className="flex items-start justify-between">
                   <div className="flex items-center gap-4">
                      <button 
                        onClick={() => setViewingStudentMatric(null)}
                        className="p-2 text-slate-400 hover:text-slate-900 transition-colors"
                      >
                         <ArrowLeft size={24} />
                      </button>
                      <div className="flex items-center gap-4">
                         <div className="h-16 w-16 rounded-2xl bg-emerald-100 flex items-center justify-center text-emerald-600">
                            <UserCircle size={40} />
                         </div>
                         <div className="flex flex-col">
                            <h2 className="text-2xl font-bold text-slate-900">
                                {currentStudent?.full_name}
                            </h2>
                            <p className="text-sm text-slate-500 font-medium font-mono">
                                {viewingStudentMatric} • {currentStudent?.department}
                            </p>
                         </div>
                      </div>
                   </div>
                   <div className="flex gap-2">
                       <button 
                         onClick={() => handlePreviewTranscript(viewingStudentMatric!)}
                         className="bg-white border border-slate-200 text-slate-600 px-4 py-2 rounded-xl text-[11px] font-bold uppercase tracking-widest hover:bg-slate-50 transition flex items-center gap-2"
                       >
                         <FileText size={14} />
                         Preview Transcript
                       </button>
                       <button 
                         onClick={() => { 
                           setResultForm(f => ({ ...f, matricNo: viewingStudentMatric! })); 
                           setActiveTab('results'); 
                           setShowResultModal(true); 
                         }}
                         className="bg-emerald-600 text-white px-4 py-2 rounded-xl text-[11px] font-bold uppercase tracking-widest hover:bg-emerald-700 transition"
                       >
                         Post Result
                       </button>
                   </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                   {/* Left Col: Result History */}
                   <div className="lg:col-span-2 space-y-6">
                      <div className="minimal-card p-6">
                         <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest mb-6 flex items-center gap-2">
                            <BookOpen size={16} className="text-emerald-600" />
                            Academic Performance
                         </h3>
                         {loadingProfile ? (
                            <div className="py-12 flex justify-center"><Loader2 className="animate-spin text-slate-300" /></div>
                         ) : studentResults.length === 0 ? (
                            <div className="py-12 text-center text-slate-400 text-xs italic">No results processed for this student.</div>
                         ) : (
                            <div className="space-y-4">
                               {Array.from(new Set(studentResults.map(r => r.semester_name))).map(semName => (
                                  <div key={semName} className="space-y-3">
                                     <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter bg-slate-50 p-2 rounded-md">{semName}</h4>
                                     <div className="space-y-2">
                                        {studentResults.filter(r => r.semester_name === semName).map(r => (
                                           <div key={r.course_code} className="flex items-center justify-between p-3 border border-slate-100 rounded-xl">
                                              <div className="flex flex-col">
                                                 <span className="text-xs font-bold text-slate-900">{r.course_title}</span>
                                                 <span className="text-[10px] text-slate-400 font-mono italic">{r.course_code} • {r.units} Units</span>
                                              </div>
                                              <div className="flex items-center gap-4">
                                                 <div className="flex flex-col items-end">
                                                    <span className="text-xs font-bold text-slate-900">{r.score}</span>
                                                    <span className="text-[10px] text-slate-400 uppercase font-bold">Score</span>
                                                 </div>
                                                 <div className="h-8 w-[1px] bg-slate-100" />
                                                 <div className="flex flex-col items-center min-w-[32px]">
                                                    <span className="text-lg font-black text-emerald-600 leading-none">{r.grade}</span>
                                                    <span className="text-[8px] text-slate-400 uppercase font-bold">Grade</span>
                                                 </div>
                                              </div>
                                           </div>
                                        ))}
                                     </div>
                                  </div>
                               ))}
                            </div>
                         )}
                      </div>

                      {missingCourses.length > 0 && (
                         <div className="minimal-card p-6 bg-emerald-50 border-emerald-100 border-dashed">
                            <h3 className="text-sm font-bold text-emerald-900 uppercase tracking-widest mb-4 flex items-center gap-2">
                               <FileCheck size={16} className="text-emerald-600" />
                               Missing Course Records
                            </h3>
                            <p className="text-[11px] text-emerald-700/70 mb-6 font-medium leading-relaxed">
                               The following courses in the <b>{currentStudent?.level}L {currentStudent?.department}</b> curriculum do not have results registered yet.
                            </p>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                               {missingCourses.map(c => (
                                  <div key={c.course_code} className="bg-white p-4 rounded-2xl border border-emerald-100 shadow-sm flex flex-col justify-between">
                                     <div>
                                        <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">{c.course_code}</span>
                                        <h4 className="text-xs font-bold text-slate-900 mt-1 line-clamp-1">{c.title}</h4>
                                        <p className="text-[10px] text-slate-400 font-medium mt-0.5">{c.units} Units • {c.semester_name}</p>
                                     </div>
                                     <button 
                                        onClick={() => {
                                           setResultForm({
                                              matricNo: viewingStudentMatric!,
                                              courseCode: c.course_code,
                                              semesterId: String(c.semester_id),
                                              score: ''
                                           });
                                           setShowResultModal(true);
                                        }}
                                        className="mt-4 w-full bg-emerald-100 text-emerald-700 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-600 hover:text-white transition-all shadow-sm"
                                     >
                                        Add Result
                                     </button>
                                  </div>
                               ))}
                            </div>
                         </div>
                      )}
                   </div>

                   {/* Right Col: Request History & Profile Details */}
                   <div className="space-y-6">
                      <div className="minimal-card p-6">
                         <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest mb-6 flex items-center gap-2">
                            <Clock size={16} className="text-emerald-600" />
                            Request History
                         </h3>
                         <div className="space-y-3">
                            {requests.filter(r => r.matric_no === viewingStudentMatric).map(req => (
                               <div key={req.id} className="p-4 border border-slate-100 rounded-xl space-y-2">
                                  <div className="flex justify-between items-start">
                                     <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{req.type}</span>
                                     <span className={cn(
                                       "px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-tighter",
                                       req.status === 'Completed' ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                                     )}>{req.status}</span>
                                  </div>
                                  <p className="text-xs text-slate-700 font-medium leading-relaxed truncate">{req.destination}</p>
                                  <p className="text-[9px] text-slate-400 font-medium uppercase tracking-wider">Requested: {new Date(req.created_at).toLocaleDateString()}</p>
                               </div>
                            ))}
                            {requests.filter(r => r.matric_no === viewingStudentMatric).length === 0 && (
                               <p className="text-center text-slate-400 text-[10px] italic py-4">No recent transcript requests.</p>
                            )}
                         </div>
                      </div>

                      <div className="minimal-card p-6 bg-slate-900 text-white border-none shadow-xl">
                         <h3 className="text-[10px] font-bold text-emerald-400 uppercase tracking-[0.2em] mb-6">Contact Information</h3>
                         <div className="space-y-4">
                            <div className="space-y-1">
                               <p className="text-[9px] text-slate-500 font-bold uppercase">Email Address</p>
                               <p className="text-sm font-medium">{currentStudent?.email || 'Not provided'}</p>
                            </div>
                            <div className="space-y-1">
                               <p className="text-[9px] text-slate-500 font-bold uppercase">Department</p>
                               <p className="text-sm font-medium">{currentStudent?.department}</p>
                            </div>
                            <div className="space-y-1">
                               <p className="text-[9px] text-slate-500 font-bold uppercase">Current Level</p>
                               <p className="text-sm font-medium">{currentStudent?.level} Level</p>
                            </div>
                         </div>
                      </div>
                   </div>
                </div>
              </motion.div>
            ) : (
              <motion.div 
                key="main-dashboard"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="space-y-8"
              >
                {/* Stats Bar */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                   <div className="minimal-card p-6 flex flex-col justify-between">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Enrolled Students</p>
                      <div className="flex items-baseline justify-between mt-4">
                         <span className="text-4xl font-bold text-slate-900">{stats.students}</span>
                         <div className="text-slate-100"><Users size={32} /></div>
                      </div>
                   </div>

                   <div className="minimal-card p-6 flex flex-col justify-between">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Pending Requests</p>
                      <div className="flex items-baseline justify-between mt-4">
                         <span className="text-4xl font-bold text-emerald-600">{stats.pendingRequests}</span>
                         <div className="text-emerald-50"><Clock size={32} /></div>
                      </div>
                   </div>

                   <div className="minimal-card p-6 flex flex-col justify-between">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Processed Results</p>
                      <div className="flex items-baseline justify-between mt-4">
                         <span className="text-4xl font-bold text-slate-900">{stats.results}</span>
                         <div className="text-slate-100"><FileCheck size={32} /></div>
                      </div>
                   </div>
                </div>

          <div className="space-y-4">
            {activeTab === 'requests' && (
              <>
                <div className="flex items-center justify-between px-2">
                  <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2 uppercase tracking-wider">
                      <ClipboardList className="h-4 w-4 text-emerald-600" />
                      Live Request Queue
                  </h2>
                  <div className="flex items-center gap-2">
                      <button onClick={fetchAdminData} className="p-2 text-slate-400 hover:text-emerald-600 transition-colors"><RefreshCcw size={14} /></button>
                  </div>
                </div>

                <div className="minimal-card overflow-hidden">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 border-b border-slate-100">
                        <tr>
                          <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">Student Info</th>
                          <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">Destination</th>
                          <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">Status</th>
                          <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        <AnimatePresence>
                          {filteredRequests.map((req) => (
                            <motion.tr 
                              key={req.id}
                              layout
                              className="hover:bg-slate-50/50 transition-colors"
                            >
                              <td className="px-6 py-4">
                                <div className="flex flex-col">
                                  <span className="text-sm font-bold text-slate-900">{req.full_name}</span>
                                  <span className="text-[10px] text-slate-400 font-mono font-bold tracking-tighter">{req.matric_no}</span>
                                </div>
                              </td>
                              <td className="px-6 py-4">
                                <span className="text-xs text-slate-600 font-medium truncate max-w-[200px] block leading-relaxed">{req.destination}</span>
                              </td>
                              <td className="px-6 py-4">
                                <span className={cn(
                                  "status-pill",
                                  req.status === 'Pending' ? "bg-amber-100 text-amber-600" :
                                  req.status === 'Processing' ? "bg-blue-100 text-blue-600" :
                                  "bg-emerald-100 text-emerald-700"
                                )}>
                                  {req.status}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-right">
                                <div className="flex items-center justify-end gap-1.5">
                                    {req.status === 'Pending' && (
                                      <button onClick={() => handleUpdateStatus(req.id, 'Processing')} className="p-2 bg-emerald-50 text-emerald-600 rounded-lg hover:bg-emerald-600 hover:text-white transition-all shadow-sm">
                                        <Check size={14} />
                                      </button>
                                    )}
                                    {req.status === 'Processing' && (
                                      <button onClick={() => handleUpdateStatus(req.id, 'Completed')} className="p-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-600 hover:text-white transition-all shadow-sm">
                                        <CheckCircle size={14} />
                                      </button>
                                    )}
                                    <button 
                                      onClick={() => handlePreviewTranscript(req.matric_no)}
                                      className="p-2 bg-slate-50 text-slate-500 rounded-lg hover:bg-slate-900 hover:text-white transition-all shadow-sm flex items-center gap-1.5 text-[10px] font-bold uppercase px-3"
                                    >
                                      <FileText size={12} />
                                      Preview
                                    </button>
                                    <button className="p-2 text-slate-300 hover:text-slate-900 transition-colors">
                                      <MoreVertical size={14} />
                                    </button>
                                </div>
                              </td>
                            </motion.tr>
                          ))}
                        </AnimatePresence>
                      </tbody>
                    </table>
                </div>
              </>
            )}

            {activeTab === 'results' && (
              <>
                 <div className="flex items-center justify-between px-2">
                  <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2 uppercase tracking-wider">
                      <FileCheck className="h-4 w-4 text-emerald-600" />
                      Result Management
                  </h2>
                  <button 
                    onClick={() => setShowResultModal(true)}
                    className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-[11px] font-bold uppercase tracking-widest hover:bg-emerald-700 transition"
                  >
                    Upload New Result
                  </button>
                </div>
                <div className="minimal-card p-12 text-center text-slate-400 border-dashed">
                   <p className="text-sm">Select a student from the directory or use the button above to manually upload a single result.</p>
                </div>
              </>
            )}

            {activeTab === 'users' && (
              <>
                <div className="flex items-center justify-between px-2">
                  <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2 uppercase tracking-wider">
                      <Users className="h-4 w-4 text-emerald-600" />
                      Student Management
                  </h2>
                  <button 
                    onClick={() => setShowStudentModal(true)}
                    className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-[11px] font-bold uppercase tracking-widest hover:bg-emerald-700 transition"
                  >
                    Register New Student
                  </button>
                </div>
                <div className="minimal-card overflow-hidden">
                   <table className="w-full text-left">
                      <thead className="bg-slate-50 border-b border-slate-100">
                        <tr>
                          <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">Student Name</th>
                          <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">Department</th>
                          <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                         {filteredStudents.map(s => (
                           <tr key={s.matric_no} className="hover:bg-slate-50/50">
                              <td className="px-6 py-4">
                                 <div className="flex flex-col">
                                    <span className="text-sm font-bold text-slate-900">{s.full_name}</span>
                                    <span className="text-[10px] text-slate-400 font-mono">{s.matric_no}</span>
                                 </div>
                              </td>
                              <td className="px-6 py-4 text-xs text-slate-600">{s.department} (Level {s.level})</td>
                              <td className="px-6 py-4 text-right">
                                 <div className="flex items-center justify-end gap-3">
                                    <button 
                                      onClick={() => handleViewProfile(s.matric_no)}
                                      className="text-[10px] font-bold text-slate-400 uppercase tracking-widest hover:text-emerald-600 transition-colors flex items-center gap-1"
                                    >
                                       <ExternalLink size={12} /> Profile
                                    </button>
                                    <button 
                                      onClick={() => handlePreviewTranscript(s.matric_no)}
                                      className="text-[10px] font-bold text-slate-500 uppercase tracking-widest hover:text-slate-900 transition-colors flex items-center gap-1"
                                    >
                                       <FileText size={12} /> Transcript
                                    </button>
                                    <button 
                                      onClick={() => { setResultForm(f => ({ ...f, matricNo: s.matric_no })); setActiveTab('results'); setShowResultModal(true); }}
                                      className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest hover:underline"
                                    >
                                       Add Result
                                    </button>
                                 </div>
                              </td>
                           </tr>
                         ))}
                      </tbody>
                   </table>
                </div>
              </>
            )}

            {activeTab === 'admins' && (
              <>
                 <div className="flex items-center justify-between px-2">
                  <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2 uppercase tracking-wider">
                      <ShieldCheck className="h-4 w-4 text-emerald-600" />
                      Administrator Management
                  </h2>
                  <button 
                    onClick={() => {
                        setEditingAdmin(null);
                        setAdminForm({ username: '', name: '', role: 'Records Officer', password: '' });
                        setShowAdminModal(true);
                    }}
                    className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-[11px] font-bold uppercase tracking-widest hover:bg-emerald-700 transition"
                  >
                    Add Admin User
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                   {admins.map(a => (
                     <div key={a.username} className="minimal-card p-5 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                           <div className="h-10 w-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                              <User size={20} />
                           </div>
                           <div className="flex flex-col">
                              <span className="text-sm font-bold text-slate-900">{a.name}</span>
                              <span className="text-[10px] text-emerald-600 font-bold uppercase">{a.role}</span>
                           </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <div className="text-[10px] text-slate-300 font-bold uppercase">@{a.username}</div>
                            <div className="flex items-center gap-1">
                                <button 
                                    onClick={() => {
                                        setEditingAdmin(a.username);
                                        setAdminForm({ username: a.username, name: a.name, role: a.role, password: '' });
                                        setShowAdminModal(true);
                                    }}
                                    className="p-2 text-slate-400 hover:text-emerald-600 transition-colors"
                                >
                                    <Edit2 size={14} />
                                </button>
                                {user.id !== a.username && (
                                    <button 
                                        onClick={() => handleDeleteAdmin(a.username)}
                                        className="p-2 text-slate-400 hover:text-red-600 transition-colors"
                                    >
                                        <Trash2 size={14} />
                                    </button>
                                )}
                            </div>
                        </div>
                     </div>
                   ))}
                </div>
              </>
            )}

            {activeTab === 'courses' && (
              <>
                <div className="flex items-center justify-between px-2">
                  <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2 uppercase tracking-wider">
                      <BookOpen className="h-4 w-4 text-emerald-600" />
                      Academic Course Catalog
                  </h2>
                  <div className="flex items-center gap-2">
                      <button 
                        onClick={() => setShowSemesterModal(true)}
                        className="bg-white border border-slate-200 text-slate-600 px-4 py-2 rounded-lg text-[11px] font-bold uppercase tracking-widest hover:bg-slate-50 transition"
                      >
                        Add Semester
                      </button>
                      <button 
                        onClick={() => {
                            setEditingCourse(null);
                            setCourseForm({ courseCode: '', title: '', units: 3, department: 'Computer Science', level: 100, semesterId: 1 });
                            setShowCourseModal(true);
                        }}
                        className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-[11px] font-bold uppercase tracking-widest hover:bg-emerald-700 transition"
                      >
                        Add Module
                      </button>
                  </div>
                </div>
                <div className="minimal-card overflow-hidden">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 border-b border-slate-100">
                        <tr>
                          <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">Title & Code</th>
                          <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">Classification</th>
                          <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">Semester</th>
                          <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {courses.filter(c => 
                            c.title?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                            c.course_code?.toLowerCase().includes(searchTerm.toLowerCase())
                        ).map((c) => (
                          <tr key={c.course_code} className="hover:bg-slate-50/50 transition-colors">
                            <td className="px-6 py-4">
                              <div className="flex flex-col">
                                <span className="text-sm font-bold text-slate-900">{c.title}</span>
                                <span className="text-[10px] text-emerald-600 font-mono font-bold tracking-tight">{c.course_code} • {c.units} Units</span>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                                <div className="flex flex-col">
                                    <span className="text-xs text-slate-600 font-medium">{c.department}</span>
                                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest leading-none mt-1">Level {c.level}</span>
                                </div>
                            </td>
                            <td className="px-6 py-4">
                                <span className="text-xs text-slate-500 font-medium">{c.semester_name}</span>
                            </td>
                            <td className="px-6 py-4 text-right">
                                <div className="flex items-center justify-end gap-1.5">
                                    <button 
                                        onClick={() => {
                                            setEditingCourse(c.course_code);
                                            setCourseForm({ 
                                                courseCode: c.course_code, 
                                                title: c.title, 
                                                units: c.units, 
                                                department: c.department, 
                                                level: c.level, 
                                                semesterId: c.semester_id 
                                            });
                                            setShowCourseModal(true);
                                        }}
                                        className="p-1.5 text-slate-400 hover:text-emerald-600 transition-colors"
                                    >
                                        <Edit2 size={13} />
                                    </button>
                                    <button 
                                        onClick={() => handleDeleteCourse(c.course_code)}
                                        className="p-1.5 text-slate-400 hover:text-red-500 transition-colors"
                                    >
                                        <Trash2 size={13} />
                                    </button>
                                </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                </div>
              </>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  </div>
</main>

      {/* Modals */}
      <AnimatePresence>
        {showStudentModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/20 backdrop-blur-sm">
             <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-white rounded-3xl p-8 w-full max-w-md shadow-2xl relative">
                <button onClick={() => setShowStudentModal(false)} className="absolute right-6 top-6 text-slate-300 hover:text-slate-900"><XCircle size={24} /></button>
                <h3 className="text-xl font-bold text-slate-900 mb-1">Register Student</h3>
                <p className="text-xs text-slate-500 mb-6">Create a new student record for the university.</p>
                <form onSubmit={handleAddStudent} className="space-y-4">
                   <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-slate-400">Matric No</label>
                        <input required placeholder="S120203420" className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm uppercase font-mono" value={studentForm.matricNo} onChange={e => setStudentForm({ ...studentForm, matricNo: e.target.value.toUpperCase().trim() })} />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-slate-400">Level</label>
                        <select className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm" value={studentForm.level} onChange={e => setStudentForm({ ...studentForm, level: Number(e.target.value) })}>
                           <option value={100}>100</option>
                           <option value={200}>200</option>
                           <option value={300}>300</option>
                           <option value={400}>400</option>
                           <option value={500}>500</option>
                        </select>
                      </div>
                   </div>
                   <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Full Name</label>
                      <input required placeholder="Usman Mubarak" className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm" value={studentForm.fullName} onChange={e => setStudentForm({ ...studentForm, fullName: e.target.value })} />
                   </div>
                   <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Department</label>
                      <input required placeholder="Computer Science" className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm" value={studentForm.department} onChange={e => setStudentForm({ ...studentForm, department: e.target.value })} />
                   </div>
                   <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Email Address</label>
                      <input required type="email" placeholder="student@example.com" className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm" value={studentForm.email} onChange={e => setStudentForm({ ...studentForm, email: e.target.value })} />
                   </div>
                   <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Initial Password</label>
                      <input required type="text" placeholder="e.g. Password123" className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm" value={studentForm.password} onChange={e => setStudentForm({ ...studentForm, password: e.target.value })} />
                   </div>
                   <button type="submit" className="w-full bg-emerald-600 text-white font-bold py-3 rounded-xl hover:bg-emerald-700 transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
                       {submitting ? (
                         <>
                           <Loader2 size={16} className="animate-spin" />
                           Processing...
                         </>
                       ) : 'Confirm Registration'}
                    </button>
                </form>
             </motion.div>
          </div>
        )}

        {showAdminModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/20 backdrop-blur-sm">
             <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-white rounded-3xl p-8 w-full max-w-md shadow-2xl relative">
                <button onClick={() => setShowAdminModal(false)} className="absolute right-6 top-6 text-slate-300 hover:text-slate-900"><XCircle size={24} /></button>
                <h3 className="text-xl font-bold text-slate-900 mb-1">{editingAdmin ? 'Edit Admin User' : 'Add Admin User'}</h3>
                <p className="text-xs text-slate-500 mb-6">{editingAdmin ? 'Update administrative access for system staff.' : 'Grant administrative access to system staff.'}</p>
                <form onSubmit={handleAddAdmin} className="space-y-4">
                   <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Full Name</label>
                      <input required placeholder="Admin Name" className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm" value={adminForm.name} onChange={e => setAdminForm({ ...adminForm, name: e.target.value })} />
                   </div>
                   <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Username</label>
                      <input required disabled={!!editingAdmin} placeholder="records_officer" className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm disabled:opacity-50" value={adminForm.username} onChange={e => setAdminForm({ ...adminForm, username: e.target.value })} />
                   </div>
                   <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Role</label>
                      <select className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm" value={adminForm.role} onChange={e => setAdminForm({ ...adminForm, role: e.target.value })}>
                         <option value="Records Officer">Records Officer</option>
                         <option value="System Administrator">System Administrator</option>
                         <option value="Registrar">Registrar</option>
                      </select>
                   </div>
                   <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Access Password {editingAdmin && '(Leave blank to keep current)'}</label>
                      <input required={!editingAdmin} type="password" placeholder="••••••••" className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm" value={adminForm.password} onChange={e => setAdminForm({ ...adminForm, password: e.target.value })} />
                   </div>
                   <button type="submit" className="w-full bg-emerald-600 text-white font-bold py-3 rounded-xl hover:bg-emerald-700 transition">
                       {editingAdmin ? 'Update Account' : 'Create Admin Account'}
                   </button>
                </form>
             </motion.div>
          </div>
        )}

        {showResultModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/20 backdrop-blur-sm">
             <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-white rounded-3xl p-8 w-full max-w-md shadow-2xl relative">
                <button onClick={() => setShowResultModal(false)} className="absolute right-6 top-6 text-slate-300 hover:text-slate-900"><XCircle size={24} /></button>
                <h3 className="text-xl font-bold text-slate-900 mb-1">Academic Result Entry</h3>
                <p className="text-xs text-slate-500 mb-6">Enter official scores for student records.</p>
                <form onSubmit={handleUploadResult} className="space-y-4">
                   <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Matric Number</label>
                      <input required placeholder="S120203420" className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-mono" value={resultForm.matricNo} onChange={e => setResultForm({ ...resultForm, matricNo: e.target.value })} />
                   </div>
                   <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-slate-400">Course Code</label>
                        <select 
                          required 
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm" 
                          value={resultForm.courseCode} 
                          onChange={e => {
                            const code = e.target.value;
                            const course = courses.find(c => c.course_code === code);
                            setResultForm({ 
                              ...resultForm, 
                              courseCode: code, 
                              semesterId: course ? String(course.semester_id) : '' 
                            });
                          }}
                        >
                           <option value="">Select Course</option>
                           {courses.filter(c => !studentResults.some(r => r.course_code === c.course_code)).map(c => <option key={c.course_code} value={c.course_code}>{c.course_code} - {c.title}</option>)}
                           {studentResults.length > 0 && <option disabled>──────────</option>}
                           {studentResults.map(r => (
                              <option key={r.course_code} value={r.course_code} disabled>
                                 {r.course_code} - {r.course_title} (Already Recorded)
                              </option>
                           ))}
                        </select>
                      </div>
                       <div className="space-y-1">
                         <label className="text-[10px] font-bold uppercase text-slate-400">Semester</label>
                         <select required className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm" value={resultForm.semesterId} onChange={e => setResultForm({ ...resultForm, semesterId: e.target.value })}>
                            <option value="">Select Semester</option>
                            {semesters.length === 0 && <option disabled>Loading semestres...</option>}
                            {semesters.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                         </select>
                       </div>
                   </div>
                   <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Examination Score (0-100)</label>
                      <input required type="number" min="0" max="100" placeholder="85" className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm" value={resultForm.score} onChange={e => setResultForm({ ...resultForm, score: e.target.value })} />
                   </div>
                   <button type="submit" className="w-full bg-emerald-600 text-white font-bold py-3 rounded-xl hover:bg-emerald-700 transition">Post Official Result</button>
                </form>
             </motion.div>
          </div>
        )}

        {showCourseModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/20 backdrop-blur-sm">
             <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-white rounded-3xl p-8 w-full max-w-md shadow-2xl relative max-h-[90vh] overflow-y-auto">
                <button onClick={() => setShowCourseModal(false)} className="absolute right-6 top-6 text-slate-300 hover:text-slate-900"><XCircle size={24} /></button>
                <h3 className="text-xl font-bold text-slate-900 mb-1">{editingCourse ? 'Update Course Details' : 'Register New Course'}</h3>
                <p className="text-xs text-slate-500 mb-6">Manage institutional curriculum data for transcripts.</p>
                <form onSubmit={handleAddCourse} className="space-y-4">
                   <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Course Code</label>
                      <input required placeholder="CSC 401" className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-mono uppercase" value={courseForm.courseCode} onChange={e => setCourseForm({ ...courseForm, courseCode: e.target.value.toUpperCase() })} />
                   </div>
                   <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Course Title</label>
                      <input required placeholder="Software Engineering" className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm" value={courseForm.title} onChange={e => setCourseForm({ ...courseForm, title: e.target.value })} />
                   </div>
                   <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-slate-400">Credit Units</label>
                        <select className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm" value={courseForm.units} onChange={e => setCourseForm({ ...courseForm, units: Number(e.target.value) })}>
                            {[1, 2, 3, 4, 5, 6].map(u => <option key={u} value={u}>{u} Units</option>)}
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-slate-400">Level</label>
                        <select className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm" value={courseForm.level} onChange={e => setCourseForm({ ...courseForm, level: Number(e.target.value) })}>
                            {[100, 200, 300, 400, 500].map(l => <option key={l} value={l}>{l}</option>)}
                        </select>
                      </div>
                   </div>
                   <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Department</label>
                      <select className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm" value={courseForm.department} onChange={e => setCourseForm({ ...courseForm, department: e.target.value })}>
                          <option value="Computer Science">Computer Science</option>
                          <option value="Economics">Economics</option>
                          <option value="Mass Communication">Mass Communication</option>
                          <option value="Political Science">Political Science</option>
                          <option value="Microbiology">Microbiology</option>
                          <option value="Accounting">Accounting</option>
                      </select>
                   </div>
                   <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Allocated Semester</label>
                      <select required className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm" value={courseForm.semesterId} onChange={e => setCourseForm({ ...courseForm, semesterId: Number(e.target.value) })}>
                         {semesters.length === 0 && <option value="">No Semesters Found - Please create one</option>}
                         {semesters.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                      </select>
                   </div>
                   <button type="submit" className="w-full bg-emerald-600 text-white font-bold py-3 rounded-xl hover:bg-emerald-700 transition">
                       {editingCourse ? 'Update Course Catalog' : 'Register Official Course'}
                   </button>
                </form>
             </motion.div>
          </div>
        )}

        {showSemesterModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/20 backdrop-blur-sm">
             <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-white rounded-3xl p-8 w-full max-w-sm shadow-2xl relative">
                <button onClick={() => setShowSemesterModal(false)} className="absolute right-6 top-6 text-slate-300 hover:text-slate-900"><XCircle size={24} /></button>
                <h3 className="text-xl font-bold text-slate-900 mb-1">Add Academic Semester</h3>
                <p className="text-xs text-slate-500 mb-6">Create a new semester or session for recording results.</p>
                <form onSubmit={handleAddSemester} className="space-y-4">
                   <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Semester Name</label>
                      <input required placeholder="e.g. 2024/2025 Harmattan" className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm" value={semesterName} onChange={e => setSemesterName(e.target.value)} />
                   </div>
                   <button type="submit" className="w-full bg-slate-900 text-white font-bold py-3 rounded-xl hover:bg-black transition">Create Semester</button>
                </form>
             </motion.div>
          </div>
        )}

        {showTranscriptModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/20 backdrop-blur-sm">
             <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-white rounded-3xl p-10 w-full max-w-3xl shadow-2xl relative max-h-[90vh] overflow-y-auto">
                <button onClick={() => setShowTranscriptModal(false)} className="absolute right-8 top-8 text-slate-300 hover:text-slate-900 no-print flex items-center gap-1"><XCircle size={18} /> Close</button>
                
                {loadingTranscript ? (
                  <div className="flex flex-col items-center justify-center py-20 gap-4">
                    <Loader2 className="animate-spin text-emerald-600" size={40} />
                    <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">Generating Digital Transcript...</p>
                  </div>
                ) : transcriptData ? (
                  <div className="space-y-10 printable-transcript">
                    {/* Transcript Header */}
                    <div className="text-center space-y-2 border-b-2 border-slate-900 pb-8">
                       <h1 className="text-2xl font-black tracking-[0.2em] text-slate-900 uppercase">Crescent University Abeokuta</h1>
                       <p className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.3em]">Office of the Registrar • Strategic Academic Records</p>
                       <div className="pt-6 flex justify-between items-end">
                          <div className="text-left space-y-1">
                             <p className="text-[10px] font-bold text-slate-400 uppercase">Student Name</p>
                             <p className="text-lg font-black text-slate-900 uppercase">{transcriptData.student.full_name}</p>
                          </div>
                          <div className="text-right space-y-1">
                             <p className="text-[10px] font-bold text-slate-400 uppercase">Matriculation No</p>
                             <p className="text-lg font-mono font-black text-slate-900 uppercase tracking-tighter">{transcriptData.student.matric_no}</p>
                          </div>
                       </div>
                    </div>

                    {/* Transcript Body */}
                    <div className="space-y-8">
                       {/* Results Grouped by Semester */}
                       {Object.entries(
                         transcriptData.results.reduce((acc: any, curr: any) => {
                           if (!acc[curr.semester_name]) acc[curr.semester_name] = [];
                           acc[curr.semester_name].push(curr);
                           return acc;
                         }, {})
                       ).map(([semester, res]: [string, any]) => (
                         <div key={semester} className="space-y-3">
                           <h4 className="text-[11px] font-black text-slate-900 uppercase tracking-widest border-l-4 border-slate-900 pl-3 py-1 bg-slate-50">{semester}</h4>
                           <table className="w-full text-left border-collapse">
                             <thead>
                               <tr className="border-b border-slate-200">
                                 <th className="py-2 text-[9px] font-bold uppercase text-slate-400">Code</th>
                                 <th className="py-2 text-[9px] font-bold uppercase text-slate-400">Course Title</th>
                                 <th className="py-2 text-[9px] font-bold uppercase text-slate-400 text-center">Units</th>
                                 <th className="py-2 text-[9px] font-bold uppercase text-slate-400 text-center">Grade</th>
                                 <th className="py-2 text-[9px] font-bold uppercase text-slate-400 text-center">GP</th>
                               </tr>
                             </thead>
                             <tbody className="divide-y divide-slate-100">
                               {res.map((r: any) => (
                                 <tr key={r.id}>
                                   <td className="py-3 text-[10px] font-mono font-bold text-slate-900">{r.course_code}</td>
                                   <td className="py-3 text-[10px] font-bold text-slate-700 uppercase">{r.course_title}</td>
                                   <td className="py-3 text-[10px] font-bold text-slate-900 text-center">{r.units}</td>
                                   <td className="py-3 text-[11px] font-black text-emerald-600 text-center">{r.grade}</td>
                                   <td className="py-3 text-[10px] font-bold text-slate-900 text-center">{r.grade_point}</td>
                                 </tr>
                               ))}
                             </tbody>
                           </table>
                         </div>
                       ))}
                    </div>

                    {/* Footer */}
                    <div className="pt-10 mt-10 border-t border-slate-200 flex justify-between items-center">
                       <div className="space-y-1">
                          <p className="text-[8px] font-bold text-slate-400 uppercase italic">Digitally Signed & Verified</p>
                          <div className="flex gap-1">
                             {[...Array(6)].map((_, i) => <div key={i} className="h-4 w-1 bg-slate-900" />)}
                             <div className="h-4 w-12 bg-slate-900" />
                          </div>
                       </div>
                       <button onClick={() => window.print()} className="no-print bg-slate-900 text-white px-6 py-2 rounded-xl text-xs font-bold uppercase tracking-widest hover:bg-black transition">
                          Print Official Document
                       </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-center py-20 text-slate-400 italic">No record found for this student.</p>
                )}
             </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
