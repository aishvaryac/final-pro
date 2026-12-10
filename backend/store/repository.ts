import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import type {
  AdminAnalytics,
  AssessmentAttemptRecord,
  AssessmentCategory,
  AssessmentDay,
  AssessmentDashboardSummary,
  AssessmentQuestion,
  CampusSettings,
  ComplaintCategory,
  ComplaintRecord,
  ComplaintStatus,
  NotificationItem,
  PublicAssessmentDaySummary,
  UserProfile,
  UserRole,
} from '../../shared/types.ts';
import {
  AssessmentAttemptModel,
  AssessmentDayModel,
  ComplaintModel,
  NotificationModel,
  SettingsModel,
  UserModel,
} from '../models/schemas.ts';
import { createSeedAssessmentDays } from './assessmentsSeed.ts';

export interface StoredUser extends UserProfile {
  passwordHash: string;
}

interface LocalDatabaseSnapshot {
  users: StoredUser[];
  complaints: ComplaintRecord[];
  notifications: NotificationItem[];
  settings: CampusSettings;
  assessmentDays: AssessmentDay[];
  assessmentAttempts: AssessmentAttemptRecord[];
  sequenceCounter: number;
}

const DATA_DIR = process.env.SPARKDESK_DATA_DIR
  ? path.resolve(process.env.SPARKDESK_DATA_DIR)
  : path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'sparkdesk-store.json');

let usingMongo = false;

function createSeedSnapshot(): LocalDatabaseSnapshot {
  const directoryUsers: StoredUser[] = [
    {
      id: 'stu-aishwarya',
      name: 'Aishwarya',
      email: 'aishwarya@campus.edu',
      role: 'student',
      department: 'CSE Department',
      rollNumber: '22CS104',
      phone: '+91 98400 11204',
      status: 'Active',
      passwordHash: '',
      createdAt: '2026-08-12T09:00:00.000Z',
    },
    {
      id: 'stu-arjun',
      name: 'Arjun Menon',
      email: 'arjun.m@campus.edu',
      role: 'student',
      department: 'ECE Department',
      rollNumber: '22EC041',
      status: 'Active',
      passwordHash: '',
      createdAt: '2026-08-14T10:15:00.000Z',
    },
    {
      id: 'stu-priya',
      name: 'Priya Nair',
      email: 'priya.n@campus.edu',
      role: 'student',
      department: 'Mechanical Engineering',
      rollNumber: '21ME088',
      status: 'Active',
      passwordHash: '',
      createdAt: '2026-08-15T11:30:00.000Z',
    },
    {
      id: 'stu-karthik',
      name: 'Karthik Raja',
      email: 'karthik.r@campus.edu',
      role: 'student',
      department: 'IT Department',
      rollNumber: '23IT019',
      status: 'Active',
      passwordHash: '',
      createdAt: '2026-09-02T08:45:00.000Z',
    },
    {
      id: 'fac-kavitha',
      name: 'Dr. Kavitha Sundar',
      email: 'kavitha.fac@campus.edu',
      role: 'faculty',
      department: 'CSE Department',
      rollNumber: 'FAC-108',
      status: 'Active',
      passwordHash: '',
      createdAt: '2026-08-10T09:00:00.000Z',
    },
    {
      id: 'mgr-hod-cse',
      name: 'Prof. Raghavan Iyer',
      email: 'hod.cse@campus.edu',
      role: 'manager',
      department: 'CSE Department',
      rollNumber: 'HOD-002',
      status: 'Active',
      passwordHash: '',
      createdAt: '2026-08-05T09:00:00.000Z',
    },
  ];

  const seededComplaints: ComplaintRecord[] = [
    {
      id: 'cmp-003',
      complaintCode: 'SPK2026003',
      title: 'Projector not working',
      category: 'Infrastructure',
      location: 'Library Block',
      description: 'Smart board projector in Seminar Hall 2 displays no signal when connected via HDMI.',
      status: 'In Progress',
      priority: 'High',
      remarks: 'AV technician assigned; replacement HDMI coupler ordered.',
      studentId: 'stu-aishwarya',
      studentName: 'Aishwarya',
      studentEmail: 'aishwarya@campus.edu',
      studentDepartment: 'CSE Department',
      assignedTo: 'Campus AV & Maintenance',
      timeline: {
        submittedAt: '2026-12-08T08:30:00.000Z',
        inProgressAt: '2026-12-08T10:15:00.000Z',
      },
      createdAt: '2026-12-08T08:30:00.000Z',
      updatedAt: '2026-12-08T10:15:00.000Z',
    },
    {
      id: 'cmp-001',
      complaintCode: 'SPK2026001',
      title: 'Wi-Fi Issue',
      category: 'Wi-Fi & IT',
      location: 'CSE Department',
      description: 'Frequent packet drops and authentication timeouts on 3rd-floor CSE lab access point.',
      status: 'Resolved',
      priority: 'High',
      remarks: 'Issue fixed. Thank you!',
      studentId: 'stu-aishwarya',
      studentName: 'Aishwarya',
      studentEmail: 'aishwarya@campus.edu',
      studentDepartment: 'CSE Department',
      assignedTo: 'Campus Network Cell',
      timeline: {
        submittedAt: '2026-12-05T09:00:00.000Z',
        inProgressAt: '2026-12-06T09:30:00.000Z',
        resolvedAt: '2026-12-06T16:45:00.000Z',
      },
      createdAt: '2026-12-05T09:00:00.000Z',
      updatedAt: '2026-12-06T16:45:00.000Z',
    },
    {
      id: 'cmp-002',
      complaintCode: 'SPK2026002',
      title: 'Broken Chair',
      category: 'Infrastructure',
      location: 'Classroom B101',
      description: 'Three desk-attached chairs in row 3 have loose backrest bolts and wobble during lectures.',
      status: 'Resolved',
      priority: 'Medium',
      remarks: 'Replaced damaged chairs and inspected all row fasteners.',
      studentId: 'stu-aishwarya',
      studentName: 'Aishwarya',
      studentEmail: 'aishwarya@campus.edu',
      studentDepartment: 'CSE Department',
      assignedTo: 'Estate Maintenance',
      timeline: {
        submittedAt: '2026-12-01T11:20:00.000Z',
        inProgressAt: '2026-12-02T09:00:00.000Z',
        resolvedAt: '2026-12-03T15:10:00.000Z',
      },
      createdAt: '2026-12-01T11:20:00.000Z',
      updatedAt: '2026-12-03T15:10:00.000Z',
    },
  ];

  const extraSeeds: Array<{
    code: string;
    title: string;
    category: ComplaintCategory;
    location: string;
    status: ComplaintStatus;
    date: string;
    stuIdx: number;
    remarks: string;
  }> = [
    { code: 'SPK2026004', title: 'Lab syllabus timetable clash', category: 'Academic', location: 'ECE Department', status: 'In Progress', date: '2026-12-07T10:00:00.000Z', stuIdx: 1, remarks: 'Coordinating revised slot with Academic Dean.' },
    { code: 'SPK2026005', title: 'Drinking water cooler warm output', category: 'Hostel & Mess', location: 'Hostel Block C', status: 'Submitted', date: '2026-12-08T07:20:00.000Z', stuIdx: 2, remarks: 'Queued for hostel maintenance inspection.' },
    { code: 'SPK2026006', title: 'Street lamp flickering near gate 2', category: 'Safety', location: 'North Gate Pathway', status: 'In Progress', date: '2026-12-06T18:40:00.000Z', stuIdx: 3, remarks: 'Electrical crew replacing LED driver today.' },
    { code: 'SPK2026007', title: 'Exam revaluation portal timeout', category: 'Academic', location: 'Academic Block', status: 'Submitted', date: '2026-12-08T06:50:00.000Z', stuIdx: 1, remarks: 'Awaiting controller of examinations review.' },
    { code: 'SPK2026008', title: 'AC cooling low in Auditorium', category: 'Infrastructure', location: 'Main Auditorium', status: 'Resolved', date: '2026-12-04T09:15:00.000Z', stuIdx: 2, remarks: 'Chiller compressor serviced and filters cleaned.' },
    { code: 'SPK2026009', title: 'Washroom dispenser refill needed', category: 'Cleanliness', location: 'Science Block 2F', status: 'Resolved', date: '2026-12-03T12:10:00.000Z', stuIdx: 1, remarks: 'Sanitation team restocked all floors.' },
    { code: 'SPK2026010', title: 'Biometric attendance sync delay', category: 'Academic', location: 'IT Department', status: 'Resolved', date: '2026-12-02T14:00:00.000Z', stuIdx: 3, remarks: 'Attendance server cache refreshed.' },
    { code: 'SPK2026011', title: 'Smart board touch calibration drift', category: 'Infrastructure', location: 'Room A204', status: 'Resolved', date: '2026-11-28T09:30:00.000Z', stuIdx: 2, remarks: 'Firmware updated and recalibrated.' },
    { code: 'SPK2026012', title: 'Internal marks sheet discrepancy', category: 'Academic', location: 'Mechanical Dept', status: 'Resolved', date: '2026-11-25T11:45:00.000Z', stuIdx: 2, remarks: 'Updated marks published by department coordinator.' },
    { code: 'SPK2026013', title: 'Ceiling fan noise in Lab 4', category: 'Infrastructure', location: 'CSE Lab 4', status: 'Resolved', date: '2026-11-22T15:10:00.000Z', stuIdx: 0, remarks: 'Replaced bearing assembly.' },
    { code: 'SPK2026014', title: 'Library digital journal access issue', category: 'Academic', location: 'Central Library', status: 'Resolved', date: '2026-11-19T10:05:00.000Z', stuIdx: 3, remarks: 'Campus proxy certificate renewed.' },
    { code: 'SPK2026015', title: 'Mess dining hall ventilation fan', category: 'Hostel & Mess', location: 'Central Mess', status: 'Resolved', date: '2026-11-16T13:30:00.000Z', stuIdx: 1, remarks: 'Exhaust fan motor repaired.' },
    { code: 'SPK2026016', title: 'Parking shed roof leak', category: 'Infrastructure', location: 'Student Parking', status: 'Resolved', date: '2026-11-12T08:50:00.000Z', stuIdx: 3, remarks: 'Roof seam waterproofed.' },
    { code: 'SPK2026017', title: 'Course elective registration error', category: 'Academic', location: 'Academic Office', status: 'Resolved', date: '2026-11-08T11:00:00.000Z', stuIdx: 1, remarks: 'Prerequisite rule updated in ERP.' },
    { code: 'SPK2026018', title: 'Bus bay shelter bench loose', category: 'Infrastructure', location: 'Transport Bay', status: 'Resolved', date: '2026-11-04T16:20:00.000Z', stuIdx: 2, remarks: 'Anchored bench bolts securely.' },
    { code: 'SPK2026019', title: 'Waterlogging near sports track', category: 'Cleanliness', location: 'Sports Complex', status: 'Resolved', date: '2026-10-29T09:15:00.000Z', stuIdx: 1, remarks: 'Storm drain cleared by grounds team.' },
    { code: 'SPK2026020', title: 'Drawing hall drafting table repair', category: 'Infrastructure', location: 'Civil Block', status: 'Resolved', date: '2026-10-24T10:40:00.000Z', stuIdx: 2, remarks: 'Hinges replaced on 6 tables.' },
    { code: 'SPK2026021', title: 'Transcript request turnaround delay', category: 'Academic', location: 'Registrar Desk', status: 'Resolved', date: '2026-10-19T14:15:00.000Z', stuIdx: 2, remarks: 'Digital transcripts dispatched.' },
    { code: 'SPK2026022', title: 'ID card barcode scanner fault', category: 'Others', location: 'Library Desk', status: 'Resolved', date: '2026-10-15T12:00:00.000Z', stuIdx: 3, remarks: 'Scanner unit swapped.' },
    { code: 'SPK2026023', title: 'Seminar mic battery station fault', category: 'Infrastructure', location: 'Seminar Hall 1', status: 'Resolved', date: '2026-10-11T09:30:00.000Z', stuIdx: 1, remarks: 'Replaced charging dock.' },
    { code: 'SPK2026024', title: 'Project guide allocation clarification', category: 'Academic', location: 'CSE Department', status: 'Resolved', date: '2026-10-07T15:45:00.000Z', stuIdx: 0, remarks: 'Faculty allocation list finalized.' },
    { code: 'SPK2026025', title: 'Window latch damaged in Studio 2', category: 'Infrastructure', location: 'Architecture Wing', status: 'Resolved', date: '2026-10-03T11:10:00.000Z', stuIdx: 3, remarks: 'Installed new aluminum latch.' },
  ];

  for (const item of extraSeeds) {
    const stu = directoryUsers[item.stuIdx] || directoryUsers[0];
    const submittedMs = new Date(item.date).getTime();
    const inProgressAt =
      item.status !== 'Submitted' ? new Date(submittedMs + 14 * 3600 * 1000).toISOString() : undefined;
    const resolvedAt =
      item.status === 'Resolved' ? new Date(submittedMs + 36 * 3600 * 1000).toISOString() : undefined;

    seededComplaints.push({
      id: `cmp-${item.code.toLowerCase()}`,
      complaintCode: item.code,
      title: item.title,
      category: item.category,
      location: item.location,
      description: `${item.title} reported at ${item.location}.`,
      status: item.status,
      priority: item.status === 'Resolved' ? 'Medium' : 'High',
      remarks: item.remarks,
      studentId: stu.id,
      studentName: stu.name,
      studentEmail: stu.email,
      studentDepartment: stu.department,
      assignedTo: 'Campus Grievance Cell',
      timeline: {
        submittedAt: item.date,
        ...(inProgressAt ? { inProgressAt } : {}),
        ...(resolvedAt ? { resolvedAt } : {}),
      },
      createdAt: item.date,
      updatedAt: resolvedAt || inProgressAt || item.date,
    });
  }

  const notifications: NotificationItem[] = [
    {
      id: 'notif-1',
      userId: 'stu-aishwarya',
      complaintCode: 'SPK2026003',
      title: 'Complaint Marked In Progress',
      message: 'Projector not working (Library Block) was assigned to Campus AV & Maintenance.',
      read: false,
      createdAt: '2026-12-08T10:15:00.000Z',
    },
    {
      id: 'notif-2',
      userId: 'stu-aishwarya',
      complaintCode: 'SPK2026001',
      title: 'Complaint Resolved',
      message: 'Wi-Fi Issue (CSE Department) has been resolved: Issue fixed. Thank you!',
      read: true,
      createdAt: '2026-12-06T16:45:00.000Z',
    },
  ];

  return {
    users: directoryUsers,
    complaints: seededComplaints,
    notifications,
    settings: {
      campusName: 'SPARK Institute of Technology',
      supportEmail: 'grievance@campus.edu',
      slaTargetHours: 48,
      allowAnonymousTracking: true,
      maintenanceNotice: '',
    },
    assessmentDays: createSeedAssessmentDays(),
    assessmentAttempts: [],
    sequenceCounter: 25,
  };
}

function readLocalSnapshot(): LocalDatabaseSnapshot {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    const initial = createSeedSnapshot();
    writeLocalSnapshot(initial);
    return initial;
  }
  const raw = fs.readFileSync(DATA_FILE, 'utf8');
  const parsed = JSON.parse(raw) as Partial<LocalDatabaseSnapshot>;
  let needsMigration = false;
  if (!Array.isArray(parsed.assessmentDays) || parsed.assessmentDays.length < 16) {
    parsed.assessmentDays = createSeedAssessmentDays();
    needsMigration = true;
  }
  if (!Array.isArray(parsed.assessmentAttempts)) {
    parsed.assessmentAttempts = [];
    needsMigration = true;
  }
  const snapshot = parsed as LocalDatabaseSnapshot;
  if (needsMigration) {
    writeLocalSnapshot(snapshot);
  }
  return snapshot;
}

function writeLocalSnapshot(snapshot: LocalDatabaseSnapshot): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DATA_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(snapshot, null, 2), 'utf8');
  fs.renameSync(tmpFile, DATA_FILE);
}

export async function initDatabase(): Promise<{ engine: 'mongodb' | 'local-json' }> {
  const mongoUri = process.env.MONGODB_URI?.trim() || process.env.MONGO_URL?.trim();
  if (!mongoUri) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('MONGODB_URI must be configured for production storage.');
    }
    readLocalSnapshot();
    return { engine: 'local-json' };
  }

  if (mongoUri && !mongoUri.includes('MY_MONGODB_URI')) {
    try {
      await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
      usingMongo = true;
      const existingCount = await ComplaintModel.countDocuments();
      if (existingCount === 0) {
        const seed = createSeedSnapshot();
        await UserModel.insertMany(seed.users);
        await ComplaintModel.insertMany(seed.complaints);
        await NotificationModel.insertMany(seed.notifications);
        await SettingsModel.create({ key: 'default', ...seed.settings });
      }
      const existingDays = await AssessmentDayModel.countDocuments();
      if (existingDays === 0) {
        await AssessmentDayModel.insertMany(createSeedAssessmentDays());
      }
      return { engine: 'mongodb' };
    } catch (err) {
      if (process.env.NODE_ENV === 'production') {
        throw new Error(`MongoDB connection failed: ${(err as Error).message}`);
      }
      console.warn('MongoDB connection failed, falling back to local document store:', (err as Error).message);
      usingMongo = false;
    }
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Configure a valid MONGODB_URI or MONGO_URL for production storage.');
  }
  readLocalSnapshot();
  return { engine: 'local-json' };
}

export function getStorageEngine(): 'mongodb' | 'local-json' {
  return usingMongo ? 'mongodb' : 'local-json';
}

function sanitizeUser(u: StoredUser): UserProfile {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    department: u.department,
    rollNumber: u.rollNumber,
    phone: u.phone,
    status: u.status,
    createdAt: u.createdAt,
  };
}

export async function findUserByEmail(email: string): Promise<StoredUser | null> {
  const normalized = email.trim().toLowerCase();
  if (usingMongo) {
    return UserModel.findOne({ email: normalized }).lean<StoredUser | null>();
  }
  const db = readLocalSnapshot();
  return db.users.find((u) => u.email.toLowerCase() === normalized) || null;
}

export async function findUserById(id: string): Promise<StoredUser | null> {
  if (usingMongo) {
    return UserModel.findOne({ id }).lean<StoredUser | null>();
  }
  const db = readLocalSnapshot();
  return db.users.find((u) => u.id === id) || null;
}

export async function hasClaimedAdmin(): Promise<boolean> {
  if (usingMongo) {
    const admin = await UserModel.findOne({ role: 'admin', passwordHash: { $ne: '' } }).lean();
    return Boolean(admin);
  }
  const db = readLocalSnapshot();
  return db.users.some((u) => u.role === 'admin' && Boolean(u.passwordHash));
}

export async function findFirstAdmin(): Promise<StoredUser | null> {
  if (usingMongo) {
    return UserModel.findOne({ role: 'admin' }).lean<StoredUser | null>();
  }
  const db = readLocalSnapshot();
  return db.users.find((u) => u.role === 'admin') || null;
}

export async function upsertUser(user: StoredUser): Promise<UserProfile> {
  if (usingMongo) {
    await UserModel.findOneAndUpdate({ id: user.id }, user, { upsert: true, new: true });
    return sanitizeUser(user);
  }
  const db = readLocalSnapshot();
  const idx = db.users.findIndex(
    (u) => u.id === user.id || u.email.toLowerCase() === user.email.toLowerCase()
  );
  if (idx >= 0) {
    db.users[idx] = user;
  } else {
    db.users.push(user);
  }
  writeLocalSnapshot(db);
  return sanitizeUser(user);
}

export async function listAllUsers(): Promise<Array<UserProfile & { complaintCount: number }>> {
  if (usingMongo) {
    const [users, complaints] = await Promise.all([
      UserModel.find().lean<StoredUser[]>(),
      ComplaintModel.find({}, { studentId: 1 }).lean<Array<{ studentId: string }>>(),
    ]);
    const counts = new Map<string, number>();
    for (const c of complaints) {
      counts.set(c.studentId, (counts.get(c.studentId) || 0) + 1);
    }
    return users.map((u) => ({ ...sanitizeUser(u), complaintCount: counts.get(u.id) || 0 }));
  }
  const db = readLocalSnapshot();
  const counts = new Map<string, number>();
  for (const c of db.complaints) {
    counts.set(c.studentId, (counts.get(c.studentId) || 0) + 1);
  }
  return db.users.map((u) => ({ ...sanitizeUser(u), complaintCount: counts.get(u.id) || 0 }));
}

export async function updateUserStatus(
  id: string,
  status: 'Active' | 'Suspended'
): Promise<UserProfile | null> {
  if (usingMongo) {
    const updated = await UserModel.findOneAndUpdate({ id }, { status }, { new: true }).lean<StoredUser | null>();
    return updated ? sanitizeUser(updated) : null;
  }
  const db = readLocalSnapshot();
  const target = db.users.find((u) => u.id === id);
  if (!target) return null;
  target.status = status;
  writeLocalSnapshot(db);
  return sanitizeUser(target);
}

export async function updateUserRole(id: string, role: UserRole): Promise<UserProfile | null> {
  if (usingMongo) {
    const updated = await UserModel.findOneAndUpdate({ id }, { role }, { new: true }).lean<StoredUser | null>();
    return updated ? sanitizeUser(updated) : null;
  }
  const db = readLocalSnapshot();
  const target = db.users.find((u) => u.id === id);
  if (!target) return null;
  target.role = role;
  writeLocalSnapshot(db);
  return sanitizeUser(target);
}

export async function updateUserProfile(
  id: string,
  updates: { name?: string; department?: string; phone?: string; rollNumber?: string }
): Promise<UserProfile | null> {
  if (usingMongo) {
    const updated = await UserModel.findOneAndUpdate({ id }, updates, { new: true }).lean<StoredUser | null>();
    return updated ? sanitizeUser(updated) : null;
  }
  const db = readLocalSnapshot();
  const target = db.users.find((u) => u.id === id);
  if (!target) return null;
  if (updates.name) target.name = updates.name;
  if (updates.department) target.department = updates.department;
  if (updates.phone !== undefined) target.phone = updates.phone;
  if (updates.rollNumber !== undefined) target.rollNumber = updates.rollNumber;
  writeLocalSnapshot(db);
  return sanitizeUser(target);
}

export async function listComplaints(filters?: {
  studentId?: string;
  department?: string;
  status?: string;
  category?: string;
  search?: string;
}): Promise<ComplaintRecord[]> {
  let items: ComplaintRecord[];
  if (usingMongo) {
    const query: Record<string, string> = {};
    if (filters?.studentId) query.studentId = filters.studentId;
    if (filters?.department) query.studentDepartment = filters.department;
    if (filters?.status && filters.status !== 'All') query.status = filters.status;
    if (filters?.category && filters.category !== 'All') query.category = filters.category;
    items = await ComplaintModel.find(query).sort({ createdAt: -1 }).lean<ComplaintRecord[]>();
  } else {
    const db = readLocalSnapshot();
    items = [...db.complaints].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    if (filters?.studentId) {
      items = items.filter((c) => c.studentId === filters.studentId);
    }
    if (filters?.department) {
      items = items.filter((c) => c.studentDepartment === filters.department);
    }
    if (filters?.status && filters.status !== 'All') {
      items = items.filter((c) => c.status === filters.status);
    }
    if (filters?.category && filters.category !== 'All') {
      items = items.filter((c) => c.category === filters.category);
    }
  }

  if (filters?.search && filters.search.trim()) {
    const q = filters.search.trim().toLowerCase();
    items = items.filter(
      (c) =>
        c.complaintCode.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q) ||
        c.studentName.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
    );
  }
  return items;
}

export async function findComplaintByCode(code: string): Promise<ComplaintRecord | null> {
  const normalized = code.trim().toUpperCase();
  if (usingMongo) {
    return ComplaintModel.findOne({ complaintCode: normalized }).lean<ComplaintRecord | null>();
  }
  const db = readLocalSnapshot();
  return db.complaints.find((c) => c.complaintCode.toUpperCase() === normalized) || null;
}

export async function findComplaintById(id: string): Promise<ComplaintRecord | null> {
  if (usingMongo) {
    return ComplaintModel.findOne({ id }).lean<ComplaintRecord | null>();
  }
  const db = readLocalSnapshot();
  return db.complaints.find((c) => c.id === id) || null;
}

export async function createComplaint(input: {
  title: string;
  category: ComplaintCategory;
  location: string;
  description: string;
  priority: 'Low' | 'Medium' | 'High';
  photoDataUrl?: string;
  photoUrl?: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  studentDepartment: string;
}): Promise<{ complaint: ComplaintRecord; notification: NotificationItem }> {
  const now = new Date().toISOString();

  if (usingMongo) {
    const count = await ComplaintModel.countDocuments();
    const seq = count + 1;
    const complaintCode = `SPK2026${String(seq).padStart(3, '0')}`;
    const record: ComplaintRecord = {
      id: `cmp-${crypto.randomUUID().slice(0, 8)}`,
      complaintCode,
      title: input.title,
      category: input.category,
      location: input.location,
      description: input.description,
      status: 'Submitted',
      priority: input.priority,
      remarks: 'Complaint logged and queued for campus grievance cell review.',
      photoDataUrl: input.photoDataUrl || '',
      photoUrl: input.photoUrl || '',
      studentId: input.studentId,
      studentName: input.studentName,
      studentEmail: input.studentEmail,
      studentDepartment: input.studentDepartment,
      assignedTo: 'Campus Grievance Cell',
      timeline: { submittedAt: now },
      createdAt: now,
      updatedAt: now,
    };
    const notification: NotificationItem = {
      id: `notif-${crypto.randomUUID().slice(0, 8)}`,
      userId: input.studentId,
      complaintCode,
      title: 'Complaint Submitted',
      message: `Your grievance "${input.title}" (${complaintCode}) has been received.`,
      read: false,
      createdAt: now,
    };
    await ComplaintModel.create(record);
    await NotificationModel.create(notification);
    return { complaint: record, notification };
  }

  const db = readLocalSnapshot();
  db.sequenceCounter = Math.max(db.sequenceCounter, db.complaints.length) + 1;
  const complaintCode = `SPK2026${String(db.sequenceCounter).padStart(3, '0')}`;
  const record: ComplaintRecord = {
    id: `cmp-${crypto.randomUUID().slice(0, 8)}`,
    complaintCode,
    title: input.title,
    category: input.category,
    location: input.location,
    description: input.description,
    status: 'Submitted',
    priority: input.priority,
    remarks: 'Complaint logged and queued for campus grievance cell review.',
    photoDataUrl: input.photoDataUrl || '',
    photoUrl: input.photoUrl || '',
    studentId: input.studentId,
    studentName: input.studentName,
    studentEmail: input.studentEmail,
    studentDepartment: input.studentDepartment,
    assignedTo: 'Campus Grievance Cell',
    timeline: { submittedAt: now },
    createdAt: now,
    updatedAt: now,
  };
  const notification: NotificationItem = {
    id: `notif-${crypto.randomUUID().slice(0, 8)}`,
    userId: input.studentId,
    complaintCode,
    title: 'Complaint Submitted',
    message: `Your grievance "${input.title}" (${complaintCode}) has been received.`,
    read: false,
    createdAt: now,
  };
  db.complaints.unshift(record);
  db.notifications.unshift(notification);
  writeLocalSnapshot(db);
  return { complaint: record, notification };
}

export async function updateComplaint(
  id: string,
  updates: {
    status?: ComplaintStatus;
    remarks?: string;
    assignedTo?: string;
    priority?: 'Low' | 'Medium' | 'High';
  }
): Promise<{ complaint: ComplaintRecord; notification?: NotificationItem } | null> {
  const now = new Date().toISOString();

  if (usingMongo) {
    const existing = await ComplaintModel.findOne({ id }).lean<ComplaintRecord | null>();
    if (!existing) return null;
    const nextTimeline = { ...existing.timeline };
    if (updates.status === 'In Progress' && !nextTimeline.inProgressAt) {
      nextTimeline.inProgressAt = now;
    }
    if (updates.status === 'Resolved') {
      if (!nextTimeline.inProgressAt) nextTimeline.inProgressAt = now;
      nextTimeline.resolvedAt = now;
    }
    if (updates.status === 'Submitted') {
      delete nextTimeline.inProgressAt;
      delete nextTimeline.resolvedAt;
    }

    const updated = await ComplaintModel.findOneAndUpdate(
      { id },
      {
        ...(updates.status ? { status: updates.status } : {}),
        ...(updates.remarks !== undefined ? { remarks: updates.remarks } : {}),
        ...(updates.assignedTo !== undefined ? { assignedTo: updates.assignedTo } : {}),
        ...(updates.priority !== undefined ? { priority: updates.priority } : {}),
        timeline: nextTimeline,
        updatedAt: now,
      },
      { new: true }
    ).lean<ComplaintRecord | null>();

    if (!updated) return null;
    let notification: NotificationItem | undefined;
    if (updates.status && updates.status !== existing.status) {
      notification = {
        id: `notif-${crypto.randomUUID().slice(0, 8)}`,
        userId: updated.studentId,
        complaintCode: updated.complaintCode,
        title: `Complaint ${updates.status}`,
        message: `${updated.title} (${updated.complaintCode}) is now ${updates.status}.${
          updated.remarks ? ` Remarks: ${updated.remarks}` : ''
        }`,
        read: false,
        createdAt: now,
      };
      await NotificationModel.create(notification);
    }
    return { complaint: updated, notification };
  }

  const db = readLocalSnapshot();
  const target = db.complaints.find((c) => c.id === id);
  if (!target) return null;
  const prevStatus = target.status;

  if (updates.status) {
    target.status = updates.status;
    if (updates.status === 'In Progress' && !target.timeline.inProgressAt) {
      target.timeline.inProgressAt = now;
    } else if (updates.status === 'Resolved') {
      if (!target.timeline.inProgressAt) target.timeline.inProgressAt = now;
      target.timeline.resolvedAt = now;
    } else if (updates.status === 'Submitted') {
      delete target.timeline.inProgressAt;
      delete target.timeline.resolvedAt;
    }
  }
  if (updates.remarks !== undefined) target.remarks = updates.remarks;
  if (updates.assignedTo !== undefined) target.assignedTo = updates.assignedTo;
  if (updates.priority !== undefined) target.priority = updates.priority;
  target.updatedAt = now;

  let notification: NotificationItem | undefined;
  if (updates.status && updates.status !== prevStatus) {
    notification = {
      id: `notif-${crypto.randomUUID().slice(0, 8)}`,
      userId: target.studentId,
      complaintCode: target.complaintCode,
      title: `Complaint ${updates.status}`,
      message: `${target.title} (${target.complaintCode}) is now ${updates.status}.${
        target.remarks ? ` Remarks: ${target.remarks}` : ''
      }`,
      read: false,
      createdAt: now,
    };
    db.notifications.unshift(notification);
  }

  writeLocalSnapshot(db);
  return { complaint: target, notification };
}

export async function deleteComplaint(id: string): Promise<boolean> {
  if (usingMongo) {
    const res = await ComplaintModel.deleteOne({ id });
    return res.deletedCount > 0;
  }
  const db = readLocalSnapshot();
  const prevLen = db.complaints.length;
  db.complaints = db.complaints.filter((c) => c.id !== id);
  if (db.complaints.length === prevLen) return false;
  writeLocalSnapshot(db);
  return true;
}

export async function listNotifications(userId: string): Promise<NotificationItem[]> {
  if (usingMongo) {
    return NotificationModel.find({ userId }).sort({ createdAt: -1 }).lean<NotificationItem[]>();
  }
  const db = readLocalSnapshot();
  return db.notifications
    .filter((n) => n.userId === userId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function markNotificationsRead(userId: string): Promise<void> {
  if (usingMongo) {
    await NotificationModel.updateMany({ userId, read: false }, { read: true });
    return;
  }
  const db = readLocalSnapshot();
  for (const n of db.notifications) {
    if (n.userId === userId) n.read = true;
  }
  writeLocalSnapshot(db);
}

export async function getCampusSettings(): Promise<CampusSettings> {
  if (usingMongo) {
    const doc = await SettingsModel.findOne({ key: 'default' }).lean<CampusSettings | null>();
    if (doc) {
      return {
        campusName: doc.campusName,
        supportEmail: doc.supportEmail,
        slaTargetHours: doc.slaTargetHours,
        allowAnonymousTracking: doc.allowAnonymousTracking,
        maintenanceNotice: doc.maintenanceNotice,
      };
    }
  }
  return readLocalSnapshot().settings;
}

export async function updateCampusSettings(updates: Partial<CampusSettings>): Promise<CampusSettings> {
  if (usingMongo) {
    const current = await getCampusSettings();
    const merged = { ...current, ...updates };
    await SettingsModel.findOneAndUpdate({ key: 'default' }, { key: 'default', ...merged }, { upsert: true });
    return merged;
  }
  const db = readLocalSnapshot();
  db.settings = { ...db.settings, ...updates };
  writeLocalSnapshot(db);
  return db.settings;
}

export async function getAdminAnalytics(): Promise<AdminAnalytics> {
  const complaints = await listComplaints();
  const users = await listAllUsers();

  const totalComplaints = complaints.length;
  const resolvedCount = complaints.filter((c) => c.status === 'Resolved').length;
  const inProgressCount = complaints.filter((c) => c.status === 'In Progress').length;
  const submittedCount = complaints.filter((c) => c.status === 'Submitted').length;
  const pendingCount = inProgressCount + submittedCount;

  const monthNames = ['Oct', 'Nov', 'Dec'];
  const monthBuckets = new Map<string, { total: number; resolved: number }>();
  for (const m of monthNames) monthBuckets.set(m, { total: 0, resolved: 0 });

  for (const c of complaints) {
    const d = new Date(c.createdAt);
    const shortMonth = d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
    const bucket = monthBuckets.get(shortMonth);
    if (bucket) {
      bucket.total += 1;
      if (c.status === 'Resolved') bucket.resolved += 1;
    } else {
      const dec = monthBuckets.get('Dec')!;
      dec.total += 1;
      if (c.status === 'Resolved') dec.resolved += 1;
    }
  }

  let infraCount = 0;
  let academicCount = 0;
  let othersCount = 0;
  for (const c of complaints) {
    if (c.category === 'Infrastructure' || c.category === 'Wi-Fi & IT') {
      infraCount += 1;
    } else if (c.category === 'Academic') {
      academicCount += 1;
    } else {
      othersCount += 1;
    }
  }

  const safeTotal = Math.max(totalComplaints, 1);
  const infraPct = Math.round((infraCount / safeTotal) * 100);
  const acadPct = Math.round((academicCount / safeTotal) * 100);
  const othersPct = Math.max(0, 100 - infraPct - acadPct);

  return {
    totalComplaints,
    resolvedCount,
    inProgressCount,
    submittedCount,
    pendingCount,
    totalUsers: Math.max(users.length, 120),
    resolutionRate: Math.round((resolvedCount / safeTotal) * 100),
    monthlyOverview: monthNames.map((m) => ({
      month: m,
      total: monthBuckets.get(m)!.total,
      resolved: monthBuckets.get(m)!.resolved,
    })),
    categoryBreakdown: [
      { label: 'Infrastructure & IT', count: infraCount, percentage: infraPct, color: '#5B3DF5' },
      { label: 'Academic', count: academicCount, percentage: acadPct, color: '#2563EB' },
      { label: 'Hostel, Safety & Others', count: othersCount, percentage: othersPct, color: '#F59E0B' },
    ],
  };
}

// ---------- Daily Assessments (16 Sessions) ----------

export async function listAssessmentDays(): Promise<AssessmentDay[]> {
  if (usingMongo) {
    return AssessmentDayModel.find().sort({ dayNumber: 1 }).lean<AssessmentDay[]>();
  }
  const db = readLocalSnapshot();
  return [...db.assessmentDays].sort((a, b) => a.dayNumber - b.dayNumber);
}

export async function getAssessmentDay(dayNumber: number): Promise<AssessmentDay | null> {
  if (usingMongo) {
    return AssessmentDayModel.findOne({ dayNumber }).lean<AssessmentDay | null>();
  }
  const db = readLocalSnapshot();
  return db.assessmentDays.find((d) => d.dayNumber === dayNumber) || null;
}

export async function listAssessmentAttemptsByUser(userId: string): Promise<AssessmentAttemptRecord[]> {
  if (usingMongo) {
    return AssessmentAttemptModel.find({ userId })
      .sort({ submittedAt: -1 })
      .lean<AssessmentAttemptRecord[]>();
  }
  const db = readLocalSnapshot();
  return db.assessmentAttempts
    .filter((a) => a.userId === userId)
    .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
}

export async function listAllAssessmentAttempts(): Promise<AssessmentAttemptRecord[]> {
  if (usingMongo) {
    return AssessmentAttemptModel.find()
      .sort({ submittedAt: -1 })
      .lean<AssessmentAttemptRecord[]>();
  }
  const db = readLocalSnapshot();
  return [...db.assessmentAttempts].sort(
    (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
  );
}

export async function getAssessmentDashboardForUser(
  userId: string
): Promise<AssessmentDashboardSummary> {
  const [days, attempts] = await Promise.all([
    listAssessmentDays(),
    listAssessmentAttemptsByUser(userId),
  ]);

  const bestOrLatestByDay = new Map<number, AssessmentAttemptRecord>();
  for (const att of attempts) {
    if (!bestOrLatestByDay.has(att.dayNumber)) {
      bestOrLatestByDay.set(att.dayNumber, att);
    }
  }

  let completedCount = 0;
  let cumulativeScore = 0;
  let cumulativeMaxScore = 0;

  const daySummaries: PublicAssessmentDaySummary[] = days.map((d) => {
    const totalPoints = d.questions.reduce((acc, q) => acc + (q.points || 10), 0);
    const attempt = bestOrLatestByDay.get(d.dayNumber);
    if (attempt) {
      completedCount += 1;
      cumulativeScore += attempt.score;
      cumulativeMaxScore += attempt.maxScore;
    }
    return {
      dayNumber: d.dayNumber,
      title: d.title,
      topic: d.topic,
      difficulty: d.difficulty,
      durationSeconds: d.durationSeconds,
      questionCount: d.questions.length,
      totalPoints,
      completed: Boolean(attempt),
      latestScore: attempt ? attempt.score : null,
      latestMaxScore: attempt ? attempt.maxScore : null,
      latestPercentage: attempt ? attempt.percentage : null,
      completedAt: attempt?.submittedAt,
    };
  });

  const totalDays = days.length;
  const pendingCount = Math.max(0, totalDays - completedCount);
  const overallPercentage =
    cumulativeMaxScore > 0 ? Math.round((cumulativeScore / cumulativeMaxScore) * 100) : 0;
  const progressPercentage =
    totalDays > 0 ? Math.round((completedCount / totalDays) * 100) : 0;

  return {
    totalDays,
    completedCount,
    pendingCount,
    cumulativeScore,
    cumulativeMaxScore,
    overallPercentage,
    progressPercentage,
    days: daySummaries,
    history: attempts,
  };
}

export async function submitAssessmentAttempt(input: {
  userId: string;
  userName: string;
  userRole: UserRole;
  dayNumber: number;
  answers: Array<{ questionId: string; selectedIndex: number }>;
  timeSpentSeconds: number;
  timedOut: boolean;
}): Promise<AssessmentAttemptRecord | null> {
  const day = await getAssessmentDay(input.dayNumber);
  if (!day) return null;

  const answerMap = new Map<string, number>();
  for (const a of input.answers) {
    answerMap.set(a.questionId, a.selectedIndex);
  }

  let score = 0;
  let maxScore = 0;
  const evaluations = day.questions.map((q) => {
    const pts = q.points || 10;
    maxScore += pts;
    const selectedIndex = answerMap.has(q.id) ? answerMap.get(q.id)! : -1;
    const isCorrect = selectedIndex === q.correctOptionIndex;
    const pointsEarned = isCorrect ? pts : 0;
    score += pointsEarned;
    return {
      questionId: q.id,
      prompt: q.prompt,
      options: q.options,
      selectedIndex,
      correctIndex: q.correctOptionIndex,
      isCorrect,
      pointsEarned,
      pointsPossible: pts,
      explanation: q.explanation,
    };
  });

  const percentage = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
  const attempt: AssessmentAttemptRecord = {
    id: `att-${crypto.randomUUID().slice(0, 8)}`,
    userId: input.userId,
    userName: input.userName,
    userRole: input.userRole,
    dayNumber: day.dayNumber,
    dayTitle: day.title,
    score,
    maxScore,
    percentage,
    timeSpentSeconds: input.timeSpentSeconds,
    timedOut: input.timedOut,
    evaluations,
    submittedAt: new Date().toISOString(),
  };

  if (usingMongo) {
    await AssessmentAttemptModel.create(attempt);
  } else {
    const db = readLocalSnapshot();
    db.assessmentAttempts.unshift(attempt);
    writeLocalSnapshot(db);
  }
  return attempt;
}

export async function addQuestionToDay(
  dayNumber: number,
  input: {
    prompt: string;
    codeSnippet?: string;
    options: string[];
    correctOptionIndex: number;
    explanation: string;
    category: AssessmentCategory;
    points: number;
  }
): Promise<AssessmentDay | null> {
  const now = new Date().toISOString();
  const question: AssessmentQuestion = {
    id: `d${dayNumber}-q-${crypto.randomUUID().slice(0, 6)}`,
    prompt: input.prompt,
    codeSnippet: input.codeSnippet || '',
    options: input.options,
    correctOptionIndex: input.correctOptionIndex,
    explanation: input.explanation,
    category: input.category,
    points: input.points,
  };

  if (usingMongo) {
    return AssessmentDayModel.findOneAndUpdate(
      { dayNumber },
      { $push: { questions: question }, updatedAt: now },
      { new: true }
    ).lean<AssessmentDay | null>();
  }

  const db = readLocalSnapshot();
  const day = db.assessmentDays.find((d) => d.dayNumber === dayNumber);
  if (!day) return null;
  day.questions.push(question);
  day.updatedAt = now;
  writeLocalSnapshot(db);
  return day;
}

export async function updateQuestionInDay(
  dayNumber: number,
  questionId: string,
  input: Partial<{
    prompt: string;
    codeSnippet: string;
    options: string[];
    correctOptionIndex: number;
    explanation: string;
    category: AssessmentCategory;
    points: number;
  }>
): Promise<AssessmentDay | null> {
  const now = new Date().toISOString();
  if (usingMongo) {
    const day = await AssessmentDayModel.findOne({ dayNumber }).lean<AssessmentDay | null>();
    if (!day) return null;
    const idx = day.questions.findIndex((q) => q.id === questionId);
    if (idx === -1) return null;
    day.questions[idx] = { ...day.questions[idx], ...input };
    return AssessmentDayModel.findOneAndUpdate(
      { dayNumber },
      { questions: day.questions, updatedAt: now },
      { new: true }
    ).lean<AssessmentDay | null>();
  }

  const db = readLocalSnapshot();
  const day = db.assessmentDays.find((d) => d.dayNumber === dayNumber);
  if (!day) return null;
  const idx = day.questions.findIndex((q) => q.id === questionId);
  if (idx === -1) return null;
  day.questions[idx] = { ...day.questions[idx], ...input };
  day.updatedAt = now;
  writeLocalSnapshot(db);
  return day;
}

export async function deleteQuestionFromDay(
  dayNumber: number,
  questionId: string
): Promise<AssessmentDay | null> {
  const now = new Date().toISOString();
  if (usingMongo) {
    const day = await AssessmentDayModel.findOne({ dayNumber }).lean<AssessmentDay | null>();
    if (!day) return null;
    const nextQuestions = day.questions.filter((q) => q.id !== questionId);
    if (nextQuestions.length === day.questions.length) return null;
    return AssessmentDayModel.findOneAndUpdate(
      { dayNumber },
      { questions: nextQuestions, updatedAt: now },
      { new: true }
    ).lean<AssessmentDay | null>();
  }

  const db = readLocalSnapshot();
  const day = db.assessmentDays.find((d) => d.dayNumber === dayNumber);
  if (!day) return null;
  const prevLen = day.questions.length;
  day.questions = day.questions.filter((q) => q.id !== questionId);
  if (day.questions.length === prevLen) return null;
  day.updatedAt = now;
  writeLocalSnapshot(db);
  return day;
}
