export type ResourceCategory = 'PYQ' | 'Lecture Notes' | 'Lab Manual' | 'Syllabus';

export type AcademicBranch = 'CSE' | 'DSAI' | 'ECE' | 'General';

export type AccessTier = 'free' | 'milestone' | 'pro';

export const ACADEMIC_BRANCHES: AcademicBranch[] = ['CSE', 'DSAI', 'ECE', 'General'];

export type CourseType = 'Core Theory' | 'Professional Elective' | 'Open Elective' | 'Practical / Lab';

export interface UserDoc {
  _id: string;
  name: string;
  email: string;
  role: 'student' | 'admin';
  department: string;
  semester: number;
  unlockedResourceIds?: string[];
  brainGameWins?: number;
  isProSubscriber?: boolean;
  proExpiryDate?: string | null;
  createdAt?: string;
}

export interface UserAccessStatus {
  unlockedResourceIds: string[];
  brainGameWins: number;
  isProSubscriber: boolean;
  proPlan?: 'monthly' | 'semester' | null;
  proExpiryDate?: string | null;
}

export interface UpiPaymentConfig {
  upiId: string;
  merchantName: string;
  amount: number;
  plan: 'monthly' | 'semester';
  upiUri: string;
  configured: boolean;
}

export interface UpiPaymentTransaction {
  _id: string;
  userKey: string;
  studentName: string;
  studentEmail?: string;
  plan: 'monthly' | 'semester';
  amount: number;
  currency: string;
  utrNumber: string;
  upiId: string;
  status: 'pending' | 'verified' | 'rejected';
  createdAt: string;
}

export interface ResourceDoc {
  _id: string;
  title: string;
  subjectCode?: string;
  semester: number;
  branch: AcademicBranch;
  category: ResourceCategory;
  courseType?: string;
  year?: number;
  fileUrl: string;
  uploadedBy: UserDoc | string;
  uploaderName?: string;
  upvotes: number;
  upvotedBy?: string[];
  accessTier?: AccessTier;
  milestoneRequirement?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface ServerStatus {
  service: string;
  version: string;
  database: {
    connected: boolean;
    type: string;
    uriConfigured: boolean;
  };
  endpoints: Array<{
    method: string;
    path: string;
    description: string;
  }>;
}

export interface UploadResourcePayload {
  title: string;
  subjectCode?: string;
  semester: number;
  branch?: AcademicBranch;
  category: ResourceCategory;
  courseType: string;
  year: number;
  fileUrl: string;
  uploadedBy?: string;
  contributorName?: string;
  contributorEmail?: string;
}

export interface FilterParams {
  branch?: string;
  semester?: string | number;
  subjectCode?: string;
  category?: string;
  sort?: 'newest' | 'oldest' | 'upvotes';
}

export interface AiAskPayload {
  question: string;
  subjectCode?: string;
  topic?: string;
  semester?: number | string;
  branch?: AcademicBranch | string;
  mode?: 'general' | 'explain' | 'analyze' | 'pyq_predictor' | 'quick_revision';
  resourceId?: string;
  history?: Array<{ role: 'user' | 'assistant'; text: string }>;
}

export interface AiAskResponse {
  success: boolean;
  answer: string;
  model: string;
  matchingResources?: ResourceDoc[];
  suggestedFollowUps?: string[];
  message?: string;
}

export interface AdminStats {
  totalResources: number;
  totalPYQs: number;
  totalLectureNotes: number;
  totalLabManuals: number;
  totalSyllabus: number;
  totalUpvotes: number;
  totalUsers: number;
  semesterDistribution: Record<number, number>;
  branchDistribution?: Record<string, number>;
  storageEngine: string;
  uptime: number;
  timestamp: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  topic?: string;
}

export interface GeneratedQuizData {
  resourceId: string;
  title: string;
  subjectCode?: string;
  questions: QuizQuestion[];
  source: 'pdf-gemini' | 'metadata-gemini' | 'offline-fallback';
  generatedAt: string;
}

export interface LeaderboardEntry {
  _id: string;
  name: string;
  branch: AcademicBranch;
  department: string;
  semester: number;
  points: number;
  uploadsCount: number;
  quizzesCompleted: number;
  badges: string[];
}


export interface QuizScoreResult {
  pointsAwarded: number;
  alreadyAwarded: boolean;
  qualified: boolean;
  totalPoints: number;
  quizzesCompleted: number;
  badges: string[];
  userName: string;
}

export interface HabitItem {
  id: string;
  title: string;
  streak: number;
  lastCompletedDate: string;
}

export interface AssignmentDeadlineItem {
  id: string;
  title: string;
  subjectCode: string;
  dueDate: string;
  completed: boolean;
}

export interface ExamTimetableItem {
  id: string;
  subjectCode: string;
  subjectName: string;
  examDate: string;
  timeSlot: string;
  room: string;
}

export interface PlannerProgressData {
  userKey: string;
  branch: string;
  semester: number;
  examType: 'Mid-Sem' | 'End-Sem';
  examDate: string;
  completedUnits: string[];
  habits?: HabitItem[];
  assignments?: AssignmentDeadlineItem[];
  examTimetable?: ExamTimetableItem[];
}

export interface TopicBreakdownItem {
  topic: string;
  correct: number;
  total: number;
  accuracy?: number;
}

export interface QuizAttemptDoc {
  _id: string;
  userKey: string;
  resourceId: string;
  resourceTitle: string;
  subject: string;
  score: number;
  totalQuestions: number;
  weakTopics: string[];
  topicBreakdown: TopicBreakdownItem[];
  createdAt: string;
}

export interface DoubtAnswerDoc {
  _id: string;
  authorName: string;
  authorEmail?: string;
  authorRole: 'student' | 'admin' | 'senior';
  isVerifiedSenior: boolean;
  body: string;
  upvotes: number;
  createdAt: string;
}

export interface DoubtAnswerDoc {
  _id: string;
  responderId?: string;
  authorName: string;
  authorEmail?: string;
  authorRole: 'student' | 'admin' | 'senior';
  isVerifiedSenior: boolean;
  body: string;
  codeSnippet?: string;
  upvotes: number;
  upvotedBy?: string[];
  isAcceptedSolution?: boolean;
  createdAt: string;
}

export interface DoubtThreadDoc {
  _id: string;
  resourceId: string;
  resourceTitle?: string;
  courseCode?: string;
  authorId?: string;
  authorName: string;
  authorEmail?: string;
  authorBranch?: string;
  authorRole: 'student' | 'admin' | 'senior';
  question: string;
  codeSnippet?: string;
  answers: DoubtAnswerDoc[];
  upvotes: number;
  upvotedBy: string[];
  status?: 'open' | 'resolved';
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  type: 'upload' | 'doubt' | 'exam';
  title: string;
  detail: string;
  timestamp: string;
  actionSection?: 'browse' | 'planner';
}

export interface StreakStatusData {
  streakDays: number;
  activeToday: boolean;
  awardedToday: boolean;
  notifications: NotificationItem[];
}

export interface DailyQuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  topic: string;
  sourceResourceTitle: string;
}

export interface DailyMixedQuizData {
  dateKey: string;
  branch?: string;
  semester?: number | null;
  source: 'pdf-gemini' | 'metadata-gemini' | 'offline-fallback';
  analyzedResourceCount: number;
  questions: DailyQuizQuestion[];
  countdownSeconds: number;
  alreadyAttempted?: boolean;
  existingAttempt?: DailyQuizLeaderboardEntry | null;
  generatedAt: string;
}

export interface DailyQuizLeaderboardEntry {
  _id: string;
  dateKey: string;
  userKey: string;
  studentName: string;
  branch: string;
  semester?: number;
  score: number;
  totalQuestions: number;
  accuracy: number;
  timeTakenSeconds: number;
  createdAt: string;
}

export interface StudentProfileData {
  name: string;
  email: string;
  branch: AcademicBranch;
  department?: string;
  semester: number;
  goal?: string;
  points: number;
  streakDays: number;
  brainGameWins: number;
  isProSubscriber: boolean;
  proPlan?: 'monthly' | 'semester' | null;
  proExpiryDate?: string | null;
  badges: string[];
}

export type CircleMemberStatus = 'not_joined' | 'pending' | 'approved' | 'rejected' | 'admin';

export interface CircleMemberDoc {
  userKey: string;
  name: string;
  email?: string;
  role: 'student' | 'branch_admin' | 'admin';
  status: 'pending' | 'approved' | 'rejected';
  introNote?: string;
  requestedAt: string;
  approvedAt?: string;
}

export interface CircleMessageDoc {
  _id?: string;
  senderKey: string;
  senderName: string;
  senderRole: 'student' | 'branch_admin' | 'admin';
  text: string;
  createdAt: string;
}

export interface SocialCircleSummary {
  branch: 'CSE' | 'DSAI' | 'ECE';
  semester: number;
  title: string;
  description: string;
  branchAdminName: string;
  branchAdminEmail: string;
  memberCount: number;
  pendingCount: number;
  userStatus: CircleMemberStatus;
  lastMessage: {
    senderName: string;
    text: string;
    createdAt: string;
  } | null;
}

export interface SocialCircleDetail {
  branch: 'CSE' | 'DSAI' | 'ECE';
  semester: number;
  title: string;
  description: string;
  branchAdminName: string;
  branchAdminEmail: string;
  userStatus: CircleMemberStatus;
  isBranchAdmin: boolean;
  locked: boolean;
  memberCount: number;
  members: CircleMemberDoc[];
  pendingRequests: CircleMemberDoc[];
  messages: CircleMessageDoc[];
}

export interface BranchPendingRequestItem {
  branch: 'CSE' | 'DSAI' | 'ECE';
  semester: number;
  circleTitle: string;
  userKey: string;
  name: string;
  email?: string;
  introNote?: string;
  requestedAt: string;
}

export interface ChatAttachment {
  type: 'pyq' | 'quiz' | 'file';
  resourceId: string;
  title: string;
  subjectCode?: string;
  branch?: string;
  semester?: number;
  fileUrl?: string;
  fileName?: string;
  mimeType?: string;
  fileSize?: number;
}

export interface PeerProfile {
  userKey: string;
  name: string;
  email: string;
  handle: string;
  branch: string;
  semester: number;
  points?: number;
  friendStatus?: 'none' | 'sent' | 'incoming' | 'friends';
  online?: boolean;
  requestedAt?: string;
}

export interface DirectMessageDoc {
  _id?: string;
  senderKey: string;
  senderName: string;
  text: string;
  attachment?: ChatAttachment;
  readBy: string[];
  createdAt: string;
}

export interface CustomGroupSummary {
  _id: string;
  name: string;
  description: string;
  branchTag: string;
  semesterTag?: number;
  requireApproval: boolean;
  creatorName: string;
  adminIds: string[];
  memberCount: number;
  isAdmin: boolean;
  userStatus: 'not_joined' | 'pending' | 'approved' | 'rejected';
  lastMessage: {
    senderName: string;
    text: string;
    createdAt: string;
  } | null;
}

export interface CustomGroupMember {
  userKey: string;
  name: string;
  email?: string;
  branch: string;
  semester: number;
  role: 'admin' | 'member';
  status: 'pending' | 'approved' | 'rejected';
  online?: boolean;
  joinedAt: string;
}

export interface CustomGroupMessage {
  _id?: string;
  senderKey: string;
  senderName: string;
  senderRole: 'admin' | 'member';
  text: string;
  attachment?: ChatAttachment;
  readBy: string[];
  createdAt: string;
}

export interface CustomGroupDetail {
  _id: string;
  name: string;
  description: string;
  branchTag: string;
  semesterTag?: number;
  requireApproval: boolean;
  creatorKey: string;
  creatorName: string;
  adminIds: string[];
  isAdmin: boolean;
  userStatus: 'not_joined' | 'pending' | 'approved' | 'rejected';
  locked: boolean;
  members: CustomGroupMember[];
  pendingRequests: CustomGroupMember[];
  messages: CustomGroupMessage[];
}

export interface PeerMentorDoc {
  _id: string;
  userKey: string;
  name: string;
  email: string;
  branch: 'CSE' | 'DSAI' | 'ECE';
  semester: number;
  cgpaOrRankBadge: string;
  focusAreas: string[];
  expertiseTags: string[];
  bio: string;
  availableSlots: string[];
  rating: number;
  totalSessionsHelped: number;
  verifiedAnswersCount: number;
  isVerifiedMentor: boolean;
  isActive?: boolean;
}

export interface MentorBookingDoc {
  _id: string;
  mentorId: string;
  mentorKey: string;
  mentorName: string;
  mentorEmail?: string;
  mentorBranch: string;
  menteeKey: string;
  menteeName: string;
  menteeEmail?: string;
  topic: string;
  preferredSlot: string;
  status: 'pending' | 'accepted' | 'completed' | 'declined';
  meetingLinkOrChatRoomId?: string;
  notes?: string;
  createdAt: string;
}



