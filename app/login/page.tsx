'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, Mail, Lock, Sparkles, CheckCircle2, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { supabase, isSupabaseConfigured } from '@/lib/supabase/client';
import { useAuth } from '@/components/AuthContext';

export default function LoginPage() {
  const router = useRouter();
  const { signInDemo } = useAuth();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      if (isSupabaseConfigured()) {
        if (mode === 'signup') {
          const { error } = await supabase.auth.signUp({
            email,
            password,
            options: {
              data: { name: fullName || email.split('@')[0] },
            },
          });
          if (error) throw error;
          setMessage({
            type: 'success',
            text: 'Account created! Redirecting to setup your digital twin...',
          });
          setTimeout(() => {
            router.push('/onboarding');
          }, 1200);
        } else {
          const { error } = await supabase.auth.signInWithPassword({
            email,
            password,
          });
          if (error) throw error;
          setMessage({
            type: 'success',
            text: 'Signed in successfully! Opening executive command center...',
          });
          setTimeout(() => {
            router.push('/dashboard');
          }, 800);
        }
      } else {
        // Mock / Offline Demo Mode
        signInDemo(email, fullName);
        setMessage({
          type: 'success',
          text: 'Demo session active! Opening dashboard...',
        });
        setTimeout(() => {
          router.push(mode === 'signup' ? '/onboarding' : '/dashboard');
        }, 800);
      }
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Authentication failed. Please check your credentials.';
      setMessage({ type: 'error', text: errorMsg });
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = () => {
    signInDemo('rukmini.store@merchantos.in');
    router.push('/dashboard');
  };

  return (
    <div className="min-h-screen bg-[#FAFAF7] text-[#13221C] font-sans flex flex-col justify-between selection:bg-[#059669]/20 selection:text-[#0B2A20]">
      {/* Navigation */}
      <nav className="border-b border-[#E8E5DD] bg-white/90 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <BrandLogo className="w-8 h-8" />
            <span className="font-display text-xl font-bold tracking-tight text-[#0B2A20]">
              Merchant<span className="text-[#059669]">OS</span>
            </span>
          </Link>

          <Link
            href="/"
            className="text-xs font-semibold text-[#6B7280] hover:text-[#0B2A20] transition-colors"
          >
            ← Back to Home
          </Link>
        </div>
      </nav>

      {/* Main Login Form Container */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-md w-full bg-white border border-[#E8E5DD] rounded-3xl p-6 sm:p-8 shadow-xl shadow-[#0B2A20]/05 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#059669] flex items-center justify-center mx-auto shadow-sm">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B2A20]">
              {mode === 'login' ? 'Welcome Back' : 'Create Merchant Account'}
            </h1>
            <p className="text-xs text-[#6B7280]">
              {mode === 'login'
                ? 'Sign in to access your digital bahi-khata and cash simulator.'
                : 'Get started with AI-assisted cash simulation for your business.'}
            </p>
          </div>

          {/* Mode Switcher */}
          <div className="flex p-1 bg-[#F3F3ED] rounded-xl border border-[#E8E5DD] text-xs font-bold font-numeral">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setMessage(null);
              }}
              className={`flex-1 py-2 rounded-lg transition-all ${
                mode === 'login'
                  ? 'bg-[#0B2A20] text-[#FAFAF7] shadow-xs'
                  : 'text-[#6B7280] hover:text-[#0B2A20]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setMessage(null);
              }}
              className={`flex-1 py-2 rounded-lg transition-all ${
                mode === 'signup'
                  ? 'bg-[#0B2A20] text-[#FAFAF7] shadow-xs'
                  : 'text-[#6B7280] hover:text-[#0B2A20]'
              }`}
            >
              Sign Up
            </button>
          </div>

          {message && (
            <div
              className={`p-3.5 rounded-xl text-xs font-semibold font-numeral flex items-center gap-2 ${
                message.type === 'error'
                  ? 'bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626]'
                  : 'bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857]'
              }`}
            >
              {message.type === 'success' && <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" />}
              <span>{message.text}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {mode === 'signup' && (
              <div>
                <label className="block font-bold text-[#4B5563] mb-1.5">Full Name / Merchant Name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Ramesh Kumar"
                  className="w-full bg-[#FAFAF7] border border-[#DCD8CD] focus:border-[#059669] rounded-xl px-3.5 py-3 text-[#0B2A20] font-medium transition-all shadow-2xs"
                  required
                />
              </div>
            )}

            <div>
              <label className="block font-bold text-[#4B5563] mb-1.5">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="merchant@kirana.store"
                  className="w-full bg-[#FAFAF7] border border-[#DCD8CD] focus:border-[#059669] rounded-xl pl-10 pr-3.5 py-3 text-[#0B2A20] font-medium transition-all shadow-2xs font-numeral"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-[#4B5563] mb-1.5">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#FAFAF7] border border-[#DCD8CD] rounded-xl pl-10 pr-3.5 py-3 text-[#0B2A20] font-medium transition-all shadow-2xs"
                  required
                  minLength={6}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-[#0B2A20] hover:bg-[#0F3327] disabled:opacity-50 text-[#FAFAF7] font-bold text-xs uppercase font-numeral tracking-wider transition-all shadow-md active:scale-[0.98] flex items-center justify-center gap-2"
            >
              <span>{loading ? 'Processing...' : mode === 'login' ? 'Sign In to Workspace' : 'Create Merchant Account'}</span>
              <ArrowRight className="w-4 h-4 text-[#10B981]" />
            </button>
          </form>

          {/* Quick Demo Access Divider */}
          <div className="relative flex py-1 items-center">
            <div className="flex-grow border-t border-[#E8E5DD]" />
            <span className="flex-shrink mx-3 text-[11px] text-[#9CA3AF] font-numeral uppercase">or test live demo</span>
            <div className="flex-grow border-t border-[#E8E5DD]" />
          </div>

          <button
            type="button"
            onClick={handleQuickDemo}
            className="w-full py-3 rounded-xl bg-[#ECFDF5] hover:bg-[#D1FAE5] border border-[#A7F3D0] text-[#047857] font-bold text-xs font-numeral transition-all flex items-center justify-center gap-2 shadow-2xs active:scale-[0.98]"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#059669]" />
            <span>Launch Preloaded Kirana Demo Workspace</span>
          </button>

          <div className="p-3 bg-[#FAFAF7] border border-[#E8E5DD] rounded-xl text-[11px] text-[#6B7280] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#059669] shrink-0" />
            <span>Encrypted Session • Multi-tenant RLS Protected • Zero-Hallucination Engine</span>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#E8E5DD] bg-white py-4 text-center text-xs text-[#9CA3AF] font-numeral">
        MerchantOS — Financial Decision Intelligence Platform
      </footer>
    </div>
  );
}
