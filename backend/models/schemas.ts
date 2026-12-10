import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    role: {
      type: String,
      enum: ['admin', 'manager', 'faculty', 'student'],
      required: true,
    },
    department: { type: String, required: true, trim: true },
    rollNumber: { type: String, default: '' },
    phone: { type: String, default: '' },
    status: { type: String, enum: ['Active', 'Suspended'], default: 'Active' },
    passwordHash: { type: String, default: '' },
    createdAt: { type: String, required: true },
  },
  { versionKey: false }
);

const complaintSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    complaintCode: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: [
        'Infrastructure',
        'Wi-Fi & IT',
        'Academic',
        'Hostel & Mess',
        'Cleanliness',
        'Safety',
        'Others',
      ],
      required: true,
    },
    location: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['Submitted', 'In Progress', 'Resolved'],
      default: 'Submitted',
    },
    priority: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium' },
    remarks: { type: String, default: '' },
    photoDataUrl: { type: String, default: '' },
    photoUrl: { type: String, default: '' },
    studentId: { type: String, required: true, index: true },
    studentName: { type: String, required: true },
    studentEmail: { type: String, required: true },
    studentDepartment: { type: String, required: true },
    assignedTo: { type: String, default: 'Campus Grievance Cell' },
    timeline: {
      submittedAt: { type: String, required: true },
      inProgressAt: { type: String },
      resolvedAt: { type: String },
    },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
  },
  { versionKey: false }
);

const notificationSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    complaintCode: { type: String },
    title: { type: String, required: true },
    message: { type: String, required: true },
    read: { type: Boolean, default: false },
    createdAt: { type: String, required: true },
  },
  { versionKey: false }
);

const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    campusName: { type: String, required: true },
    supportEmail: { type: String, required: true },
    slaTargetHours: { type: Number, required: true },
    allowAnonymousTracking: { type: Boolean, required: true },
    maintenanceNotice: { type: String, default: '' },
  },
  { versionKey: false }
);

const assessmentQuestionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    prompt: { type: String, required: true },
    codeSnippet: { type: String, default: '' },
    options: { type: [String], required: true },
    correctOptionIndex: { type: Number, required: true },
    explanation: { type: String, required: true },
    category: {
      type: String,
      enum: ['Security & WAPT', 'Coding & Backend', 'OWASP Top 10', 'Campus Governance'],
      required: true,
    },
    points: { type: Number, default: 10 },
  },
  { _id: false }
);

const assessmentDaySchema = new mongoose.Schema(
  {
    dayNumber: { type: Number, required: true, unique: true, index: true },
    title: { type: String, required: true },
    topic: { type: String, required: true },
    difficulty: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced'], required: true },
    durationSeconds: { type: Number, required: true },
    questions: { type: [assessmentQuestionSchema], default: [] },
    updatedAt: { type: String, required: true },
  },
  { versionKey: false }
);

const assessmentAttemptSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    userName: { type: String, required: true },
    userRole: {
      type: String,
      enum: ['admin', 'manager', 'faculty', 'student'],
      required: true,
    },
    dayNumber: { type: Number, required: true, index: true },
    dayTitle: { type: String, required: true },
    score: { type: Number, required: true },
    maxScore: { type: Number, required: true },
    percentage: { type: Number, required: true },
    timeSpentSeconds: { type: Number, required: true },
    timedOut: { type: Boolean, default: false },
    evaluations: { type: [mongoose.Schema.Types.Mixed], default: [] },
    submittedAt: { type: String, required: true },
  },
  { versionKey: false }
);

export const UserModel = mongoose.models.User || mongoose.model('User', userSchema);
export const ComplaintModel =
  mongoose.models.Complaint || mongoose.model('Complaint', complaintSchema);
export const NotificationModel =
  mongoose.models.Notification || mongoose.model('Notification', notificationSchema);
export const SettingsModel =
  mongoose.models.Settings || mongoose.model('Settings', settingsSchema);
export const AssessmentDayModel =
  mongoose.models.AssessmentDay || mongoose.model('AssessmentDay', assessmentDaySchema);
export const AssessmentAttemptModel =
  mongoose.models.AssessmentAttempt || mongoose.model('AssessmentAttempt', assessmentAttemptSchema);
