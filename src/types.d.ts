export type User = {
  id: string;
  fullName: string;
  email: string;
  role: string;
  photoUrl?: string;
};

export type Profile = {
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
  interviewDate?: string;
  settings?: { theme?: string; notifications?: boolean };
};

export type DashboardData = {
  stats: {
    solvedQuestions: number;
    streak: number;
    completion: number;
    mockInterviews: number;
    aptitudeScore?: number;
    interviewScore?: number;
    readiness?: number;
    atsScore?: number;
    codingScore?: number;
    communicationScore?: number;
  };
  recentActivity: Array<{ title: string; detail: string }>;
  goals: string[];
  quickActions: string[];
  companyInsights?: {
    process: string[];
    difficulty: string;
    latestPattern: string;
    recommendedTopics: string[];
  };
  daysRemaining?: number | null;
  gap?: {
    missingSkills?: string[];
    weakAreas?: string[];
    strongAreas?: string[];
    suggestions?: string[];
    roadmap?: Array<{ skill: string; estimatedDays: number; priority: string; suggestion: string }>;
  };
  resumeAnalysis?: { atsScore?: number; suggestions?: string[] };
  progress?: { weekly?: number[]; monthly?: number[] };
};
