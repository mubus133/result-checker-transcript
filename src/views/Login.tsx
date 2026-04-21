import React, { useState } from 'react';
import { motion } from 'motion/react';
import { GraduationCap, Lock, User, Loader2 } from 'lucide-react';
import { cn } from '../lib/utils';

interface LoginProps {
  onLogin: (user: any) => void;
}

export default function Login({ onLogin }: LoginProps) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'student' | 'admin'>('student');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password, role }),
      });

      if (res.ok) {
        const user = await res.json();
        onLogin(user);
      } else {
        const data = await res.json();
        setError(data.message || 'Login failed');
      }
    } catch (err) {
      setError('An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-page-bg p-4 font-sans">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-[900px] grid overflow-hidden rounded-2xl bg-white shadow-sm border border-card-border md:grid-cols-2"
      >
        {/* Left Side: Illustration & Branding */}
        <div className="hidden flex-col justify-between bg-emerald-700 p-10 text-white md:flex">
          <div>
            <div className="flex items-center gap-3 text-xl font-bold tracking-tight">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/20 text-white">
                <GraduationCap className="h-6 w-6" />
              </div>
              <span>CRESCENT <span className="font-light">PORTAL</span></span>
            </div>
          </div>
          
          <div className="space-y-4">
            <h1 className="text-3xl font-bold leading-tight">
              Academic Record Management System
            </h1>
            <p className="max-w-[280px] text-emerald-50/80 text-sm">
              Standardized results checking and secure transcript processing for Crescent University Abeokuta.
            </p>
          </div>

          <div className="flex items-center gap-4 text-[10px] font-bold tracking-widest text-white/40 uppercase">
            <span>OFFICIAL SYSTEM</span>
            <div className="h-1 w-1 rounded-full bg-white/40" />
            <span>SECURE ACCESS</span>
          </div>
        </div>

        {/* Right Side: Form */}
        <div className="p-8 md:p-12">
          <div className="mb-8">
            <h2 className="text-xl font-bold text-text-main">System Login</h2>
            <p className="text-sm text-text-muted mt-1">Provide your credentials to enter the portal</p>
          </div>

          {/* Role Toggle */}
          <div className="mb-8 flex rounded-lg bg-slate-100 p-1 border border-slate-200">
            <button
              onClick={() => setRole('student')}
              className={cn(
                "flex-1 rounded-md py-2 text-xs font-bold transition-all duration-200",
                role === 'student' ? "bg-white text-emerald-700 shadow-sm" : "text-slate-500 hover:text-slate-700"
              )}
            >
              STUDENT
            </button>
            <button
              onClick={() => setRole('admin')}
              className={cn(
                "flex-1 rounded-md py-2 text-xs font-bold transition-all duration-200",
                role === 'admin' ? "bg-white text-emerald-700 shadow-sm" : "text-slate-500 hover:text-slate-700"
              )}
            >
              ADMIN
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider ml-1">
                  {role === 'student' ? 'Matriculation Number' : 'Username'}
                </label>
                <div className="relative">
                  <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
                    <User className="h-4 w-4" />
                  </div>
                  <input
                    type="text"
                    required
                    placeholder={role === 'student' ? 'CU/CS/2020/001' : 'admin'}
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3.5 pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider ml-1">Password</label>
                <div className="relative">
                  <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
                    <Lock className="h-4 w-4" />
                  </div>
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3.5 pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                  />
                </div>
              </div>
            </div>

            {error && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="rounded-lg bg-red-50 p-3 text-xs font-semibold text-red-600 border border-red-100"
              >
                {error}
              </motion.div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 text-sm font-bold text-white transition-all hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Enter Portal'}
            </button>

            <div className="text-center text-[10px] uppercase font-bold tracking-widest text-slate-300 pt-2">
              Crescent University Abeokuta
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
