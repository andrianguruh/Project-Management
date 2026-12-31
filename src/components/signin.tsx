import { useMemo, useState } from 'react';
import { AlertTriangle, ArrowRight } from 'lucide-react';
import { getProjectColorVars, getTaskEndDate, isTaskLate } from '../lib/capacity';
import { formatRelativeDueBadge } from '../lib/dates';
import { useStore } from '../lib/store';
import { isActiveStatus } from '../lib/status';
import {
  Avatar,
  AvatarStack,
  BrandLogo,
  ProjectDot,
  SegmentedProgressBar,
} from './shared';

export function SignInView() {
  const {
    today,
    workspace,
    people,
    projects,
    tasks,
    currentUser,
    isSupabaseAuthEnabled,
    signIn,
    signUp,
  } = useStore();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState(isSupabaseAuthEnabled ? '' : currentUser.email);
  const [password, setPassword] = useState(isSupabaseAuthEnabled ? '' : '••••••••••••••');
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authInfo, setAuthInfo] = useState<string | null>(null);

  const openTasks = useMemo(
    () =>
      tasks
        .filter((t) => t.status !== 'done')
        .sort((a, b) => {
          const aLate = isTaskLate(a, today) ? 0 : 1;
          const bLate = isTaskLate(b, today) ? 0 : 1;
          if (aLate !== bLate) return aLate - bLate;
          return getTaskEndDate(a).localeCompare(getTaskEndDate(b));
        }),
    [tasks, today]
  );

  const lateCount = openTasks.filter((t) => isTaskLate(t, today)).length;
  const doneCount = tasks.filter((t) => t.status === 'done').length;
  const inProgressCount = tasks.filter((t) => isActiveStatus(t.status)).length;
  const total = Math.max(1, tasks.length);

  const peopleMap = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);
  const projectMap = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  return (
    <div className="signin-backdrop flex items-center justify-center p-4 sm:p-8 text-[#F3F3F1]">
      <div className="w-full max-w-[940px] grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left Column: Sign In Card */}
        <div
          className="lg:col-span-5 p-7 sm:p-8 rounded-[26px] flex flex-col justify-between gap-6"
          style={{
            backgroundColor: 'rgba(23, 24, 30, 0.92)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            boxShadow: '0 24px 60px rgba(0, 0, 0, 0.5)',
          }}
        >
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <BrandLogo size={38} />
              <div className="leading-snug min-w-0">
                <div className="text-[15.5px] font-extrabold tracking-tight leading-tight">
                  {workspace.productName}
                </div>
                <div className="text-[12.5px] text-[#A0A2AC] font-medium mt-0.5">
                  {workspace.name}
                </div>
              </div>
            </div>

            <div>
              <h1 className="text-[28px] font-extrabold tracking-tight leading-tight">
                {mode === 'signin' ? 'Welcome back' : 'Create account'}
              </h1>
              <p className="text-[14px] text-[#A0A2AC] mt-1.5 leading-relaxed">
                {mode === 'signin'
                  ? 'Sign in to see who is working on what this week.'
                  : 'Register a new account with Supabase Auth.'}
              </p>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSubmitting(true);
                setAuthError(null);
                setAuthInfo(null);
                try {
                  if (mode === 'signup') {
                    const res = await signUp(email, password, fullName);
                    if (!res.ok) {
                      setAuthError(res.error ?? 'Pendaftaran gagal.');
                    } else if (res.needsEmailConfirmation) {
                      setAuthInfo(
                        'Akun berhasil dibuat! Silakan cek email Anda untuk konfirmasi sebelum sign in.'
                      );
                      setMode('signin');
                    }
                  } else {
                    const res = await signIn(email, password);
                    if (!res.ok) {
                      setAuthError(res.error ?? 'Sign in gagal.');
                    }
                  }
                } finally {
                  setSubmitting(false);
                }
              }}
              className="space-y-4"
            >
              {mode === 'signup' && (
                <div>
                  <label htmlFor="signin-fullname" className="block text-[12.5px] font-bold mb-1.5 text-[#D4D5DC]">
                    Full name
                  </label>
                  <input
                    id="signin-fullname"
                    type="text"
                    required
                    placeholder="Andri Pratama"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      setAuthError(null);
                    }}
                    className="w-full h-11 px-3.5 rounded-xl bg-[#111217] border border-white/10 text-[14px] font-medium text-white outline-none focus:border-white/30"
                  />
                </div>
              )}

              <div>
                <label htmlFor="signin-email" className="block text-[12.5px] font-bold mb-1.5 text-[#D4D5DC]">
                  {mode === 'signup' ? 'Work email' : 'Work email or username'}
                </label>
                <input
                  id="signin-email"
                  type={mode === 'signup' ? 'email' : 'text'}
                  required
                  placeholder="you@kodekilat.id"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setAuthError(null);
                  }}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#111217] border border-white/10 text-[14px] font-medium text-white outline-none focus:border-white/30"
                />
              </div>

              <div>
                <label htmlFor="signin-password" className="block text-[12.5px] font-bold mb-1.5 text-[#D4D5DC]">
                  Password
                </label>
                <input
                  id="signin-password"
                  type="password"
                  required
                  minLength={mode === 'signup' ? 6 : undefined}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setAuthError(null);
                  }}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#111217] border border-white/10 text-[14px] font-medium text-white outline-none focus:border-white/30"
                />
              </div>

              {authError && (
                <div className="px-3 py-2 rounded-xl text-[12.5px] font-bold bg-red-500/15 text-red-300">
                  {authError}
                </div>
              )}

              {authInfo && (
                <div className="px-3 py-2 rounded-xl text-[12.5px] font-bold bg-emerald-500/15 text-emerald-300">
                  {authInfo}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-12 rounded-full bg-[#F5F5F4] text-[#121316] font-extrabold text-[14.5px] inline-flex items-center justify-center gap-2 hover:opacity-92 transition-opacity cursor-pointer mt-1 disabled:opacity-60"
              >
                <span>
                  {submitting
                    ? 'Please wait...'
                    : mode === 'signin'
                    ? 'Sign in'
                    : 'Create account'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {isSupabaseAuthEnabled && (
                <div className="text-center pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setMode((m) => (m === 'signin' ? 'signup' : 'signin'));
                      setAuthError(null);
                      setAuthInfo(null);
                    }}
                    className="text-[12.5px] font-bold text-[#A0A2AC] hover:text-white transition-colors cursor-pointer"
                  >
                    {mode === 'signin'
                      ? "Don't have an account? Create one"
                      : 'Already have an account? Sign in'}
                  </button>
                </div>
              )}
            </form>
          </div>

          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-2.5">
              <AvatarStack people={people} size="sm" />
              <span className="text-[12.5px] font-semibold text-[#A0A2AC]">
                {people.length} people plan here
              </span>
            </div>

            <div className="pt-3 border-t border-white/8 text-[12px] text-[#7D808C] leading-relaxed">
              {isSupabaseAuthEnabled
                ? 'Protected by Supabase Auth. Sign in with your registered email and password.'
                : 'Demo workspace: any details work, and nothing leaves this browser.'}
            </div>
          </div>
        </div>

        {/* Right Column: Live Studio Preview Cards */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          {/* Top Preview: Amber Open Tasks Card */}
          <div
            className="p-6 rounded-[26px] space-y-4 text-[#151410]"
            style={{
              backgroundColor: '#F3C144',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.35)',
            }}
          >
            <div className="flex items-center justify-between">
              <span className="text-[13.5px] font-bold opacity-80">Open tasks</span>
              {lateCount > 0 && (
                <span className="px-2.5 py-1 rounded-full bg-[#161512] text-white inline-flex items-center gap-1.5 text-[11.5px] font-extrabold">
                  <AlertTriangle className="w-3.5 h-3.5 text-[#F06464]" />
                  <span>{lateCount} late</span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-5">
              <div className="text-[48px] font-extrabold leading-none tracking-tight tabular-nums">
                {openTasks.length}
              </div>
              <div className="flex-1 space-y-1.5 min-w-0">
                {openTasks.slice(0, 3).map((t) => {
                  const proj = projectMap.get(t.projectId);
                  const due = formatRelativeDueBadge(getTaskEndDate(t), today);
                  return (
                    <div
                      key={t.id}
                      className="h-8 px-3 rounded-full bg-black/8 flex items-center justify-between gap-2"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <ProjectDot color={proj?.color ?? 'amber'} size={7} />
                        <span className="text-[13px] font-bold truncate">{t.title}</span>
                      </span>
                      <span
                        className="text-[11.5px] font-extrabold tabular-nums shrink-0"
                        style={{ color: due.isLate ? '#C81E1E' : 'rgba(21,20,16,0.7)' }}
                      >
                        {due.shortLabel}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <SegmentedProgressBar
              donePct={(doneCount / total) * 100}
              inProgressPct={(inProgressCount / total) * 100}
              accentColor="#151410"
              height={9}
            />
          </div>

          {/* Bottom Preview: This Month Mini Timeline */}
          <div
            className="flex-1 p-6 rounded-[26px] flex flex-col justify-between gap-4"
            style={{
              backgroundColor: 'rgba(23, 24, 30, 0.92)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45)',
            }}
          >
            <div className="flex items-center justify-between">
              <span className="text-[16px] font-extrabold">This month</span>
              <span className="text-[12.5px] font-semibold text-[#A0A2AC] tabular-nums">
                {projects.length} projects
              </span>
            </div>

            <div className="relative py-2 space-y-3.5">
              {/* Today Vertical Marker */}
              <div
                aria-hidden="true"
                className="absolute top-0 bottom-0 left-[44%] w-[1.5px] bg-white/85 z-10 pointer-events-none"
              >
                <span className="w-2.5 h-2.5 rounded-full bg-white block -ml-[4px] -mt-1" />
              </div>

              {projects.map((proj, idx) => {
                const pVars = getProjectColorVars(proj.color);
                const activeTask =
                  tasks.find(
                    (t) => t.projectId === proj.id && isActiveStatus(t.status)
                  ) ?? tasks.find((t) => t.projectId === proj.id);
                const owner = activeTask
                  ? peopleMap.get(activeTask.ownerId) ?? people[0]
                  : people[0];
                const trackWidths = ['86%', '54%', '66%', '72%'];

                return (
                  <div key={proj.id} className="grid grid-cols-12 items-center gap-3">
                    <div className="col-span-4 flex items-center gap-2 min-w-0">
                      <ProjectDot color={proj.color} size={8} />
                      <span className="text-[13px] font-bold truncate text-[#E4E5EC]">
                        {proj.name}
                      </span>
                    </div>

                    <div className="col-span-8 relative h-9 flex items-center">
                      <div
                        style={{
                          width: trackWidths[idx % trackWidths.length],
                          backgroundColor: pVars.soft,
                        }}
                        className="h-8 rounded-full flex items-center p-1"
                      >
                        {activeTask && (
                          <div
                            style={{
                              backgroundColor: pVars.solid,
                              color: pVars.barText,
                            }}
                            className="h-7 pl-1 pr-3 rounded-full inline-flex items-center gap-1.5 text-[12px] font-extrabold relative z-20"
                          >
                            <Avatar person={owner} size="xs" />
                            <span className="truncate">{activeTask.title}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
