import { useState } from 'react';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useStore } from '../lib/store';
import { BrandLogo } from './shared';

export function SignInView() {
  const { workspace, currentUser, isSupabaseAuthEnabled, signIn } = useStore();

  const [email, setEmail] = useState(isSupabaseAuthEnabled ? '' : currentUser.email);
  const [password, setPassword] = useState(isSupabaseAuthEnabled ? '' : '••••••••••••••');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  return (
    <div className="signin-backdrop min-h-dvh flex items-center justify-center p-4 sm:p-6 text-[#F3F3F1]">
      <div
        className="w-full max-w-[420px] p-7 sm:p-9 rounded-[28px] space-y-6"
        style={{
          backgroundColor: 'rgba(23, 24, 30, 0.94)',
          border: '1px solid rgba(255, 255, 255, 0.09)',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.52)',
        }}
      >
        <div className="flex items-center gap-3.5">
          <BrandLogo size={40} logoUrl={workspace.logoUrl} />
          <div className="leading-snug min-w-0">
            <div className="text-[16px] font-extrabold tracking-tight leading-tight">
              {workspace.productName}
            </div>
            <div className="text-[12.5px] text-[#A0A2AC] font-medium mt-0.5">
              {workspace.name}
            </div>
          </div>
        </div>

        <div>
          <h1 className="text-[26px] font-extrabold tracking-tight leading-tight">
            Welcome back
          </h1>
          <p className="text-[13.5px] text-[#A0A2AC] mt-1.5 leading-relaxed">
            Sign in to see who is working on what this week.
          </p>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setSubmitting(true);
            setAuthError(null);
            try {
              const res = await signIn(email, password);
              if (!res.ok) {
                setAuthError(res.error ?? 'Sign in gagal.');
              }
            } finally {
              setSubmitting(false);
            }
          }}
          className="space-y-4"
        >
          <div>
            <label
              htmlFor="signin-email"
              className="block text-[12.5px] font-bold mb-1.5 text-[#D4D5DC]"
            >
              Work email or username
            </label>
            <input
              id="signin-email"
              type="text"
              required
              placeholder="andri@kodekilat.digital"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setAuthError(null);
              }}
              className="w-full h-11 px-3.5 rounded-xl bg-[#111217] border border-white/10 text-[14px] font-medium text-white outline-none focus:border-white/30"
            />
          </div>

          <div>
            <label
              htmlFor="signin-password"
              className="block text-[12.5px] font-bold mb-1.5 text-[#D4D5DC]"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="signin-password"
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setAuthError(null);
                }}
                className="w-full h-11 pl-3.5 pr-11 rounded-xl bg-[#111217] border border-white/10 text-[14px] font-medium text-white outline-none focus:border-white/30"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#888A93] hover:text-white transition-colors cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {authError && (
            <div className="px-3.5 py-2.5 rounded-xl text-[12.5px] font-bold bg-red-500/15 text-red-300">
              {authError}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-12 rounded-full bg-[#F5F5F4] text-[#121316] font-extrabold text-[14.5px] inline-flex items-center justify-center gap-2 hover:opacity-92 transition-opacity cursor-pointer mt-2 disabled:opacity-60"
          >
            <span>{submitting ? 'Signing in...' : 'Sign in'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="pt-4 border-t border-white/8 text-[12px] text-[#7D808C] text-center leading-relaxed">
          {isSupabaseAuthEnabled
            ? 'Protected by Supabase Auth. Sign in with your registered email and password.'
            : 'Demo workspace: any details work, and nothing leaves this browser.'}
        </div>
      </div>
    </div>
  );
}
