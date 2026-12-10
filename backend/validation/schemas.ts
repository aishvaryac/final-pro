import { z } from 'zod';

export const complaintCategoryEnum = z.enum([
  'Infrastructure',
  'Wi-Fi & IT',
  'Academic',
  'Hostel & Mess',
  'Cleanliness',
  'Safety',
  'Others',
]);

export const complaintStatusEnum = z.enum(['Submitted', 'In Progress', 'Resolved']);
export const priorityEnum = z.enum(['Low', 'Medium', 'High']);
export const userRoleEnum = z.enum(['admin', 'manager', 'faculty', 'student']);
export const publicRegistrationRoleEnum = z.enum(['student', 'faculty']);

export const adminClaimSchema = z.object({
  name: z.string().trim().min(2).max(80).optional().default('Campus Admin'),
  email: z.string().trim().email('Valid email is required.').max(120),
  password: z.string().min(6, 'Password must be at least 6 characters.').max(128),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(80),
  email: z.string().trim().email('Please enter a valid email address.').max(120),
  department: z.string().trim().min(2, 'Department is required.').max(80),
  rollNumber: z.string().trim().max(30).optional().default(''),
  role: z.string().optional(),
  password: z.string().min(6, 'Password must be at least 6 characters.').max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required.').max(120).optional(),
  password: z.string().min(1, 'Password is required.').max(128),
  role: userRoleEnum.optional().default('student'),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  department: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().max(30).optional(),
  rollNumber: z.string().trim().max(30).optional(),
});

export const createComplaintSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters.').max(120),
  category: complaintCategoryEnum,
  location: z.string().trim().min(2, 'Campus location is required.').max(100),
  description: z.string().trim().min(5, 'Description must be at least 5 characters.').max(2000),
  priority: priorityEnum.optional().default('Medium'),
  photoDataUrl: z
    .string()
    .regex(/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/, 'Invalid image format.')
    .max(4_500_000)
    .optional(),
  photoUrl: z
    .string()
    .regex(/^\/api\/complaints\/uploads\/[0-9a-f-]+\.(png|jpg|webp)$/i, 'Invalid uploaded photo path.')
    .optional(),
});

export const updateComplaintSchema = z.object({
  status: complaintStatusEnum.optional(),
  remarks: z.string().trim().max(600).optional(),
  assignedTo: z.string().trim().max(100).optional(),
  priority: priorityEnum.optional(),
});

export const trackCodeParamSchema = z.object({
  code: z.string().trim().min(3).max(32).regex(/^[A-Za-z0-9_-]+$/, 'Invalid complaint ID format.'),
});

export const complaintQuerySchema = z.object({
  status: z.enum(['All', 'Submitted', 'In Progress', 'Resolved']).optional(),
  category: z
    .enum(['All', 'Infrastructure', 'Wi-Fi & IT', 'Academic', 'Hostel & Mess', 'Cleanliness', 'Safety', 'Others'])
    .optional(),
  search: z.string().trim().max(100).optional(),
});

export const updateUserStatusSchema = z.object({
  status: z.enum(['Active', 'Suspended']),
});

export const updateUserRoleSchema = z.object({
  role: userRoleEnum,
});

export const updateSettingsSchema = z.object({
  campusName: z.string().trim().min(2).max(120).optional(),
  supportEmail: z.string().trim().email().max(120).optional(),
  slaTargetHours: z.number().int().min(1).max(720).optional(),
  allowAnonymousTracking: z.boolean().optional(),
  maintenanceNotice: z.string().trim().max(300).optional(),
});

export const assessmentCategoryEnum = z.enum([
  'Security & WAPT',
  'Coding & Backend',
  'OWASP Top 10',
  'Campus Governance',
]);

export const assessmentDayParamSchema = z.object({
  dayNumber: z.coerce.number().int().min(1).max(16),
});

export const submitAssessmentSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string().trim().min(1).max(60),
        selectedIndex: z.number().int().min(-1).max(10),
      })
    )
    .min(1)
    .max(50),
  timeSpentSeconds: z.number().int().min(0).max(7200).optional().default(0),
  timedOut: z.boolean().optional().default(false),
});

export const assessmentQuestionBodySchema = z.object({
  prompt: z.string().trim().min(5).max(500),
  codeSnippet: z.string().trim().max(1200).optional().default(''),
  options: z.array(z.string().trim().min(1).max(200)).min(2).max(6),
  correctOptionIndex: z.number().int().min(0).max(5),
  explanation: z.string().trim().min(5).max(600),
  category: assessmentCategoryEnum,
  points: z.number().int().min(1).max(100).optional().default(10),
});

export const aiPromptSchema = z.object({
  prompt: z.string().trim().min(3, 'Prompt must be at least 3 characters.').max(600),
  mode: z.enum(['triage', 'study', 'admin-summary']).optional().default('triage'),
});

export const aiSemanticSearchSchema = z.object({
  query: z.string().trim().min(2, 'Search query must be at least 2 characters.').max(300),
  topK: z.number().int().min(1).max(10).optional().default(5),
});
