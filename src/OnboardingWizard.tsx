import { useEffect, useMemo, useState } from 'react';
import { Search, Sparkles, CheckCircle2, ArrowRight, BrainCircuit, BriefcaseBusiness } from 'lucide-react';

type OnboardingWizardProps = {
  profile: any;
  selectedCompany: string;
  setSelectedCompany: (value: string) => void;
  targetRole: string;
  setTargetRole: (value: string) => void;
  duration: string;
  setDuration: (value: string) => void;
  skillAssessment: string[];
  setSkillAssessment: (value: string[]) => void;
  onboardingStep: number;
  setOnboardingStep: (step: number) => void;
  saveDraft: (updates: Record<string, any>) => Promise<void>;
  saveOnboarding: () => Promise<void>;
  summaryData: any;
};

const companyOptions = [
  'Google','Microsoft','Amazon','Apple','Meta','Netflix','Adobe','Oracle','IBM','Intel','NVIDIA','Cisco','Accenture','Capgemini','TCS','Infosys','Wipro','HCL','Cognizant','Zoho','Freshworks','PayPal','ServiceNow','SAP','Salesforce','VMware','Dell','HPE','Y','Deloitte'
];

const roleOptions = [
  'Software Engineer','Backend Developer','Frontend Developer','Full Stack Developer','Java Developer','Python Developer','Data Analyst','Data Engineer','AI Engineer','ML Engineer','Cloud Engineer','DevOps Engineer','Cyber Security','QA Engineer'
];

const durationOptions = ['5 Days','15 Days','30 Days','60 Days','90 Days'];
const skillOptions = ['Coding','Aptitude','Communication','DBMS','OS','CN','OOPS'];

export default function OnboardingWizard({
  profile,
  selectedCompany,
  setSelectedCompany,
  targetRole,
  setTargetRole,
  duration,
  setDuration,
  skillAssessment,
  setSkillAssessment,
  onboardingStep,
  setOnboardingStep,
  saveDraft,
  saveOnboarding,
  summaryData
}: OnboardingWizardProps) {
  const [companySearch, setCompanySearch] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [loadingStep, setLoadingStep] = useState(false);

  const filteredCompanies = useMemo(() => companyOptions.filter((company) => company.toLowerCase().includes(companySearch.toLowerCase())), [companySearch]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (onboardingStep !== 1 || !isDropdownOpen) return;
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setHighlightedIndex((prev) => (prev < filteredCompanies.length - 1 ? prev + 1 : prev));
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : -1));
      } else if (event.key === 'Enter' && highlightedIndex >= 0) {
        event.preventDefault();
        setSelectedCompany(filteredCompanies[highlightedIndex]);
        setIsDropdownOpen(false);
        setHighlightedIndex(-1);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [filteredCompanies, highlightedIndex, isDropdownOpen, onboardingStep, setSelectedCompany]);

  const saveCurrentStep = async () => {
    setLoadingStep(true);
    try {
      const updates: Record<string, any> = {};
      if (selectedCompany) updates.targetCompany = selectedCompany;
      if (targetRole) updates.targetRole = targetRole;
      if (duration) updates.duration = duration;
      if (skillAssessment.length) updates.skillAssessment = skillAssessment;
      await saveDraft(updates);
    } finally {
      setLoadingStep(false);
    }
  };

  const toggleSkill = (skill: string) => {
    setSkillAssessment(skillAssessment.includes(skill) ? skillAssessment.filter((item) => item !== skill) : [...skillAssessment, skill]);
  };

  const nextStep = async () => {
    if (onboardingStep === 1 && !selectedCompany) return;
    if (onboardingStep === 2 && !targetRole) return;
    if (onboardingStep === 3 && !duration) return;
    if (onboardingStep === 4 && skillAssessment.length === 0) return;
    await saveCurrentStep();
    setOnboardingStep(onboardingStep + 1);
  };

  const stepHeader = (title: string, subtitle: string) => (
    <div className="mb-6">
      <p className="text-sm font-semibold uppercase tracking-[0.24em] text-violet-600">Step {onboardingStep} / 5</p>
      <h2 className="mt-2 text-3xl font-semibold text-slate-900">{title}</h2>
      <p className="mt-2 text-slate-600">{subtitle}</p>
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="rounded-[2rem] border border-violet-100 bg-white/80 p-8 shadow-xl">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-violet-600">Onboarding</p>
            <h1 className="mt-2 text-3xl font-semibold text-slate-900">Create your placement blueprint</h1>
            <p className="mt-2 text-slate-600">Complete each step to generate a personalized dashboard and skill gap plan.</p>
          </div>
          <div className="rounded-3xl bg-violet-50 px-4 py-3 text-sm text-violet-700">{profile?.name || 'New student'} • {selectedCompany || 'Target company pending'}</div>
        </div>
      </div>

      {onboardingStep === 1 && (
        <div className="rounded-[2rem] border border-violet-100 bg-white/80 p-8 shadow-xl">
          {stepHeader('Choose your target company', 'Search from the leading IT employers and we’ll save your choice automatically.')}
          <div className="relative max-w-2xl">
            <Search size={18} className="absolute left-4 top-4 text-slate-400" />
            <input
              value={companySearch}
              onChange={(event) => { setCompanySearch(event.target.value); setIsDropdownOpen(true); setHighlightedIndex(-1); }}
              onFocus={() => setIsDropdownOpen(true)}
              onBlur={() => window.setTimeout(() => setIsDropdownOpen(false), 200)}
              placeholder="Search top companies"
              className="w-full rounded-3xl border border-violet-200 bg-white py-4 pl-12 pr-4 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
            {isDropdownOpen && filteredCompanies.length > 0 && (
              <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-72 overflow-y-auto rounded-2xl border border-violet-200 bg-white shadow-lg">
                {filteredCompanies.map((company, index) => (
                  <button key={company} onMouseEnter={() => setHighlightedIndex(index)} onClick={() => { setSelectedCompany(company); setCompanySearch(''); setIsDropdownOpen(false); setHighlightedIndex(-1); }} className={`flex w-full items-center justify-between px-4 py-3 text-left text-sm ${highlightedIndex === index ? 'bg-violet-600 text-white' : 'hover:bg-violet-50'}`}>
                    <span>{company}</span>
                    {selectedCompany === company && <CheckCircle2 size={16} />}
                  </button>
                ))}
              </div>
            )}
          </div>
          {selectedCompany && <div className="mt-6 rounded-2xl bg-violet-50 p-4 text-sm text-violet-700">Selected company: <span className="font-semibold">{selectedCompany}</span></div>}
        </div>
      )}

      {onboardingStep === 2 && (
        <div className="rounded-[2rem] border border-violet-100 bg-white/80 p-8 shadow-xl">
          {stepHeader('Choose your target role', 'Select the role you want to prepare for so your plan is tailored.')}
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {roleOptions.map((role) => (
              <button key={role} onClick={() => setTargetRole(role)} className={`rounded-2xl border p-4 text-left transition ${targetRole === role ? 'border-violet-600 bg-violet-50 text-violet-700' : 'border-violet-100 hover:border-violet-200'}`}>
                <div className="flex items-center gap-2"><BriefcaseBusiness size={16} /> <span className="font-medium">{role}</span></div>
              </button>
            ))}
          </div>
          {targetRole && <div className="mt-6 rounded-2xl bg-violet-50 p-4 text-sm text-violet-700">Target role: <span className="font-semibold">{targetRole}</span></div>}
        </div>
      )}

      {onboardingStep === 3 && (
        <div className="rounded-[2rem] border border-violet-100 bg-white/80 p-8 shadow-xl">
          {stepHeader('Choose your preparation duration', 'Set the length of your sprint so the roadmap stays realistic.')}
          <div className="grid gap-4 md:grid-cols-5">
            {durationOptions.map((option) => (
              <button key={option} onClick={() => setDuration(option)} className={`rounded-2xl border p-4 text-left transition ${duration === option ? 'border-violet-600 bg-violet-50 text-violet-700' : 'border-violet-100 hover:border-violet-200'}`}>
                {option}
              </button>
            ))}
          </div>
          {duration && <div className="mt-6 rounded-2xl bg-violet-50 p-4 text-sm text-violet-700">Selected duration: <span className="font-semibold">{duration}</span></div>}
        </div>
      )}

      {onboardingStep === 4 && (
        <div className="rounded-[2rem] border border-violet-100 bg-white/80 p-8 shadow-xl">
          {stepHeader('Skill assessment', 'Choose the topics you want to focus on before we generate your gap analysis.')}
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {skillOptions.map((skill) => (
              <button key={skill} onClick={() => toggleSkill(skill)} className={`rounded-2xl border p-4 text-left transition ${skillAssessment.includes(skill) ? 'border-violet-600 bg-violet-50 text-violet-700' : 'border-violet-100 hover:border-violet-200'}`}>
                <div className="flex items-center gap-2"><BrainCircuit size={16} /> <span className="font-medium">{skill}</span></div>
              </button>
            ))}
          </div>
          {skillAssessment.length > 0 && <div className="mt-6 flex flex-wrap gap-2">{skillAssessment.map((skill) => <span key={skill} className="rounded-full bg-violet-100 px-3 py-2 text-sm text-violet-700">{skill}</span>)}</div>}
        </div>
      )}

      {onboardingStep === 5 && (
        <div className="rounded-[2rem] border border-violet-100 bg-white/80 p-8 shadow-xl">
          {stepHeader('Summary and AI skill gap', 'Review your choices and generate the best next steps for your dashboard.')}
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-2xl bg-violet-50 p-5">
              <p className="text-sm font-semibold text-violet-700">Selection summary</p>
              <ul className="mt-3 space-y-2 text-sm text-slate-700">
                <li><span className="font-medium">Company:</span> {selectedCompany || 'Not selected'}</li>
                <li><span className="font-medium">Role:</span> {targetRole || 'Not selected'}</li>
                <li><span className="font-medium">Duration:</span> {duration || 'Not selected'}</li>
                <li><span className="font-medium">Focus areas:</span> {skillAssessment.length ? skillAssessment.join(', ') : 'None selected'}</li>
              </ul>
            </div>
            <div className="rounded-2xl border border-violet-100 p-5">
              <p className="text-sm font-semibold text-violet-700">AI-generated skill gap</p>
              {summaryData ? (
                <ul className="mt-3 space-y-2 text-sm text-slate-700">
                  {summaryData.weakAreas?.slice(0, 6).map((item: string) => <li key={item} className="rounded-xl bg-amber-50 px-3 py-2">{item}</li>)}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-slate-600">Your personalized recommendations will appear after saving onboarding.</p>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3 rounded-[2rem] border border-violet-100 bg-white/80 p-6 shadow-xl sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-600">Your preferences save automatically as you move through the wizard.</p>
        <div className="flex gap-3">
          {onboardingStep > 1 && <button onClick={() => setOnboardingStep(onboardingStep - 1)} className="rounded-2xl border border-violet-200 px-5 py-3 text-sm hover:bg-violet-50">Back</button>}
          {onboardingStep < 5 ? (
            <button onClick={() => void nextStep()} disabled={loadingStep} className="flex items-center gap-2 rounded-2xl bg-violet-600 px-5 py-3 text-sm text-white disabled:opacity-70">
              {loadingStep ? 'Saving…' : 'Next'} <ArrowRight size={16} />
            </button>
          ) : (
            <button onClick={() => void saveOnboarding()} className="rounded-2xl bg-violet-600 px-5 py-3 text-sm text-white">Save & Go to Dashboard</button>
          )}
        </div>
      </div>
    </div>
  );
}

