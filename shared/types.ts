export type UserRole = 'admin' | 'manager' | 'faculty' | 'student';

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Admin',
  manager: 'Manager / HOD',
  faculty: 'Employee / Faculty',
  student: 'Student / User',
};

export type ComplaintStatus = 'Submitted' | 'In Progress' | 'Resolved';

export type ComplaintCategory =
  | 'Infrastructure'
  | 'Wi-Fi & IT'
  | 'Academic'
  | 'Hostel & Mess'
  | 'Cleanliness'
  | 'Safety'
  | 'Others';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department: string;
  rollNumber?: string;
  phone?: string;
  status: 'Active' | 'Suspended';
  createdAt: string;
}

export interface ComplaintTimeline {
  submittedAt: string;
  inProgressAt?: string;
  resolvedAt?: string;
}

export interface ComplaintRecord {
  id: string;
  complaintCode: string;
  title: string;
  category: ComplaintCategory;
  location: string;
  description: string;
  status: ComplaintStatus;
  priority: 'Low' | 'Medium' | 'High';
  remarks: string;
  photoDataUrl?: string;
  photoUrl?: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  studentDepartment: string;
  assignedTo?: string;
  timeline: ComplaintTimeline;
  createdAt: string;
  updatedAt: string;
}

export interface PublicTrackedComplaint {
  complaintCode: string;
  title: string;
  category: ComplaintCategory;
  location: string;
  status: ComplaintStatus;
  remarks: string;
  timeline: ComplaintTimeline;
  createdAt: string;
  hasPhoto: boolean;
}

export interface NotificationItem {
  id: string;
  userId: string;
  complaintCode?: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface CampusSettings {
  campusName: string;
  supportEmail: string;
  slaTargetHours: number;
  allowAnonymousTracking: boolean;
  maintenanceNotice: string;
}

export interface AdminAnalytics {
  totalComplaints: number;
  resolvedCount: number;
  inProgressCount: number;
  submittedCount: number;
  pendingCount: number;
  totalUsers: number;
  resolutionRate: number;
  monthlyOverview: Array<{
    month: string;
    total: number;
    resolved: number;
  }>;
  categoryBreakdown: Array<{
    label: string;
    count: number;
    percentage: number;
    color: string;
  }>;
}

export type AssessmentCategory =
  | 'Security & WAPT'
  | 'Coding & Backend'
  | 'OWASP Top 10'
  | 'Campus Governance';

export interface AssessmentQuestion {
  id: string;
  prompt: string;
  codeSnippet?: string;
  options: string[];
  correctOptionIndex: number;
  explanation: string;
  category: AssessmentCategory;
  points: number;
}

export interface PublicAssessmentQuestion {
  id: string;
  prompt: string;
  codeSnippet?: string;
  options: string[];
  category: AssessmentCategory;
  points: number;
}

export interface AssessmentDay {
  dayNumber: number;
  title: string;
  topic: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  durationSeconds: number;
  questions: AssessmentQuestion[];
  updatedAt: string;
}

export interface PublicAssessmentDaySummary {
  dayNumber: number;
  title: string;
  topic: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  durationSeconds: number;
  questionCount: number;
  totalPoints: number;
  completed: boolean;
  latestScore: number | null;
  latestMaxScore: number | null;
  latestPercentage: number | null;
  completedAt?: string;
}

export interface AssessmentAnswerEvaluation {
  questionId: string;
  prompt: string;
  options: string[];
  selectedIndex: number;
  correctIndex: number;
  isCorrect: boolean;
  pointsEarned: number;
  pointsPossible: number;
  explanation: string;
}

export interface AssessmentAttemptRecord {
  id: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  dayNumber: number;
  dayTitle: string;
  score: number;
  maxScore: number;
  percentage: number;
  timeSpentSeconds: number;
  timedOut: boolean;
  evaluations: AssessmentAnswerEvaluation[];
  submittedAt: string;
}

export interface AssessmentDashboardSummary {
  totalDays: number;
  completedCount: number;
  pendingCount: number;
  cumulativeScore: number;
  cumulativeMaxScore: number;
  overallPercentage: number;
  progressPercentage: number;
  days: PublicAssessmentDaySummary[];
  history: AssessmentAttemptRecord[];
}

export interface AiAssistResult {
  answer: string;
  suggestedCategory?: ComplaintCategory;
  suggestedPriority?: 'Low' | 'Medium' | 'High';
  model: string;
}

export interface VectorSearchHit {
  id: string;
  score: number;
  title: string;
  snippet: string;
  category: string;
  ownerId: string;
  visibility: 'private' | 'campus';
}
