import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BarChart3, BrainCircuit, BookOpen, BriefcaseBusiness, LayoutDashboard, LogOut, MessageSquareText, Menu, NotebookPen, PanelLeftClose, PanelLeftOpen, Search, Settings, Sparkles, UserCircle2 } from 'lucide-react';
import OnboardingWizard from './OnboardingWizard';

type User = {
  id: string;
  fullName: string;
  email: string;
  role: string;
  photoUrl?: string;
};

type Profile = {
  name?: string;
  registerNumber?: string;
  college?: string;
  department?: string;
  academicYear?: string;
  cgpa?: number;
  mobileNumber?: string;
  skills?: string[];
  certifications?: string[];
  preferredCompany?: string;
  preferredJobRole?: string;
  targetCompany?: string;
  targetRole?: string;
  duration?: string;
  skillAssessment?: string[];
  interviewDate?: string;
  github?: string;
  linkedin?: string;
  settings?: { theme?: string; notifications?: boolean };
};

type DashboardData = {
  stats: { solvedQuestions: number; streak: number; completion: number; mockInterviews: number; aptitudeScore?: number; interviewScore?: number; readiness?: number; atsScore?: number; codingScore?: number; communicationScore?: number };
  recentActivity: Array<{ title: string; detail: string }>;
  goals: string[];
  quickActions: string[];
  companyInsights?: { process: string[]; difficulty: string; latestPattern: string; recommendedTopics: string[] };
  daysRemaining?: number | null;
  gap?: { missingSkills?: string[]; weakAreas?: string[]; strongAreas?: string[]; suggestions?: string[]; roadmap?: Array<{ skill: string; estimatedDays: number; priority: string; suggestion: string }> };
  progress?: { weekly?: number[]; monthly?: number[] };
  resumeAnalysis?: { atsScore?: number; suggestions?: string[] };
};

const companyOptions = [
  'TCS', 'Infosys', 'Wipro', 'Accenture', 'Cognizant', 'Capgemini', 'HCL', 'Tech Mahindra', 'IBM', 'Deloitte',
  'EY', 'KPMG', 'PwC', 'Oracle', 'Microsoft', 'Google', 'Amazon', 'Zoho', 'Cisco', 'Adobe', 'SAP', 'Qualcomm',
  'Intel', 'Nvidia', 'PayPal', 'JPMorgan Chase', 'Goldman Sachs', 'Flipkart', 'Freshworks', 'Walmart Global Tech'
];

const companyInsightsMap: Record<string, { process: string[]; difficulty: string; latestPattern: string; recommendedTopics: string[] }> = {
  TCS: { process: ['Aptitude Test', 'Technical Coding Round', 'Technical Interview', 'HR Interview'], difficulty: 'Medium', latestPattern: 'Emphasis on aptitude, coding fundamentals and communication.', recommendedTopics: ['Data Structures', 'Algorithms', 'OOPS', 'Problem Solving', 'Communication'] },
  Infosys: { process: ['Aptitude Test', 'Coding Round', 'Technical Discussion', 'HR Discussion'], difficulty: 'Medium', latestPattern: 'Balanced focus on DSA, SQL, software concepts and soft skills.', recommendedTopics: ['Algorithms', 'SQL', 'Operating System', 'Networking', 'Aptitude'] },
  Wipro: { process: ['Aptitude', 'Coding', 'Technical Interview', 'HR Interview'], difficulty: 'Medium', latestPattern: 'Coding and communication are key with emphasis on programming fundamentals.', recommendedTopics: ['Problem Solving', 'OOPS', 'Algorithms', 'Communication', 'Aptitude'] },
  Accenture: { process: ['Aptitude', 'Logical Reasoning', 'Technical Interview', 'HR Interview'], difficulty: 'Medium', latestPattern: 'Enterprise-focused rounds that assess technical and behavioral readiness.', recommendedTopics: ['Java', 'React', 'SQL', 'Communication', 'Aptitude'] },
  Cognizant: { process: ['Aptitude', 'Coding', 'Technical Interview', 'HR'], difficulty: 'Medium', latestPattern: 'Practical coding and conceptual clarity are tested across rounds.', recommendedTopics: ['Algorithms', 'DBMS', 'Communication', 'Problem Solving', 'English'] },
  default: { process: ['Aptitude', 'Coding', 'Technical Interview', 'HR Interview'], difficulty: 'Medium', latestPattern: 'Balanced focus on coding, aptitude and communication.', recommendedTopics: ['Data Structures', 'Algorithms', 'Communication', 'Aptitude', 'Technical Interview'] }
};

const interviewDateOptions = ['Within 5 Days', 'Within 10 Days', 'Within 15 Days', 'Within 30 Days', 'Custom Date'];

const getStoredToken = () => sessionStorage.getItem('placementToken') || localStorage.getItem('placementToken');
const persistToken = (token: string, rememberMe: boolean) => {
  sessionStorage.removeItem('placementToken');
  localStorage.removeItem('placementToken');
  if (rememberMe) localStorage.setItem('placementToken', token);
  else sessionStorage.setItem('placementToken', token);
};
const clearStoredToken = () => {
  sessionStorage.removeItem('placementToken');
  localStorage.removeItem('placementToken');
};
const isValidEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const isStrongPassword = (value: string) => /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(value);

const api = async (path: string, options: RequestInit = {}) => {
  const token = getStoredToken();
  const isFormData = options.body instanceof FormData;
  const response = await fetch(path, {
    ...options,
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Request failed');
  return data;
};

function LoadingSpinner() {
  return (
    <div className="flex items-center justify-center gap-2 text-sm font-medium text-violet-700">
      <div className="h-4 w-4 animate-spin rounded-full border-2 border-violet-600 border-t-transparent" />
      <span>Working on your request…</span>
    </div>
  );
}

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [active, setActive] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'forgot' | 'reset'>('login');
  const [rememberMe, setRememberMe] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notice, setNotice] = useState<string>('');
  const [toast, setToast] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetTokenValue, setResetTokenValue] = useState('');
  const navigate = useNavigate();
  const location = useLocation();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [skillGapData, setSkillGapData] = useState<any>(null);
  const [studyPlanData, setStudyPlanData] = useState<any>(null);
  const [onboardingStep, setOnboardingStep] = useState(1);
  const [selectedCompany, setSelectedCompany] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [duration, setDuration] = useState('30 Days');
  const [skillAssessment, setSkillAssessment] = useState<string[]>([]);
  const [summaryData, setSummaryData] = useState<any>(null);
  const [chatHistory, setChatHistory] = useState<Array<{ from: string; message: string }>>([]);
  const [chatInput, setChatInput] = useState('');

  const loadDashboard = async () => {
    try {
      const [data, profileData, gapData, studyData] = await Promise.all([
        api('/api/dashboard'),
        api('/api/profile'),
        api('/api/skill-gap'),
        api('/api/study-plan')
      ]);
      setDashboard(data);
      const nextProfile = profileData.profile || null;
      setProfile(nextProfile);
      setSkillGapData(gapData.gap || null);
      setStudyPlanData(studyData.studyPlan || null);
      return nextProfile;
    } catch (error) {
      console.error(error);
      return null;
    }
  };

  const sidebarItems = useMemo(() => {
    const items = [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'skill-gap', label: 'Skill Gap', icon: BrainCircuit },
      { id: 'study-plan', label: 'Study Plan', icon: BookOpen },
      { id: 'coding', label: 'Coding Practice', icon: NotebookPen },
      { id: 'aptitude', label: 'Aptitude', icon: BrainCircuit },
      { id: 'communication', label: 'Communication', icon: MessageSquareText },
      { id: 'interview', label: 'Mock Interview', icon: MessageSquareText },
      { id: 'resume', label: 'Resume Analyzer', icon: BriefcaseBusiness },
      { id: 'progress', label: 'Progress Tracker', icon: BarChart3 },
      { id: 'chat', label: 'AI Chat', icon: Sparkles },
      { id: 'profile', label: 'Profile', icon: UserCircle2 },
      { id: 'settings', label: 'Settings', icon: Settings }
    ];
    if (user?.role === 'admin') {
      items.push({ id: 'admin', label: 'Admin Panel', icon: Menu });
    }
    return items;
  }, [user?.role]);

  const showMessage = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setNotice(message);
    setToast({ type, message });
  };

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setLoading(false);
      return;
    }
    api('/api/me').then(({ user }) => {
      setUser(user);
      return loadDashboard();
    }).catch(() => {
      clearStoredToken();
      setUser(null);
      showMessage('Your session expired. Please sign in again.', 'error');
    }).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!loading) {
      if (!user && !['/login', '/register', '/forgot-password', '/reset-password'].includes(location.pathname)) {
        navigate('/login', { replace: true });
        return;
      }

      if (user) {
        const onboardingRequired = !profile || !profile.targetCompany || !profile.interviewDate;
        if (location.pathname === '/' || location.pathname === '') {
          navigate(onboardingRequired ? '/onboarding' : '/dashboard', { replace: true });
        } else if (location.pathname === '/login' || location.pathname === '/register' || location.pathname === '/forgot-password' || location.pathname === '/reset-password') {
          navigate(onboardingRequired ? '/onboarding' : '/dashboard', { replace: true });
        } else if (location.pathname === '/onboarding' && !onboardingRequired) {
          navigate('/dashboard', { replace: true });
        }
      }
    }
  }, [loading, user, profile, location.pathname, navigate]);

  useEffect(() => {
    if (!location.pathname || location.pathname === '/') return;
    const routeToActive: Record<string, string> = {
      dashboard: 'dashboard',
      onboarding: 'dashboard',
      'skill-gap': 'skill-gap',
      'study-plan': 'study-plan',
      coding: 'coding',
      aptitude: 'aptitude',
      communication: 'communication',
      interview: 'interview',
      resume: 'resume',
      progress: 'progress',
      chat: 'chat',
      profile: 'profile',
      settings: 'settings',
      admin: 'admin'
    };
    const path = location.pathname.replace(/^\//, '');
    setActive(routeToActive[path] || 'dashboard');
  }, [location.pathname]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (profile) {
      setSelectedCompany(profile.targetCompany || profile.preferredCompany || '');
      setTargetRole(profile.targetRole || '');
      setDuration(profile.duration || '30 Days');
      setSkillAssessment(Array.isArray(profile.skillAssessment) ? profile.skillAssessment : []);
    }
  }, [profile]);

  useEffect(() => {
    if (!loading && user) {
      const refreshTimer = window.setInterval(() => {
        loadDashboard();
      }, 30000);
      return () => window.clearInterval(refreshTimer);
    }
  }, [loading, user]);

  const onboardingRequired = !!user && (!profile || !profile.targetCompany || !profile.targetRole || !profile.duration || !profile.skillAssessment || !profile.skillAssessment.length);

  const persistOnboardingDraft = async (updates: Record<string, any>) => {
    try {
      await api('/api/profile', { method: 'POST', body: JSON.stringify(updates) });
      const profileData = await api('/api/profile');
      setProfile(profileData.profile || null);
      await loadDashboard();
    } catch (error) {
      console.error(error);
    }
  };

  const finalizeOnboarding = async () => {
    if (!selectedCompany || !targetRole || !duration || !skillAssessment.length) {
      showMessage('Please complete the company, role, duration, and skill assessment steps.', 'error');
      return;
    }
    try {
      await api('/api/profile', {
        method: 'POST',
        body: JSON.stringify({
          targetCompany: selectedCompany,
          targetRole,
          duration,
          skillAssessment,
          status: 'onboarded'
        })
      });
      const [profileData, gapData] = await Promise.all([
        api('/api/profile'),
        api('/api/skill-gap')
      ]);
      setProfile(profileData.profile || null);
      setSummaryData(gapData.gap || null);
      await loadDashboard();
      setOnboardingStep(1);
      showMessage('Onboarding complete. Your dashboard is ready.', 'success');
      navigate('/dashboard');
    } catch (error) {
      showMessage('We could not save your onboarding details. Please try again.', 'error');
    }
  };

  const handleAuth = async (event: FormEvent<HTMLFormElement>, mode: 'login' | 'register' | 'forgot' | 'reset') => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const payload = Object.fromEntries(formData.entries()) as Record<string, string>;
    try {
      setIsSubmitting(true);
      if (mode === 'login') {
        if (!payload.email || !payload.password) throw new Error('Email and password are required');
        const data = await api('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email: payload.email, password: payload.password, rememberMe })
        });
        persistToken(data.token, rememberMe);
        setUser(data.user);
        const nextProfile = await loadDashboard();
        showMessage('Welcome back to PlacementPilot', 'success');
        navigate(nextProfile && nextProfile.targetCompany && nextProfile.interviewDate ? '/dashboard' : '/onboarding');
      } else if (mode === 'register') {
        if (!payload.fullName || !payload.email || !payload.password || !payload.confirmPassword) throw new Error('Please complete all required fields');
        if (!isValidEmail(payload.email)) throw new Error('Please enter a valid email address');
        if (!isStrongPassword(payload.password)) throw new Error('Use at least 8 characters with uppercase, lowercase, a number, and a symbol');
        if (payload.password !== payload.confirmPassword) throw new Error('Passwords do not match');
        const data = await api('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({ fullName: payload.fullName, email: payload.email, password: payload.password, rememberMe })
        });
        persistToken(data.token, rememberMe);
        setUser(data.user);
        const nextProfile = await loadDashboard();
        showMessage('Account created successfully. Let’s finish onboarding.', 'success');
        navigate(nextProfile && nextProfile.targetCompany && nextProfile.interviewDate ? '/dashboard' : '/onboarding');
      } else if (mode === 'forgot') {
        if (!payload.email || !isValidEmail(payload.email)) throw new Error('Please enter a valid email address');
        const data = await api('/api/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email: payload.email }) });
        setForgotEmail(payload.email);
        setResetTokenValue(data.resetToken || '');
        setAuthMode('reset');
        showMessage('A reset token was created. Use it below to update your password.', 'info');
      } else {
        if (!payload.token || !payload.password || !payload.confirmPassword) throw new Error('Please complete all password reset fields');
        if (!isStrongPassword(payload.password)) throw new Error('Use at least 8 characters with uppercase, lowercase, a number, and a symbol');
        if (payload.password !== payload.confirmPassword) throw new Error('Passwords do not match');
        await api('/api/auth/reset-password', {
          method: 'POST',
          body: JSON.stringify({ token: payload.token, password: payload.password })
        });
        setAuthMode('login');
        showMessage('Password reset complete. Please sign in with your new password.', 'success');
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Authentication failed';
      showMessage(message, 'error');
      if (message.includes('Email already registered')) {
        setAuthMode('login');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const demoLogin = async () => {
    try {
      setIsSubmitting(true);
      const data = await api('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: 'student@example.com', password: 'password123', rememberMe: true })
      });
      persistToken(data.token, true);
      setUser(data.user);
      const nextProfile = await loadDashboard();
      showMessage('Signed in as the demo student', 'success');
      navigate(nextProfile && nextProfile.targetCompany && nextProfile.interviewDate ? '/dashboard' : '/onboarding');
    } catch (error) {
      showMessage('Demo login failed. Please use the login form.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const logout = async () => {
    try {
      const token = getStoredToken();
      if (token) await api('/api/auth/logout', { method: 'POST' });
    } catch (error) {
      console.error(error);
    } finally {
      clearStoredToken();
      setUser(null);
      setDashboard(null);
      setProfile(null);
      setSkillGapData(null);
      setStudyPlanData(null);
      setNotice('');
      setToast(null);
      navigate('/login');
    }
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-violet-100 via-white to-fuchsia-50"><LoadingSpinner /></div>;
  }

  const shell = (content: ReactNode) => (
    <div className="min-h-screen bg-gradient-to-br from-violet-100 via-white to-fuchsia-50 text-slate-800">
      <div className="flex min-h-screen">
        <aside className={`${sidebarOpen ? 'w-72' : 'w-20'} hidden md:flex flex-col border-r border-violet-100 bg-white/80 backdrop-blur-xl p-4 transition-all`}>
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-violet-600 p-2 text-white"><Sparkles size={20} /></div>
              {sidebarOpen && <div><p className="font-semibold">PlacementPilot</p><p className="text-xs text-slate-500">AI prep suite</p></div>}
            </div>
            <button className="rounded-full p-2 hover:bg-violet-50" onClick={() => setSidebarOpen(!sidebarOpen)}>{sidebarOpen ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}</button>
          </div>
          <nav className="space-y-2">
            {sidebarItems.map(({ id, label, icon: Icon }) => (
              <button key={id} onClick={() => { setActive(id); navigate(id === 'dashboard' ? '/dashboard' : `/${id}`); }} className={`flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition ${active === id ? 'bg-violet-600 text-white shadow-lg' : 'hover:bg-violet-50'}`}>
                <Icon size={18} />
                {sidebarOpen && <span>{label}</span>}
              </button>
            ))}
          </nav>
          <div className="mt-auto rounded-3xl bg-violet-600 p-4 text-white">
            <p className="font-semibold">Need AI help?</p>
            <p className="text-sm text-violet-100">Use the embedded coach for coding, resume, and mock interview guidance.</p>
          </div>
        </aside>
        <div className="flex-1 p-4 md:p-8">
          <header className="mb-6 flex flex-wrap items-center justify-between rounded-3xl border border-violet-100 bg-white/80 p-4 shadow-sm backdrop-blur-xl">
            <div>
              <p className="text-sm text-violet-600">PlacementPilot • {active.replace(/(^\w|\s+\w)/g, (m) => m.toUpperCase())}</p>
              <h1 className="text-2xl font-semibold">Hi, {user?.fullName || 'Student'} 👋</h1>
            </div>
            <div className="flex items-center gap-3">
              <div className="hidden md:flex items-center gap-2 rounded-full border border-violet-100 bg-violet-50 px-3 py-2 text-sm"><Search size={16} /> Search modules</div>
              <button className="rounded-full bg-violet-600 p-2 text-white" onClick={logout}><LogOut size={18} /></button>
            </div>
          </header>
          {notice && <div className="mb-4 rounded-2xl border border-violet-200 bg-violet-50 px-4 py-3 text-sm text-violet-700">{notice}</div>}
          {toast && (
            <div className={`mb-4 rounded-2xl border px-4 py-3 text-sm ${toast.type === 'error' ? 'border-rose-200 bg-rose-50 text-rose-700' : toast.type === 'info' ? 'border-sky-200 bg-sky-50 text-sky-700' : 'border-violet-200 bg-violet-50 text-violet-700'}`}>
              {toast.message}
            </div>
          )}
          {content}
        </div>
      </div>
    </div>
  );

  if (!user) {
    return shell(
      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-[2rem] border border-violet-100 bg-white/80 p-8 shadow-xl">
          <div className="mb-6 flex items-center gap-3"><div className="rounded-2xl bg-violet-600 p-3 text-white"><Sparkles size={22} /></div><div><h2 className="text-2xl font-semibold">PlacementPilot</h2><p className="text-sm text-slate-500">AI-powered placement preparation for modern students</p></div></div>
          <p className="mb-6 text-slate-600">Practice coding, prepare aptitude, learn interview questions, upload resumes, track progress, and receive AI feedback from one polished dashboard.</p>
          <div className="grid gap-3 sm:grid-cols-3">
            {['Coding', 'Aptitude', 'Interviews'].map(item => <div key={item} className="rounded-2xl bg-violet-50 p-4 text-center text-sm font-medium">{item}</div>)}
          </div>
        </div>
        <div className="rounded-[2rem] border border-violet-100 bg-white/80 p-8 shadow-xl">
          <div className="mb-4 flex gap-2">
            {(['login', 'register', 'forgot'] as const).map((mode) => <button key={mode} onClick={() => { setAuthMode(mode); setNotice(''); setToast(null); }} className={`rounded-full px-4 py-2 text-sm ${authMode === mode ? 'bg-violet-600 text-white' : 'bg-violet-50'}`}>{mode === 'forgot' ? 'Forgot Password' : mode.charAt(0).toUpperCase() + mode.slice(1)}</button>)}
          </div>
          {authMode === 'forgot' ? (
            <form onSubmit={(event) => handleAuth(event, 'forgot')} className="space-y-4">
              <input name="email" type="email" placeholder="Email" className="w-full rounded-2xl border border-violet-200 p-3" required />
              <button disabled={isSubmitting} className="flex w-full items-center justify-center rounded-2xl bg-violet-600 py-3 text-white disabled:opacity-70">{isSubmitting ? <LoadingSpinner /> : 'Send reset token'}</button>
            </form>
          ) : authMode === 'reset' ? (
            <form onSubmit={(event) => handleAuth(event, 'reset')} className="space-y-4">
              <input name="token" value={resetTokenValue} onChange={(event) => setResetTokenValue(event.target.value)} placeholder="Reset token" className="w-full rounded-2xl border border-violet-200 p-3" required />
              <input name="password" type="password" placeholder="New password" className="w-full rounded-2xl border border-violet-200 p-3" required />
              <input name="confirmPassword" type="password" placeholder="Confirm new password" className="w-full rounded-2xl border border-violet-200 p-3" required />
              <button disabled={isSubmitting} className="flex w-full items-center justify-center rounded-2xl bg-violet-600 py-3 text-white disabled:opacity-70">{isSubmitting ? <LoadingSpinner /> : 'Reset password'}</button>
            </form>
          ) : (
            <form onSubmit={(event) => handleAuth(event, authMode)} className="space-y-4">
              {authMode === 'register' && <input name="fullName" placeholder="Full name" className="w-full rounded-2xl border border-violet-200 p-3" required />}
              <input name="email" type="email" placeholder="Email" className="w-full rounded-2xl border border-violet-200 p-3" required />
              <input name="password" type="password" placeholder="Password" className="w-full rounded-2xl border border-violet-200 p-3" required />
              {authMode === 'register' && <input name="confirmPassword" type="password" placeholder="Confirm password" className="w-full rounded-2xl border border-violet-200 p-3" required />}
              <label className="flex items-center gap-2 text-sm text-slate-600">
                <input type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} />
                Keep me signed in
              </label>
              <button disabled={isSubmitting} className="flex w-full items-center justify-center rounded-2xl bg-violet-600 py-3 text-white disabled:opacity-70">{isSubmitting ? <LoadingSpinner /> : authMode === 'login' ? 'Login' : 'Create account'}</button>
            </form>
          )}
          <div className="mt-4 space-y-3 text-sm text-slate-500">
            <p>Demo login: student@example.com / password123</p>
            <button onClick={demoLogin} disabled={isSubmitting} className="w-full rounded-2xl bg-violet-50 py-3 text-violet-700 border border-violet-200 disabled:opacity-70">Use demo login</button>
          </div>
        </div>
      </div>
    );
  }

  if (onboardingRequired) {
    return shell(
      <OnboardingWizard
        profile={profile}
        selectedCompany={selectedCompany}
        setSelectedCompany={setSelectedCompany}
        targetRole={targetRole}
        setTargetRole={setTargetRole}
        duration={duration}
        setDuration={setDuration}
        skillAssessment={skillAssessment}
        setSkillAssessment={setSkillAssessment}
        onboardingStep={onboardingStep}
        setOnboardingStep={setOnboardingStep}
        saveDraft={persistOnboardingDraft}
        saveOnboarding={finalizeOnboarding}
        summaryData={summaryData}
      />
    );
  }

  return shell(
    <div className="space-y-6">
      {active === 'dashboard' && <DashboardView dashboard={dashboard} profile={profile} onNavigate={(route) => { setActive(route); navigate(route === 'dashboard' ? '/dashboard' : `/${route}`); }} />}
      {active === 'skill-gap' && <SkillGapView gap={skillGapData} />}
      {active === 'study-plan' && <StudyPlanView studyPlan={studyPlanData} refresh={loadDashboard} />}
      {active === 'coding' && <CodingView />}
      {active === 'aptitude' && <AptitudeView />}
      {active === 'communication' && <CommunicationView />}
      {active === 'interview' && <InterviewView />}
      {active === 'resume' && <ResumeView />}
      {active === 'progress' && <ProgressView dashboard={dashboard} />}
      {active === 'chat' && <ChatView chatHistory={chatHistory} chatInput={chatInput} setChatInput={setChatInput} setChatHistory={setChatHistory} />}
      {active === 'profile' && <ProfileView profile={profile} onSaved={async () => { await loadDashboard(); setNotice('Profile updated'); }} />}
      {active === 'settings' && <SettingsView onSaved={() => setNotice('Preferences updated')} />}
      {active === 'admin' && user?.role === 'admin' && <AdminView />}
    </div>
  );
}

function DashboardView({ dashboard, profile, onNavigate }: { dashboard: DashboardData | null; profile: Profile | null; onNavigate: (route: string) => void }) {
  const stats = dashboard?.stats || { solvedQuestions: 0, streak: 0, completion: 0, mockInterviews: 0 };
  return <div className="space-y-6">
    <section className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
      <div className="rounded-[2rem] border border-violet-100 bg-white/80 p-6 shadow-lg">
        <p className="text-sm text-violet-600">Welcome back</p>
        <h2 className="mt-2 text-3xl font-semibold">Your placement prep is on track</h2>
        <p className="mt-3 text-slate-600">Track coding, aptitude, interviews, and resume feedback from one AI-driven workspace.</p>
      </div>
      <div className="rounded-[2rem] border border-violet-100 bg-gradient-to-br from-violet-600 to-fuchsia-600 p-6 text-white shadow-lg">
        <p className="text-sm text-violet-100">Completion</p>
        <div className="mt-3 text-4xl font-semibold">{stats.completion}%</div>
        <p className="mt-2 text-sm text-violet-100">{profile?.targetRole || 'Target role'} ready</p>
      </div>
    </section>
    <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {[
        ['Questions Solved', stats.solvedQuestions, 'Keep solving'],
        ['Coding Streak', stats.streak, 'days active'],
        ['Progress %', stats.completion, 'overall readiness'],
        ['Mock Interviews', stats.mockInterviews, 'completed']
      ].map(([label, value, footer]) => <div key={label} className="rounded-[1.5rem] border border-violet-100 bg-white/80 p-5 shadow-sm"><p className="text-sm text-slate-500">{label}</p><div className="mt-2 text-3xl font-semibold">{value}</div><p className="mt-2 text-sm text-slate-400">{footer}</p></div>)}
    </section>
    <section className="grid gap-6 lg:grid-cols-[1fr_0.9fr]">
      <div className="rounded-[2rem] border border-violet-100 bg-white/80 p-6 shadow-sm">
        <h3 className="mb-4 text-lg font-semibold">Recent Activity</h3>
        <div className="space-y-3">{dashboard?.recentActivity?.map(item => <div key={item.title} className="rounded-2xl bg-violet-50 p-4"><p className="font-medium">{item.title}</p><p className="text-sm text-slate-500">{item.detail}</p></div>)} </div>
      </div>
      <div className="rounded-[2rem] border border-violet-100 bg-white/80 p-6 shadow-sm">
        <h3 className="mb-4 text-lg font-semibold">Upcoming Goals</h3>
        <ul className="space-y-3">{dashboard?.goals?.map(goal => <li key={goal} className="rounded-2xl border border-violet-100 p-3">{goal}</li>)} </ul>
        <h3 className="mt-6 text-lg font-semibold">Quick Actions</h3>
        <div className="mt-3 flex flex-wrap gap-3">{dashboard?.quickActions?.map(action => <button key={action} className="rounded-full bg-violet-600 px-4 py-2 text-sm text-white">{action}</button>)} </div>
      </div>
    </section>
    <section className="rounded-[2rem] border border-violet-100 bg-white/80 p-6 shadow-sm">
      <h3 className="mb-4 text-lg font-semibold">AI Recommendations</h3>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl bg-violet-50 p-4"><p className="font-medium">Missing skills</p><p className="mt-2 text-sm text-slate-600">{dashboard?.gap?.missingSkills?.join(', ') || 'Add your profile details to see targeted gaps.'}</p></div>
        <div className="rounded-2xl bg-violet-50 p-4"><p className="font-medium">Resume feedback</p><p className="mt-2 text-sm text-slate-600">{dashboard?.resumeAnalysis?.suggestions?.[0] || 'Upload a resume to receive ATS guidance.'}</p></div>
      </div>
    </section>
  </div>;
}

function CodingView() {
  const topicOptions = ['Arrays','Strings','Linked List','Stack','Queue','Tree','Graph','DP','Recursion','Binary Search','Greedy','Heap','Trie','HashMap'];
  const [topic, setTopic] = useState('Arrays');
  const [difficulty, setDifficulty] = useState('Easy');
  const [count, setCount] = useState(10);
  const [questions, setQuestions] = useState<any[]>([]);
  const [bookmarked, setBookmarked] = useState<string[]>([]);
  const [searchText, setSearchText] = useState('');
  const [filterTopic, setFilterTopic] = useState('All');
  const [page, setPage] = useState(1);
  const [selectedQuestionId, setSelectedQuestionId] = useState<string | null>(null);
  const [code, setCode] = useState('function solution() {\n  // Write your JavaScript function here\n}');
  const [compilerOutput, setCompilerOutput] = useState('');
  const [testResults, setTestResults] = useState<any[]>([]);
  const [compilationStatus, setCompilationStatus] = useState<'idle' | 'passed' | 'failed' | 'error'>('idle');
  const [runOutput, setRunOutput] = useState<any>(null);
  const [aiQuestion, setAiQuestion] = useState('');
  const [assistantHistory, setAssistantHistory] = useState<Array<{ from: string; message: string }>>([]);
  const [assistantLoading, setAssistantLoading] = useState(false);
  const [questionNotice, setQuestionNotice] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [generatedOnce, setGeneratedOnce] = useState(false);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [language, setLanguage] = useState('JavaScript');
  const pageSize = 10;

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await api('/api/coding/questions');
        if (!mounted) return;
        if (data.questions && data.questions.length) {
          setQuestions(data.questions);
          setSelectedQuestionId(prev => prev || data.questions[0].id);
        }
      } catch (e) {
        // ignore fetch errors
      }
    })();
    return () => { mounted = false; };
  }, []);

  const selectedQuestion = useMemo(() => questions.find(question => question.id === selectedQuestionId) || questions[0] || null, [questions, selectedQuestionId]);

  useEffect(() => {
    if (selectedQuestion) {
      setCode(selectedQuestion.solutionTemplate || `function solution() {\n  // Write your JavaScript solution here for ${selectedQuestion.title}\n}`);
      setCompilerOutput('');
      setTestResults([]);
      setCompilationStatus('idle');
      setShowHint(false);
    }
  }, [selectedQuestion]);

  const generate = async () => {
    const countValue = Math.max(1, Math.min(20, Number(count) || 10));
    setLoadingQuestions(true);
    try {
      const data = await api('/api/coding/generate', { method: 'POST', body: JSON.stringify({ topic, difficulty, count: countValue }) });
      setQuestions(data.questions || []);
      setPage(1);
      setGeneratedOnce(true);
      setQuestionNotice(`${data.questions?.length || 0} questions generated for ${topic} at ${difficulty} difficulty.`);
      window.setTimeout(() => setQuestionNotice(''), 4000);
      if (data.questions?.length) {
        setSelectedQuestionId(data.questions[0].id);
      }
    } catch (error) {
      setQuestionNotice('Question generation is unavailable. Reusing the local practice set.');
    } finally {
      setLoadingQuestions(false);
    }
  };

  const solve = async () => { await api('/api/coding/solve', { method: 'POST', body: JSON.stringify({}) }); };

  const toggleBookmark = async (questionId: string) => { await api('/api/coding/bookmark', { method: 'POST', body: JSON.stringify({ questionId }) }); setBookmarked(prev => prev.includes(questionId) ? prev.filter(item => item !== questionId) : [...prev, questionId]); };

  const compile = async () => {
    if (!selectedQuestion) return;
    setCompilationStatus('idle');
    try {
      const data = await api('/api/coding/submit', { method: 'POST', body: JSON.stringify({ code, language, questionId: selectedQuestion.id }) });
      setCompilerOutput(data.result.feedback || '');
      setTestResults(data.result.tests || []);
      setCompilationStatus(data.result.passedAll ? 'passed' : 'failed');
      setQuestionNotice(data.result.aiFeedback || '');
      window.setTimeout(() => setQuestionNotice(''), 4000);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Compilation failed';
      setCompilerOutput(message);
      setTestResults([]);
      setCompilationStatus('error');
    }
  };

  const runSingle = async () => {
    if (!selectedQuestion) return;
    setRunOutput(null);
    try {
      const data = await api('/api/coding/run', { method: 'POST', body: JSON.stringify({ code, language, questionId: selectedQuestion.id }) });
      setRunOutput(data.result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Run failed';
      setRunOutput({ error: message });
    }
  };

  const askCodingCoach = async () => {
    if (!aiQuestion.trim()) return;
    const userMessage = { from: 'You', message: aiQuestion };
    setAssistantHistory(prev => [...prev, userMessage]);
    setAiQuestion('');
    setAssistantLoading(true);
    try {
      const data = await api('/api/chat', { method: 'POST', body: JSON.stringify({ message: aiQuestion }) });
      setAssistantHistory(prev => [...prev, { from: 'AI', message: String(data.reply) }]);
    } catch (error) {
      setAssistantHistory(prev => [...prev, { from: 'AI', message: 'Unable to reach the coding coach right now.' }]);
    } finally {
      setAssistantLoading(false);
    }
  };

  const filteredQuestions = useMemo(() => questions.filter(question => {
    const matchesSearch = `${question.title} ${question.statement}`.toLowerCase().includes(searchText.toLowerCase());
    const matchesTopic = filterTopic === 'All' || question.topic === filterTopic;
    return matchesSearch && matchesTopic;
  }), [questions, searchText, filterTopic]);

  const pagedQuestions = filteredQuestions.slice((page - 1) * pageSize, page * pageSize);
  const totalPages = Math.max(1, Math.ceil(filteredQuestions.length / pageSize));

  return <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
    <div className="space-y-6">
      <div className="rounded-[2rem] border border-violet-100 bg-white/80 p-6 shadow-sm">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="text-sm text-violet-600">Build real coding fluency</p>
            <h3 className="mt-2 text-2xl font-semibold">Coding Practice Library</h3>
          </div>
          <div className="grid gap-4 sm:grid-cols-3 xl:grid-cols-4 xl:items-end">
            <label className="text-sm">
              Topic
              <select value={topic} onChange={(e) => setTopic(e.target.value)} className="mt-1 w-full rounded-2xl border border-violet-200 p-3">
                {topicOptions.map(item => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label className="text-sm">
              Difficulty
              <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="mt-1 w-full rounded-2xl border border-violet-200 p-3">
                {['Easy','Medium','Hard'].map(item => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label className="text-sm">
              Questions
              <input type="number" value={count} min={1} max={20} step={1} onChange={(e) => setCount(Number(e.target.value))} className="mt-1 w-full rounded-2xl border border-violet-200 p-3" />
              <p className="mt-2 text-xs text-slate-400">Choose 1–20 questions. Use arrow keys to change the count.</p>
            </label>
          </div>
        </div>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-500">Generate a large set of topic-focused questions, then pick one to solve in the editor.</p>
          <button onClick={generate} className="rounded-2xl bg-violet-600 px-5 py-3 text-white shadow-lg shadow-violet-200/50">Generate Questions</button>
        </div>
        {questionNotice && <div className="mt-4 rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-700 border border-emerald-200">{questionNotice}</div>}
      </div>

      <div className="rounded-[2rem] border border-violet-100 bg-white/80 p-5 shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <input value={searchText} onChange={(e) => { setSearchText(e.target.value); setPage(1); }} placeholder="Search questions" className="rounded-2xl border border-violet-200 p-3" />
            <select value={filterTopic} onChange={(e) => { setFilterTopic(e.target.value); setPage(1); }} className="rounded-2xl border border-violet-200 p-3">
              <option value="All">All Topics</option>
              {topicOptions.map(item => <option key={item}>{item}</option>)}
            </select>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
            <span>{filteredQuestions.length} results</span>
            <button onClick={() => setPage(prev => Math.max(1, prev - 1))} className="rounded-full border border-violet-200 px-3 py-1">Prev</button>
            <button onClick={() => setPage(prev => Math.min(totalPages, prev + 1))} className="rounded-full border border-violet-200 px-3 py-1">Next</button>
          </div>
        </div>
      </div>

      <div className="grid gap-4">
        {pagedQuestions.map(question => <div key={question.id} className={`rounded-[2rem] border p-5 shadow-sm transition ${selectedQuestion?.id === question.id ? 'border-violet-600 bg-violet-50' : 'border-violet-100 bg-white'}`}>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="space-y-3 cursor-pointer" onClick={() => setSelectedQuestionId(question.id)}>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-violet-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.15em] text-violet-700">{question.topic}</span>
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.15em] text-emerald-700">{question.difficulty}</span>
              </div>
              <h4 className="text-lg font-semibold">{question.title}</h4>
              <p className="text-sm text-slate-600">{question.statement}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => setSelectedQuestionId(question.id)} className="rounded-2xl border border-violet-200 bg-white px-4 py-2 text-sm text-violet-700">Open</button>
              <button onClick={() => toggleBookmark(question.id)} className="rounded-2xl border border-violet-200 px-4 py-2 text-sm">{bookmarked.includes(question.id) ? 'Unbookmark' : 'Bookmark'}</button>
            </div>
          </div>
        </div>)}
      </div>
    </div>

    <div className="space-y-6">
      <div className="rounded-[2rem] border border-violet-100 bg-white/80 p-6 shadow-sm">
        {!selectedQuestion ? <><h3 className="text-xl font-semibold">Selected Question</h3><p className="mt-4 text-slate-500">Generate questions and select one to view the details here.</p></> : <>
          <div className="flex flex-wrap items-center gap-3 text-sm text-slate-500">
            <span className="rounded-full bg-violet-100 px-3 py-1 font-semibold text-violet-700">{selectedQuestion.topic}</span>
            <span className="rounded-full bg-emerald-100 px-3 py-1 font-semibold text-emerald-700">{selectedQuestion.difficulty}</span>
          </div>
          <div className="mt-4 rounded-[1.5rem] bg-slate-50 p-6 shadow-sm">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-2xl font-semibold">{selectedQuestion.title}</h3>
                <p className="mt-2 text-slate-600">{selectedQuestion.statement}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => selectedQuestion && setCode(selectedQuestion.solutionTemplate || code)} className="rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-violet-700 ring-1 ring-violet-100">Solve in Editor</button>
                <button onClick={() => setAiQuestion(`Help me understand how to solve ${selectedQuestion.title}`)} className="rounded-2xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white">Ask AI Mentor</button>
              </div>
            </div>
            <div className="mt-5 grid gap-3 md:grid-cols-2">
              <div className="rounded-2xl bg-white p-4 border border-violet-100">
                <p className="text-sm font-medium">Input / Output</p>
                {selectedQuestion.testCases && selectedQuestion.testCases.length > 0 ? (
                  <div className="mt-2 text-sm text-slate-600 whitespace-pre-wrap">
                    <p><strong>Input:</strong> {JSON.stringify(selectedQuestion.testCases[0].input)}</p>
                    <p className="mt-1"><strong>Output:</strong> {JSON.stringify(selectedQuestion.testCases[0].expected)}</p>
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-slate-600 whitespace-pre-wrap">{selectedQuestion.example}</p>
                )}
                <div className="mt-3 rounded-2xl bg-violet-50 p-3 text-sm text-slate-700">
                  <p className="font-medium">Problem statement</p>
                  <p className="mt-1">{selectedQuestion.problemStatement || selectedQuestion.statement}</p>
                </div>
              </div>
              <div className="rounded-2xl bg-white p-4 border border-violet-100">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">Constraints & Hints</p>
                  <button onClick={() => setShowHint(prev => !prev)} className="text-sm text-violet-600">{showHint ? 'Hide Hint' : 'Show Hint'}</button>
                </div>
                <p className="mt-2 text-sm text-slate-600">{selectedQuestion.constraints}</p>
                <div className="mt-3 rounded-2xl bg-violet-50 p-3 text-sm text-slate-700">
                  <p className="font-medium">Hints</p>
                  <ul className="mt-2 list-disc space-y-1 pl-5">{(selectedQuestion.hints || [selectedQuestion.hint]).map((hint: string) => <li key={hint}>{hint}</li>)}</ul>
                </div>
              </div>
            </div>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-4 text-sm text-slate-500">
            <div className="rounded-2xl bg-white p-4 border border-violet-100"><span className="font-semibold">Time</span><p className="mt-2">{selectedQuestion.expectedTimeComplexity}</p></div>
            <div className="rounded-2xl bg-white p-4 border border-violet-100"><span className="font-semibold">Space</span><p className="mt-2">{selectedQuestion.expectedSpaceComplexity}</p></div>
            <div className="rounded-2xl bg-white p-4 border border-violet-100"><span className="font-semibold">Companies</span><p className="mt-2">{selectedQuestion.companiesAsked?.join(', ')}</p></div>
            <div className="rounded-2xl bg-white p-4 border border-violet-100"><span className="font-semibold">Tags</span><p className="mt-2">{selectedQuestion.companyTags?.join(', ')}</p></div>
          </div>
        </>}
      </div>

      <div className="rounded-[2rem] border border-violet-100 bg-white/80 p-6 shadow-sm">
        <h3 className="text-xl font-semibold">Code Runner & Compiler</h3>
        <label className="text-sm">Language<select value={language} onChange={(e) => setLanguage(e.target.value)} className="mt-1 w-full rounded-2xl border border-violet-200 bg-white/90 p-3 text-slate-500"><option>JavaScript</option><option>Python</option><option>C++</option><option>Java</option></select></label>
        <textarea value={code} onChange={(e) => setCode(e.target.value)} className="mt-4 min-h-[260px] w-full rounded-2xl border border-violet-200 p-4 font-mono text-sm" />
        <div className="mt-4 flex flex-wrap gap-3">
          <button onClick={compile} className="rounded-2xl bg-violet-600 px-4 py-3 text-white">Assess (All Tests)</button>
          <button onClick={runSingle} className="rounded-2xl border border-violet-200 px-4 py-3 text-violet-700">Run (Sample Input)</button>
          <button onClick={() => selectedQuestion && setCode(selectedQuestion.solutionTemplate || code)} className="rounded-2xl border border-violet-200 px-4 py-3 text-violet-700">Reset Template</button>
        </div>
        {compilerOutput && <div className={`mt-4 rounded-2xl p-4 text-sm ${compilationStatus === 'passed' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : compilationStatus === 'failed' ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
          <p className="font-semibold">Result</p>
          <p className="mt-2">{compilerOutput}</p>
        </div>}
        {runOutput && <div className="mt-4 rounded-2xl p-4 text-sm bg-white border border-violet-100">
          <p className="font-semibold">Run Output (sample)</p>
          {runOutput.error ? <p className="mt-2 text-red-600">Error: {runOutput.error}</p> : <>
            <p className="mt-2"><strong>Input:</strong> {JSON.stringify(runOutput.input)}</p>
            <p className="mt-1"><strong>Expected:</strong> {JSON.stringify(runOutput.expected)}</p>
            <p className="mt-1"><strong>Actual:</strong> {JSON.stringify(runOutput.actual)}</p>
            <p className="mt-1"><strong>Passed:</strong> {runOutput.passed ? 'Yes' : 'No'}</p>
          </>}
        </div>}
        {testResults.length > 0 && <div className="mt-4 space-y-3">
          {testResults.map((result, index) => (
            <div key={index} className={`rounded-2xl p-4 text-sm ${result.passed ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
              <p className="font-medium">Test {index + 1}: {result.passed ? 'Passed' : 'Failed'}</p>
              <p className="mt-1">Input: {JSON.stringify(result.input)}</p>
              <p className="mt-1">Expected: {JSON.stringify(result.expected)}</p>
              <p className="mt-1">Actual: {JSON.stringify(result.actual)}</p>
              {result.error && <p className="mt-1">Error: {result.error}</p>}
            </div>
          ))}
        </div>}
      </div>

      <div className="rounded-[2rem] border border-violet-100 bg-white/80 p-6 shadow-sm">
        <h3 className="text-xl font-semibold">AI Coding Coach</h3>
        <p className="mt-2 text-slate-500">Ask the AI for hints, test case help, or implementation ideas for this topic.</p>
        <textarea value={aiQuestion} onChange={(e) => setAiQuestion(e.target.value)} placeholder="Ask the coding coach..." className="mt-4 min-h-[140px] w-full rounded-2xl border border-violet-200 p-4 text-sm" />
        <button onClick={askCodingCoach} disabled={assistantLoading} className="mt-4 rounded-2xl bg-violet-600 px-4 py-3 text-white">Ask AI</button>
        <div className="mt-4 space-y-3">
          {assistantHistory.map((message, index) => <div key={index} className={`rounded-2xl p-4 text-sm ${message.from === 'AI' ? 'bg-violet-50 text-slate-800' : 'bg-white border border-violet-100 text-slate-700'}`}><p className="text-xs text-slate-500">{message.from}</p><p className="mt-1">{message.message}</p></div>)}
        </div>
      </div>
    </div>
  </div>;
}

function AptitudeView() {
  const [category, setCategory] = useState('Quantitative');
  const [difficulty, setDifficulty] = useState('Easy');
  const [count, setCount] = useState('3');
  const [company, setCompany] = useState('Google');
  const [questions, setQuestions] = useState<any[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<any>(null);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const generate = async () => {
    setLoading(true);
    try {
      const data = await api('/api/aptitude/generate', { method: 'POST', body: JSON.stringify({ category, difficulty, count: Number(count), company }) });
      setQuestions(data.questions || []);
      setAnswers({});
      setResult(null);
    } finally {
      setLoading(false);
    }
  };
  const submit = async () => {
    const payload = questions.map((question) => ({ questionId: question.id, selected: answers[question.id], answer: question.answer, explanation: question.explanation }));
    const data = await api('/api/aptitude/submit', { method: 'POST', body: JSON.stringify({ answers: payload, category, difficulty, company }) });
    setResult(data);
    const leaderboardData = await api('/api/aptitude/leaderboard');
    setLeaderboard(leaderboardData.leaderboard || []);
  };
  useEffect(() => {
    api('/api/aptitude/leaderboard').then((data) => setLeaderboard(data.leaderboard || [])).catch(() => {});
  }, []);
  return <div className="space-y-6">
    <div className="rounded-[2rem] border border-violet-100 bg-white/80 p-6 shadow-sm">
      <h3 className="text-xl font-semibold">Company-Specific Aptitude Practice</h3>
      <div className="mt-4 grid gap-4 md:grid-cols-4">
        <label className="text-sm">Category<select value={category} onChange={(e) => setCategory(e.target.value)} className="mt-1 w-full rounded-2xl border border-violet-200 p-3">{['Quantitative','Logical Reasoning','Verbal Ability','Puzzle','Data Interpretation'].map(item => <option key={item}>{item}</option>)}</select></label>
        <label className="text-sm">Difficulty<select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="mt-1 w-full rounded-2xl border border-violet-200 p-3">{['Easy','Medium','Hard'].map(item => <option key={item}>{item}</option>)}</select></label>
        <label className="text-sm">Count<input value={count} onChange={(e) => setCount(e.target.value)} type="number" className="mt-1 w-full rounded-2xl border border-violet-200 p-3" /></label>
        <label className="text-sm">Company<select value={company} onChange={(e) => setCompany(e.target.value)} className="mt-1 w-full rounded-2xl border border-violet-200 p-3">{['Google','Amazon','Microsoft','TCS','Infosys'].map(item => <option key={item}>{item}</option>)}</select></label>
      </div>
      <button onClick={generate} disabled={loading} className="mt-4 rounded-2xl bg-violet-600 px-4 py-3 text-white disabled:opacity-70">{loading ? 'Generating…' : 'Generate Questions'}</button>
    </div>
    <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
      <div className="rounded-[2rem] border border-violet-100 bg-white/80 p-6 shadow-sm">
        <h3 className="text-xl font-semibold">Practice Session</h3>
        <div className="mt-6 space-y-4">{questions.length === 0 ? <p className="text-slate-500">Generate a set of questions to begin your aptitude practice.</p> : questions.map((question) => <div key={question.id} className="rounded-2xl border border-violet-100 p-4"><p className="font-medium">{question.question}</p><div className="mt-3 space-y-2">{question.options.map((option: string) => <button key={option} onClick={() => setAnswers((prev) => ({ ...prev, [question.id]: option }))} className={`block w-full rounded-xl border p-3 text-left text-sm ${answers[question.id] === option ? 'border-violet-600 bg-violet-50 text-violet-700' : 'border-violet-100 bg-white'}`}>{option}</button>)} </div><div className="mt-3 rounded-2xl bg-violet-50 p-3 text-sm text-slate-700"><p className="font-medium">Shortcut</p><p className="mt-1">{question.shortcutFormula}</p></div></div>)} </div>
        {questions.length > 0 && <button onClick={submit} className="mt-4 rounded-2xl border border-violet-200 px-4 py-3">Submit Answers</button>}
        {result && <div className="mt-6 rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-700 border border-emerald-200"><p className="font-semibold">Result</p><p className="mt-2">Score: {result.score}%</p><p className="mt-1">Accuracy: {result.accuracy}</p><p className="mt-1">Performance: {result.performance}</p></div>}
      </div>
      <div className="space-y-6">
        <div className="rounded-[2rem] border border-violet-100 bg-white/80 p-6 shadow-sm">
          <h3 className="text-xl font-semibold">Leaderboard</h3>
          <div className="mt-4 space-y-3">{leaderboard.length === 0 ? <p className="text-sm text-slate-500">Results will appear here after practice attempts.</p> : leaderboard.map((item, index) => <div key={`${item.name}-${index}`} className="flex items-center justify-between rounded-2xl bg-violet-50 p-3 text-sm"><span>{index + 1}. {item.name}</span><span className="font-semibold">{item.score}%</span></div>)}</div>
        </div>
        <div className="rounded-[2rem] border border-violet-100 bg-white/80 p-6 shadow-sm">
          <h3 className="text-xl font-semibold">Why this matters</h3>
          <p className="mt-3 text-sm text-slate-600">Each question includes the correct option, explanation, shortcut approach, and performance hint so the module feels like a real company-prep toolkit rather than placeholder content.</p>
        </div>
      </div>
    </div>
  </div>;
}

function InterviewView() {
  const [category, setCategory] = useState('HR');
  const [questions, setQuestions] = useState<any[]>([]);
  const [role, setRole] = useState('Software Engineer');
  const [difficulty, setDifficulty] = useState('Medium');
  const [duration, setDuration] = useState('10');
  const [session, setSession] = useState<any>(null);
  const [answer, setAnswer] = useState('');
  const generate = async () => {
    const data = await api('/api/interview-prep/generate', { method: 'POST', body: JSON.stringify({ category }) });
    setQuestions(data.questions);
  };
  const startMockInterview = async () => {
    const data = await api('/api/mock-interview/start', { method: 'POST', body: JSON.stringify({ role, difficulty, duration: Number(duration) }) });
    setSession(data.session);
    setAnswer('');
  };
  const submitAnswer = async () => {
    if (!session) return;
    const data = await api('/api/mock-interview/answer', { method: 'POST', body: JSON.stringify({ sessionId: session.id, answer }) });
    setSession(data.session);
    setAnswer('');
  };
  return <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
    <div className="rounded-[2rem] border border-violet-100 bg-white/80 p-6 shadow-sm">
      <h3 className="text-xl font-semibold">Interview Preparation</h3>
      <div className="mt-4"><label className="text-sm">Category<select value={category} onChange={(e) => setCategory(e.target.value)} className="mt-1 w-full rounded-2xl border border-violet-200 p-3">{['HR','Java','Python','SQL','DBMS','Operating System','Computer Networks','OOPS','Web Development','React','Node','JavaScript'].map(item => <option key={item}>{item}</option>)}</select></label></div>
      <button onClick={generate} className="mt-4 rounded-2xl bg-violet-600 px-4 py-3 text-white">Generate Questions</button>
      <div className="mt-6 space-y-4">{questions.map(question => <div key={question.id} className="rounded-2xl border border-violet-100 p-4"><p className="font-medium">{question.question}</p><p className="mt-3 text-sm text-slate-600">Sample answer: {question.sampleAnswer}</p><p className="mt-2 text-sm text-slate-500">Tips: {question.tips}</p></div>)} </div>
    </div>
    <div className="rounded-[2rem] border border-violet-100 bg-white/80 p-6 shadow-sm">
      <h3 className="text-xl font-semibold">AI Mock Interview</h3>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <label className="text-sm">Role<select value={role} onChange={(e) => setRole(e.target.value)} className="mt-1 w-full rounded-2xl border border-violet-200 p-3">{['Software Engineer','Full Stack Developer','Data Scientist','Frontend Developer'].map(item => <option key={item}>{item}</option>)}</select></label>
        <label className="text-sm">Difficulty<select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="mt-1 w-full rounded-2xl border border-violet-200 p-3">{['Easy','Medium','Hard'].map(item => <option key={item}>{item}</option>)}</select></label>
        <label className="text-sm">Duration<select value={duration} onChange={(e) => setDuration(e.target.value)} className="mt-1 w-full rounded-2xl border border-violet-200 p-3">{['5','10','15'].map(item => <option key={item}>{item}</option>)}</select></label>
      </div>
      <button onClick={startMockInterview} className="mt-4 rounded-2xl bg-violet-600 px-4 py-3 text-white">Start Mock Interview</button>
      {session && <div className="mt-6 rounded-2xl bg-violet-50 p-4">
        <p className="text-sm text-violet-600">Question {session.currentIndex + 1}/{session.questions.length}</p>
        <p className="mt-2 font-medium">{session.questions[session.currentIndex]?.question}</p>
        <textarea value={answer} onChange={(e) => setAnswer(e.target.value)} className="mt-4 min-h-[140px] w-full rounded-2xl border border-violet-200 p-3" placeholder="Type your answer here" />
        <button onClick={submitAnswer} className="mt-3 rounded-2xl border border-violet-200 px-4 py-3">Submit Answer</button>
        {session.feedback && <p className="mt-4 text-sm text-slate-600">Feedback: {session.feedback}</p>}
      </div>}
    </div>
  </div>;
}

function ResumeView() {
  const [resumeText, setResumeText] = useState('Built React and Node.js projects, used SQL and Git, and practiced DSA for placement preparation.');
  const [analysis, setAnalysis] = useState<any>(null);
  const analyze = async () => {
    const data = await api('/api/resume/analyze', { method: 'POST', body: JSON.stringify({ resumeText }) });
    setAnalysis(data.analysis);
  };
  return <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
    <div className="rounded-[2rem] border border-violet-100 bg-white/80 p-6 shadow-sm">
      <h3 className="text-xl font-semibold">Upload or Paste Resume</h3>
      <textarea value={resumeText} onChange={(e) => setResumeText(e.target.value)} className="mt-4 min-h-[220px] w-full rounded-2xl border border-violet-200 p-3" />
      <button onClick={analyze} className="mt-4 rounded-2xl bg-violet-600 px-4 py-3 text-white">Analyze Resume</button>
    </div>
    <div className="rounded-[2rem] border border-violet-100 bg-white/80 p-6 shadow-sm">
      <h3 className="text-xl font-semibold">AI Resume Feedback</h3>
      {analysis ? <div className="mt-4 space-y-3"><div className="rounded-2xl bg-violet-50 p-4"><p className="font-medium">ATS Score</p><p className="text-2xl font-semibold">{analysis.atsScore}</p></div><div className="rounded-2xl bg-violet-50 p-4"><p className="font-medium">Skills</p><p className="text-sm text-slate-600">{analysis.extractedData?.skills?.join(', ')}</p></div><div className="rounded-2xl bg-violet-50 p-4"><p className="font-medium">Suggestions</p><ul className="mt-2 list-disc pl-5 text-sm text-slate-600">{analysis.suggestions?.map((item: string) => <li key={item}>{item}</li>)}</ul></div></div> : <p className="mt-4 text-slate-500">Your analysis will appear here.</p>}
    </div>
  </div>;
}

function ProgressView({ dashboard }: { dashboard: DashboardData | null }) {
  const exportReport = () => {
    const report = `PlacementPilot Progress Report\n\nSolved Questions: ${dashboard?.stats?.solvedQuestions || 0}\nMock Interviews: ${dashboard?.stats?.mockInterviews || 0}\nCompletion: ${dashboard?.stats?.completion || 0}%`;
    const blob = new Blob([report], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'placementpilot-progress.txt';
    link.click();
    URL.revokeObjectURL(url);
  };
  return <div className="rounded-[2rem] border border-violet-100 bg-white/80 p-6 shadow-sm">
    <div className="flex items-center justify-between gap-3">
      <h3 className="text-xl font-semibold">Progress Tracker</h3>
      <button onClick={exportReport} className="rounded-2xl border border-violet-200 px-4 py-2 text-sm">Export Report</button>
    </div>
    <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">{[
      ['Solved Questions', dashboard?.stats?.solvedQuestions || 0],
      ['Mock Interviews', dashboard?.stats?.mockInterviews || 0],
      ['Aptitude Score', dashboard?.stats?.aptitudeScore || 0],
      ['Interview Score', dashboard?.stats?.interviewScore || 0]
    ].map(([label, value]) => <div key={label} className="rounded-2xl bg-violet-50 p-4"><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-3xl font-semibold">{value}</p></div>)} </div>
    <div className="mt-8 grid gap-6 lg:grid-cols-2">
      <div className="rounded-2xl border border-violet-100 p-4"><h4 className="font-semibold">Weekly Progress</h4><div className="mt-3 h-24 rounded-2xl bg-gradient-to-r from-violet-100 to-violet-50" /></div>
      <div className="rounded-2xl border border-violet-100 p-4"><h4 className="font-semibold">Monthly Progress</h4><div className="mt-3 h-24 rounded-2xl bg-gradient-to-r from-fuchsia-100 to-violet-50" /></div>
    </div>
  </div>;
}

function SkillGapView({ gap }: { gap: any }) {
  return <div className="rounded-[2rem] border border-violet-100 bg-white/80 p-6 shadow-sm">
    <h3 className="text-xl font-semibold">AI Skill Gap Analysis</h3>
    {!gap ? <p className="mt-4 text-slate-500">Complete your profile and resume analysis to see personalized skill gaps.</p> : <div className="mt-6 space-y-6">
      <div className="rounded-2xl bg-violet-50 p-4"><p className="font-medium">Current Skills</p><p className="mt-2 text-sm text-slate-600">{gap.currentSkills?.join(', ') || 'No skills detected yet.'}</p></div>
      <div className="rounded-2xl bg-violet-50 p-4"><p className="font-medium">Missing Skills</p><p className="mt-2 text-sm text-slate-600">{gap.missingSkills?.join(', ') || 'No missing skills detected.'}</p></div>
      <div className="rounded-2xl bg-violet-50 p-4"><p className="font-medium">Recommended Roadmap</p><ul className="mt-3 list-disc pl-5 text-sm text-slate-600">{gap.roadmap?.map((item: any) => <li key={item.skill}>{item.skill} — {item.priority} priority, {item.estimatedDays} days</li>)}</ul></div>
    </div>}</div>;
}

function StudyPlanView({ studyPlan, refresh }: { studyPlan: any; refresh: () => void }) {
  const [days, setDays] = useState('15');
  const [codingLevel, setCodingLevel] = useState('Medium');
  const [aptitudeLevel, setAptitudeLevel] = useState('Medium');
  const [communicationLevel, setCommunicationLevel] = useState('Medium');
  const [message, setMessage] = useState('');

  const createPlan = async () => {
    await api('/api/study-plan', { method: 'POST', body: JSON.stringify({ days: Number(days), codingLevel, aptitudeLevel, communicationLevel }) });
    setMessage('Study plan saved.');
    refresh();
  };

  return <div className="space-y-6">
    <div className="rounded-[2rem] border border-violet-100 bg-white/80 p-6 shadow-sm">
      <h3 className="text-xl font-semibold">Create Your Study Plan</h3>
      <div className="mt-6 grid gap-4 md:grid-cols-4">
        <label className="text-sm">Days<select value={days} onChange={(e) => setDays(e.target.value)} className="mt-1 w-full rounded-2xl border border-violet-200 p-3">{['15','30','45','60','90'].map(item => <option key={item}>{item}</option>)}</select></label>
        <label className="text-sm">Coding Level<select value={codingLevel} onChange={(e) => setCodingLevel(e.target.value)} className="mt-1 w-full rounded-2xl border border-violet-200 p-3">{['Easy','Medium','Hard'].map(item => <option key={item}>{item}</option>)}</select></label>
        <label className="text-sm">Aptitude Level<select value={aptitudeLevel} onChange={(e) => setAptitudeLevel(e.target.value)} className="mt-1 w-full rounded-2xl border border-violet-200 p-3">{['Easy','Medium','Hard'].map(item => <option key={item}>{item}</option>)}</select></label>
        <label className="text-sm">Communication Level<select value={communicationLevel} onChange={(e) => setCommunicationLevel(e.target.value)} className="mt-1 w-full rounded-2xl border border-violet-200 p-3">{['Easy','Medium','Hard'].map(item => <option key={item}>{item}</option>)}</select></label>
      </div>
      <button onClick={createPlan} className="mt-4 rounded-2xl bg-violet-600 px-4 py-3 text-white">Create Study Plan</button>
      {message && <p className="mt-3 text-sm text-green-700">{message}</p>}
    </div>
    <div className="rounded-[2rem] border border-violet-100 bg-white/80 p-6 shadow-sm">
      <h3 className="text-xl font-semibold">Your Study Plan</h3>
      {!studyPlan ? <p className="mt-4 text-slate-500">No study plan available. Create one to get started.</p> : <div className="mt-6 space-y-4">
        <p className="text-sm text-slate-500">{studyPlan.totalDays} days • Coding {studyPlan.codingLevel}, Aptitude {studyPlan.aptitudeLevel}, Communication {studyPlan.communicationLevel}</p>
        <div className="grid gap-3">{studyPlan.tasks?.slice(0, 10).map((task: any) => <div key={task.id} className="rounded-2xl border border-violet-100 p-4"><p className="font-medium">{task.date}: {task.title}</p><p className="mt-1 text-sm text-slate-500">{task.status} • {task.estimatedMinutes} min</p></div>)}</div>
      </div>}
    </div>
  </div>;
}

function CommunicationView() {
  const [category, setCategory] = useState('General');
  const [sessionQuestions, setSessionQuestions] = useState<any[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedQuestionIndex, setSelectedQuestionIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState<any>(null);
  const pageSize = 4;

  const generateSession = () => {
    const questions = Array.from({ length: 10 }, (_, index) => ({
      id: `comm-${category}-${index + 1}`,
      question: `${category} speaking prompt ${index + 1}: Describe a time when you ${category === 'General' ? 'handled a challenging situation at work or school' : `showed strong ${category.toLowerCase()}`}.`,
      prompt: category === 'General' ? 'Tell your answer in a structured way.' : `Speak about ${category.toLowerCase()} clearly and confidently.`
    }));
    setSessionQuestions(questions);
    setCurrentPage(1);
    setSelectedQuestionIndex(0);
    setAnswer('');
    setFeedback(null);
  };

  const evaluate = async () => {
    if (!sessionQuestions[selectedQuestionIndex]) return;
    const data = await api('/api/communication/evaluate', { method: 'POST', body: JSON.stringify({ answer }) });
    setFeedback(data);
  };

  const currentQuestions = sessionQuestions.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return <div className="rounded-[2rem] border border-violet-100 bg-white/80 p-6 shadow-sm">
    <h3 className="text-xl font-semibold">Communication Session</h3>
    <div className="mt-4 grid gap-4 md:grid-cols-3">
      <label className="text-sm">Category<select value={category} onChange={(e) => setCategory(e.target.value)} className="mt-1 w-full rounded-2xl border border-violet-200 p-3">{['General','Leadership','Teamwork','Problem Solving','Customer Service'].map(item => <option key={item}>{item}</option>)}</select></label>
      <div className="text-sm"><p className="font-medium">Questions per session</p><p className="mt-2 text-slate-500">10 prompts, shown 4 at a time.</p></div>
      <button onClick={generateSession} className="rounded-2xl bg-violet-600 px-4 py-3 text-white">Start Communication Session</button>
    </div>

    {sessionQuestions.length > 0 && <>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {currentQuestions.map((question, index) => <div key={question.id} className={`rounded-2xl border p-4 ${selectedQuestionIndex === (currentPage - 1) * pageSize + index ? 'border-violet-600 bg-violet-50' : 'border-violet-100 bg-white'}`} onClick={() => setSelectedQuestionIndex((currentPage - 1) * pageSize + index)}>
          <p className="font-medium">Question {(currentPage - 1) * pageSize + index + 1}</p>
          <p className="mt-2 text-slate-600">{question.question}</p>
        </div>)}
      </div>
      <div className="mt-4 flex items-center justify-between gap-3">
        <button onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))} disabled={currentPage === 1} className="rounded-2xl border border-violet-200 px-4 py-3">Prev</button>
        <p className="text-sm text-slate-500">Page {currentPage} of {Math.ceil(sessionQuestions.length / pageSize)}</p>
        <button onClick={() => setCurrentPage(prev => Math.min(Math.ceil(sessionQuestions.length / pageSize), prev + 1))} disabled={currentPage === Math.ceil(sessionQuestions.length / pageSize)} className="rounded-2xl border border-violet-200 px-4 py-3">Next</button>
      </div>
      <div className="mt-6 rounded-2xl bg-violet-50 p-6">
        <p className="text-sm text-violet-600">Answer the selected prompt below.</p>
        <p className="mt-3 font-medium">{sessionQuestions[selectedQuestionIndex]?.question}</p>
        <textarea value={answer} onChange={(e) => setAnswer(e.target.value)} className="mt-4 min-h-[180px] w-full rounded-2xl border border-violet-200 p-4" placeholder="Type your speaking answer here..." />
        <button onClick={evaluate} className="mt-4 rounded-2xl bg-violet-600 px-4 py-3 text-white">Evaluate Speaking Answer</button>
      </div>
      {feedback && <div className="mt-6 rounded-2xl bg-white p-4 border border-violet-100 text-sm text-slate-700">
        <p className="font-medium">AI Feedback</p>
        <p className="mt-2">Overall Score: {feedback.feedback?.overall}</p>
        <p className="mt-2">Grammar issues: {feedback.feedback?.grammarIssues?.join(', ') || 'None'}</p>
        <p className="mt-2">Rewrite suggestion: {feedback.rewrite}</p>
      </div>}
    </>}
  </div>;
}

function ChatView({ chatHistory, chatInput, setChatInput, setChatHistory }: { chatHistory: Array<{ from: string; message: string }>; chatInput: string; setChatInput: (value: string) => void; setChatHistory: React.Dispatch<React.SetStateAction<Array<{ from: string; message: string }>>> }) {
  const sendMessage = async () => {
    if (!chatInput.trim()) return;
    const userMessage = { from: 'You', message: chatInput };
    setChatHistory(prev => [...prev, userMessage]);
    const data = await api('/api/chat', { method: 'POST', body: JSON.stringify({ message: chatInput }) });
    setChatHistory(prev => [...prev, { from: 'You', message: chatInput }, { from: 'AI', message: String(data.reply) }]);
    setChatInput('');
  };
  return <div className="rounded-[2rem] border border-violet-100 bg-white/80 p-6 shadow-sm">
    <h3 className="text-xl font-semibold">AI Chat Assistant</h3>
    <div className="mt-4 h-[320px] space-y-3 overflow-y-auto rounded-3xl border border-violet-100 bg-violet-50 p-4">
      {chatHistory.length === 0 ? <p className="text-sm text-slate-500">Ask the AI about coding, resumes, aptitude, or interviews.</p> : chatHistory.map((message, index) => <div key={index} className={`rounded-2xl p-4 ${message.from === 'AI' ? 'bg-white text-slate-800' : 'bg-violet-100 text-slate-800'}`}><p className="text-xs text-slate-500">{message.from}</p><p className="mt-2 text-sm">{message.message}</p></div>)}
    </div>
    <div className="mt-4 flex gap-3">
      <input value={chatInput} onChange={(e) => setChatInput(e.target.value)} placeholder="Ask the AI anything..." className="flex-1 rounded-2xl border border-violet-200 p-3" />
      <button onClick={sendMessage} className="rounded-2xl bg-violet-600 px-4 py-3 text-white">Send</button>
    </div>
  </div>;
}

function AdminView() {
  const [report, setReport] = useState<Record<string, any> | null>(null);
  const [adminData, setAdminData] = useState<{ users?: Array<{ id: string; fullName: string; email: string; role: string }> } | null>(null);
  const [questionType, setQuestionType] = useState('coding');
  const [questionPayload, setQuestionPayload] = useState('');

  const loadAdmin = async () => {
    const [overview, users] = await Promise.all([api('/api/admin/reports/overview'), api('/api/admin/users')]);
    setReport(overview);
    setAdminData(users);
  };

  useEffect(() => {
    loadAdmin();
  }, []);

  const addQuestion = async () => {
    try {
      const question = JSON.parse(questionPayload);
      await api('/api/admin/add-question', { method: 'POST', body: JSON.stringify({ type: questionType, question }) });
      setQuestionPayload('');
      loadAdmin();
    } catch (error) {
      alert('Invalid JSON question payload');
    }
  };

  return <div className="space-y-6">
    <div className="rounded-[2rem] border border-violet-100 bg-white/80 p-6 shadow-sm">
      <h3 className="text-xl font-semibold">Admin Overview</h3>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        {report ? Object.entries(report).map(([key, value]) => <div key={key} className="rounded-2xl bg-violet-50 p-4"><p className="text-sm text-slate-500">{key}</p><p className="mt-2 text-2xl font-semibold">{String(value)}</p></div>) : <p className="text-sm text-slate-500">Loading overview…</p>}
      </div>
    </div>
    <div className="rounded-[2rem] border border-violet-100 bg-white/80 p-6 shadow-sm">
      <h3 className="text-xl font-semibold">Manage Questions</h3>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <label className="text-sm">Type<select value={questionType} onChange={(e) => setQuestionType(e.target.value)} className="mt-1 w-full rounded-2xl border border-violet-200 p-3"><option value="coding">Coding</option><option value="aptitude">Aptitude</option></select></label>
        <label className="text-sm col-span-2">
          Payload
          <textarea value={questionPayload} onChange={(e) => setQuestionPayload(e.target.value)} className="mt-1 h-40 w-full rounded-2xl border border-violet-200 p-3" placeholder='{"title":"New Question","topic":"Arrays","difficulty":"Easy","company":"Amazon","statement":"Describe a simple array problem","example":"Input/Output","constraints":"O(n)","hint":"Use a loop","expectedTimeComplexity":"O(n)","expectedSpaceComplexity":"O(1)","companiesAsked":["Amazon"]}' />
        </label>
      </div>
      <button onClick={addQuestion} className="mt-4 rounded-2xl bg-violet-600 px-4 py-3 text-white">Add Question</button>
    </div>
    <div className="rounded-[2rem] border border-violet-100 bg-white/80 p-6 shadow-sm">
      <h3 className="text-xl font-semibold">User Accounts</h3>
      <div className="mt-4 space-y-3">
        {adminData?.users?.map((adminUser: any) => <div key={adminUser.id} className="rounded-2xl bg-white p-4 shadow-sm"><p className="font-medium">{adminUser.fullName}</p><p className="text-sm text-slate-500">{adminUser.email} • {adminUser.role}</p></div>)}
        {!adminData?.users?.length && <p className="text-sm text-slate-500">No users available yet.</p>}
      </div>
    </div>
  </div>;
}

function ProfileView({ profile, onSaved }: { profile: Profile | null; onSaved: () => void }) {
  const [form, setForm] = useState<Profile>(profile || {});

  useEffect(() => {
    setForm(profile || {});
  }, [profile]);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    await api('/api/profile', { method: 'POST', body: JSON.stringify({ ...form, skills: form.skills || [] }) });
    onSaved();
  };

  return <form onSubmit={save} className="rounded-[2rem] border border-violet-100 bg-white/80 p-6 shadow-sm">
    <h3 className="text-xl font-semibold">Edit Profile</h3>
    <div className="mt-6 grid gap-4 md:grid-cols-2">
      {[
        ['name', 'Name'], ['college', 'College'], ['department', 'Department'], ['academicYear', 'Year'], ['targetCompany', 'Target Company'], ['targetRole', 'Target Role'], ['github', 'GitHub'], ['linkedin', 'LinkedIn']
      ].map(([key, label]) => <label key={key} className="text-sm">{label}<input value={(form as any)[key] || ''} onChange={(e) => setForm({ ...form, [key]: e.target.value } as Profile)} className="mt-1 w-full rounded-2xl border border-violet-200 p-3" /></label>)}
    </div>
    <label className="mt-4 block text-sm">Skills<input value={(form.skills || []).join(', ')} onChange={(e) => setForm({ ...form, skills: e.target.value.split(',').map(item => item.trim()).filter(Boolean) })} className="mt-1 w-full rounded-2xl border border-violet-200 p-3" /></label>
    <button className="mt-6 rounded-2xl bg-violet-600 px-4 py-3 text-white">Save Profile</button>
  </form>;
}

function SettingsView({ onSaved }: { onSaved: () => void }) {
  const [theme, setTheme] = useState('light');
  const [notifications, setNotifications] = useState(true);
  const save = async () => { await api('/api/settings', { method: 'POST', body: JSON.stringify({ theme, notifications }) }); onSaved(); };
  return <div className="rounded-[2rem] border border-violet-100 bg-white/80 p-6 shadow-sm">
    <h3 className="text-xl font-semibold">Settings</h3>
    <div className="mt-6 space-y-4">
      <label className="flex items-center justify-between rounded-2xl border border-violet-100 p-4"><span>Dark mode</span><input type="checkbox" checked={theme === 'dark'} onChange={() => setTheme(theme === 'dark' ? 'light' : 'dark')} /></label>
      <label className="flex items-center justify-between rounded-2xl border border-violet-100 p-4"><span>Notifications</span><input type="checkbox" checked={notifications} onChange={() => setNotifications(!notifications)} /></label>
      <button onClick={save} className="rounded-2xl bg-violet-600 px-4 py-3 text-white">Save Preferences</button>
    </div>
  </div>;
}

export default App;
