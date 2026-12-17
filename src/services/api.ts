import {
  ResourceDoc,
  UserDoc,
  ServerStatus,
  UploadResourcePayload,
  AiAskPayload,
  AiAskResponse,
  AdminStats,
  GeneratedQuizData,
  LeaderboardEntry,
  QuizScoreResult,
  PlannerProgressData,
  QuizAttemptDoc,
  TopicBreakdownItem,
  DoubtThreadDoc,
  StreakStatusData,
  UserAccessStatus,
  UpiPaymentConfig,
  UpiPaymentTransaction,
  DailyMixedQuizData,
  DailyQuizLeaderboardEntry,
  StudentProfileData,
  SocialCircleSummary,
  SocialCircleDetail,
  BranchPendingRequestItem,
  PeerProfile,
  DirectMessageDoc,
  CustomGroupSummary,
  CustomGroupDetail,
  ChatAttachment,
  PeerMentorDoc,
  MentorBookingDoc,
} from '../types.js';
import { isCapacitorApk, LIVE_APP_URL } from './nativeBridge.js';

// Base URL points to Node.js backend. Supports VITE_API_URL or VITE_API_BASE_URL.
// Inside the Capacitor Android APK (https://localhost), default to the live Render backend.
const rawApiOrigin =
  ((import.meta as any).env?.VITE_API_URL as string) ||
  (isCapacitorApk() ? LIVE_APP_URL : '');
export const SOCKET_SERVER_URL =
  rawApiOrigin || (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5000');
export const API_BASE_URL =
  ((import.meta as any).env?.VITE_API_BASE_URL as string) ||
  (rawApiOrigin ? `${rawApiOrigin.replace(/\/$/, '')}/api` : '/api');
export const DEFAULT_ADMIN_KEY = 'academia-admin-secret-2026';

export async function apiFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${API_BASE_URL}${normalizedPath}`;
  const token =
    typeof window !== 'undefined'
      ? localStorage.getItem('academia_token') ||
        localStorage.getItem('academia_auth_token') ||
        sessionStorage.getItem('academia_auth_token') ||
        localStorage.getItem('academia_guest_token')
      : null;
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  return fetch(url, { ...options, headers });
}

export interface FilterParams {
  branch?: string;
  semester?: string | number;
  subjectCode?: string;
  category?: string;
  sort?: string;
  search?: string;
  courseType?: string;
  year?: string | number;
}

/**
 * Fetch filtered academic resources and PYQs
 */
export async function getResources(filters: FilterParams = {}): Promise<ResourceDoc[]> {
  const query = new URLSearchParams();
  if (filters.branch && filters.branch !== 'all') query.append('branch', filters.branch);
  if (filters.semester) query.append('semester', String(filters.semester));
  if (filters.subjectCode) query.append('subjectCode', filters.subjectCode.trim());
  if (filters.category) query.append('category', filters.category);
  if (filters.sort) query.append('sort', filters.sort);
  if (filters.search) query.append('search', filters.search);
  if (filters.courseType) query.append('courseType', filters.courseType);
  if (filters.year) query.append('year', String(filters.year));

  const url = `${API_BASE_URL}/resources?${query.toString()}`;
  const response = await fetch(url);

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.message || `Failed to fetch resources (HTTP ${response.status})`);
  }

  const result = await response.json();
  return result.data || [];
}

/**
 * Resolves the URL for viewing or downloading a resource file.
 * Points to the backend endpoint (/api/resources/:id/view or /download)
 * or to the direct static/external fileUrl.
 */
export function getResourceFileUrl(
  resource: ResourceDoc | null | undefined,
  action: 'view' | 'download' = 'view'
): string {
  if (!resource) return '#';

  // If resource has an ID, the dedicated backend endpoint is the most robust gateway
  if (resource._id) {
    return `${API_BASE_URL}/resources/${resource._id}/${action}`;
  }

  // Fallback to fileUrl
  if (resource.fileUrl) {
    if (resource.fileUrl.startsWith('/')) {
      return resource.fileUrl;
    }
    return resource.fileUrl;
  }

  return '#';
}

/**
 * Upload a new Resource / PYQ (supports JSON payload or multipart FormData with real-time progress callback)
 */
export async function createResource(
  payload: UploadResourcePayload | FormData,
  onProgress?: (progressPercent: number) => void
): Promise<ResourceDoc> {
  const url = `${API_BASE_URL}/resources`;
  const isFormData = typeof FormData !== 'undefined' && payload instanceof FormData;

  // Use XMLHttpRequest when uploading files to accurately track upload progress
  if (isFormData && onProgress) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', url);
      const token = getStoredAuthToken();
      if (token) {
        xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      }

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          const percent = Math.min(99, Math.round((event.loaded / event.total) * 100));
          onProgress(percent);
        }
      };

      xhr.onload = () => {
        try {
          const result = JSON.parse(xhr.responseText);
          if (xhr.status >= 200 && xhr.status < 300 && result.success) {
            onProgress(100);
            resolve(result.data);
          } else {
            reject(new Error(result.message || `Upload failed with status ${xhr.status}`));
          }
        } catch {
          reject(new Error(`Server returned unexpected response (${xhr.status})`));
        }
      };

      xhr.onerror = () => {
        reject(new Error('Network error occurred while uploading file. Please check your connection.'));
      };

      xhr.send(payload);
    });
  }

  const token = getStoredAuthToken();
  const fetchHeaders: Record<string, string> = isFormData
    ? {}
    : { 'Content-Type': 'application/json' };
  if (token) {
    fetchHeaders.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: fetchHeaders,
    body: isFormData ? payload : JSON.stringify(payload),
  });

  const result = await response.json();
  if (!response.ok || !result.success) {
    throw new Error(result.message || 'Failed to upload resource');
  }

  return result.data;
}

function getStoredAuthToken(): string | null {
  try {
    return (
      sessionStorage.getItem('academia_auth_token') ||
      localStorage.getItem('academia_auth_token')
    );
  } catch {
    return null;
  }
}

export function getCurrentUserVoterKey(): string {
  const token = getStoredAuthToken();
  if (token) {
    try {
      const parts = token.split('.');
      if (parts.length === 3) {
        const payload = JSON.parse(atob(parts[1])) as { id?: string; email?: string };
        if (payload.email) return `email:${payload.email.toLowerCase()}`;
        if (payload.id) return `user:${payload.id}`;
      }
    } catch {
      // ignore decode error
    }
  }
  try {
    let guestId = localStorage.getItem('academia_voter_id');
    if (!guestId) {
      guestId = `guest_${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem('academia_voter_id', guestId);
    }
    return `voter:${guestId}`;
  } catch {
    return 'voter:local';
  }
}

function getLocalUpvotedSet(): Set<string> {
  try {
    const key = `academia_upvoted_${getCurrentUserVoterKey()}`;
    const raw = localStorage.getItem(key);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed) : new Set();
  } catch {
    return new Set();
  }
}

function markLocalUpvoted(resourceId: string): void {
  try {
    const key = `academia_upvoted_${getCurrentUserVoterKey()}`;
    const set = getLocalUpvotedSet();
    set.add(resourceId);
    localStorage.setItem(key, JSON.stringify(Array.from(set)));
  } catch {
    // ignore storage errors
  }
}

export function hasUserUpvotedResource(resourceId: string, upvotedBy?: string[]): boolean {
  const voterKey = getCurrentUserVoterKey();
  if (Array.isArray(upvotedBy) && upvotedBy.includes(voterKey)) {
    return true;
  }
  return getLocalUpvotedSet().has(resourceId);
}

export function getBookmarkedResourceIds(): Set<string> {
  try {
    const key = `academia_bookmarks_${getCurrentUserVoterKey()}`;
    const raw = localStorage.getItem(key);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed) : new Set();
  } catch {
    return new Set();
  }
}

export function isResourceBookmarked(resourceId: string): boolean {
  return getBookmarkedResourceIds().has(resourceId);
}

export function toggleResourceBookmark(resourceId: string): boolean {
  try {
    const key = `academia_bookmarks_${getCurrentUserVoterKey()}`;
    const set = getBookmarkedResourceIds();
    const nextState = !set.has(resourceId);
    if (nextState) {
      set.add(resourceId);
    } else {
      set.delete(resourceId);
    }
    localStorage.setItem(key, JSON.stringify(Array.from(set)));
    return nextState;
  } catch {
    return false;
  }
}

/**
 * Atomically upvote an academic resource (once per user per resource)
 */
export async function upvoteResource(id: string): Promise<ResourceDoc> {
  const url = `${API_BASE_URL}/resources/${id}/upvote`;
  const token = getStoredAuthToken();
  const voterKey = getCurrentUserVoterKey();
  const voterId = voterKey.startsWith('voter:') ? voterKey.slice(6) : voterKey;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ voterId }),
  });

  const result = await response.json();
  if (response.status === 409 && result.alreadyUpvoted && result.data) {
    markLocalUpvoted(id);
    return result.data;
  }

  if (!response.ok || !result.success) {
    throw new Error(result.message || 'Failed to upvote resource');
  }

  markLocalUpvoted(id);
  return result.data;
}

/**
 * Fetch student and faculty user profiles
 */
export async function getUsers(): Promise<UserDoc[]> {
  const url = `${API_BASE_URL}/users`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Failed to fetch user profiles');
  }
  const result = await response.json();
  return result.data || [];
}

/**
 * Fetch backend and database health status
 */
export async function getServerStatus(): Promise<ServerStatus> {
  const url = `${API_BASE_URL}/status`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Failed to fetch server status');
  }
  return await response.json();
}

/**
 * Send study questions or PYQ concept queries to Gemini AI
 */
export async function askGeminiStudyHelper(payload: AiAskPayload): Promise<AiAskResponse> {
  const url = `${API_BASE_URL}/ai/ask`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.message || 'Failed to get answer from AI Assistant');
  }

  return result;
}

export async function analyzeFileWithAi(
  file: File,
  question: string,
  history?: Array<{ role: 'user' | 'assistant'; text: string }>
): Promise<AiAskResponse & { fileName?: string }> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('question', question);
  if (history && history.length > 0) {
    formData.append('history', JSON.stringify(history));
  }

  const response = await fetch(`${API_BASE_URL}/ai/analyze-file`, {
    method: 'POST',
    body: formData,
  });

  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.success) {
    throw new Error(result.message || 'Failed to analyze file');
  }
  return result;
}

/**
 * Fetch Administrative Platform Metrics
 */
export async function getAdminStats(adminKey: string = DEFAULT_ADMIN_KEY): Promise<AdminStats> {
  const url = `${API_BASE_URL}/admin/stats`;
  const response = await fetch(url, {
    headers: {
      'x-admin-key': adminKey,
    },
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.message || `Failed to fetch admin stats (HTTP ${response.status})`);
  }

  const result = await response.json();
  return result.data;
}

/**
 * Fetch all resources for admin moderation table
 */
export async function getAdminResources(
  params?: { category?: string; semester?: string | number; branch?: string; q?: string },
  adminKey: string = DEFAULT_ADMIN_KEY
): Promise<ResourceDoc[]> {
  const queryParams = new URLSearchParams();
  if (params?.category) queryParams.append('category', params.category);
  if (params?.semester) queryParams.append('semester', String(params.semester));
  if (params?.branch && params.branch !== 'all') queryParams.append('branch', params.branch);
  if (params?.q) queryParams.append('q', params.q);

  const qs = queryParams.toString();
  const url = `${API_BASE_URL}/admin/resources${qs ? `?${qs}` : ''}`;

  const response = await fetch(url, {
    headers: {
      'x-admin-key': adminKey,
    },
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.message || `Failed to fetch admin resources (HTTP ${response.status})`);
  }

  const result = await response.json();
  return result.data || [];
}

/**
 * Delete a resource by ID from the administrative panel
 */
export async function deleteAdminResource(
  id: string,
  adminKey: string = DEFAULT_ADMIN_KEY
): Promise<{ success: boolean; message: string; deletedId: string; deletedTitle?: string }> {
  const url = `${API_BASE_URL}/admin/resources/${id}`;
  const response = await fetch(url, {
    method: 'DELETE',
    headers: {
      'x-admin-key': adminKey,
    },
  });

  const result = await response.json();
  if (!response.ok || !result.success) {
    throw new Error(result.message || `Failed to delete resource ${id}`);
  }

  return result;
}

export async function updateAdminResourceAccessTier(
  id: string,
  accessTier: 'free' | 'milestone' | 'pro',
  adminKey: string = DEFAULT_ADMIN_KEY
): Promise<ResourceDoc> {
  const response = await apiFetch(`/admin/resources/${encodeURIComponent(id)}/access-tier`, {
    method: 'PATCH',
    headers: {
      'x-admin-key': adminKey,
    },
    body: JSON.stringify({ accessTier }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.success || !result.data) {
    throw new Error(result.message || 'Failed to update resource access tier');
  }
  return result.data as ResourceDoc;
}

/**
 * Reset and restore demonstration repository seeds
 */
export async function resetAdminSeeds(
  adminKey: string = DEFAULT_ADMIN_KEY
): Promise<{ success: boolean; message: string; count: number }> {
  const url = `${API_BASE_URL}/admin/reset-seeds`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'x-admin-key': adminKey,
    },
  });

  const result = await response.json();
  if (!response.ok || !result.success) {
    throw new Error(result.message || 'Failed to restore default seeds');
  }

  return result;
}

/**
 * Verify administrative credentials against the server
 */
export async function verifyAdminKey(
  adminKey: string
): Promise<{ success: boolean; message: string; role?: string }> {
  const url = `${API_BASE_URL}/admin/verify`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'x-admin-key': adminKey,
    },
  });

  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.success) {
    throw new Error(result.message || 'Invalid Admin Secret Key. Access denied.');
  }

  return result;
}

/**
 * Generate (or fetch cached) 5-question AI MCQ quiz for a resource
 */
export async function generateResourceQuiz(
  resourceId: string,
  focusTopic?: string
): Promise<{ data: GeneratedQuizData; cached: boolean }> {
  const url = `${API_BASE_URL}/resources/${resourceId}/quiz`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(focusTopic ? { focusTopic } : {}),
  });

  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.success) {
    throw new Error(result.message || 'Failed to generate AI quiz');
  }

  return { data: result.data, cached: Boolean(result.cached) };
}

/**
 * Fetch top 15 student contributors & quiz performers
 */
export async function getLeaderboard(branch?: string, year?: string): Promise<LeaderboardEntry[]> {
  const params = new URLSearchParams();
  if (branch && branch !== 'All') params.set('branch', branch);
  if (year && year !== 'All') params.set('year', year);
  const query = params.toString() ? `?${params.toString()}` : '';
  const url = `${API_BASE_URL}/leaderboard${query}`;
  const response = await fetch(url);

  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.success) {
    throw new Error(result.message || 'Failed to fetch leaderboard');
  }

  return result.data || [];
}

/**
 * Submit a completed AI quiz score to earn +10 points (if >= 80%)
 */
export async function submitQuizScore(payload: {
  resourceId: string;
  score: number;
  totalQuestions: number;
  userId?: string;
}): Promise<{ message: string; data: QuizScoreResult }> {
  const url = `${API_BASE_URL}/leaderboard/quiz-score`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.success) {
    throw new Error(result.message || 'Failed to record quiz score');
  }

  return { message: result.message, data: result.data };
}

export interface AuthApiResponse {
  success: boolean;
  token: string;
  user: {
    _id: string;
    name: string;
    email: string;
    role: 'student' | 'admin';
    branch: 'CSE' | 'DSAI' | 'ECE';
    semester: number;
  };
  message?: string;
}

/**
 * Send 6-digit Email OTP before registering (@iiitnr.edu.in only)
 */
export async function authSendOtp(payload: {
  email: string;
  name?: string;
}): Promise<{ success: boolean; message: string; mode?: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 18000);
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/auth/send-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      throw new Error('OTP request timed out. Please try again or check server email configuration.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }

  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.success) {
    throw new Error(result.message || 'Failed to send verification OTP.');
  }
  return result;
}

/**
 * Register student account (@iiitnr.edu.in only, requires 6-digit OTP)
 */
export async function authRegister(payload: {
  name: string;
  email: string;
  password: string;
  otp: string;
  branch: 'CSE' | 'DSAI' | 'ECE';
  semester: number;
}): Promise<AuthApiResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.success) {
    throw new Error(result.message || 'Registration failed.');
  }
  return result;
}

/**
 * Sign in student account (@iiitnr.edu.in only)
 */
export async function authLogin(payload: {
  email: string;
  password: string;
  branch: 'CSE' | 'DSAI' | 'ECE';
  semester: number;
}): Promise<AuthApiResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.success) {
    throw new Error(result.message || 'Sign in failed.');
  }
  return result;
}

/**
 * Sign in with Google OAuth token (verified server-side for @iiitnr.edu.in)
 */
export async function authGoogle(payload: {
  accessToken: string;
  branch: 'CSE' | 'DSAI' | 'ECE';
  semester: number;
}): Promise<AuthApiResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/google`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.success) {
    throw new Error(result.message || 'Google sign-in failed.');
  }
  return result;
}

/**
 * Reset password for an @iiitnr.edu.in student account
 */
export async function authResetPassword(payload: {
  email: string;
  newPassword: string;
}): Promise<{ success: boolean; message: string }> {
  const response = await fetch(`${API_BASE_URL}/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.success) {
    throw new Error(result.message || 'Password reset failed.');
  }
  return result;
}

/**
 * Resolve stable user key for planner and quiz history
 */
export function getActiveUserKey(): string {
  return getCurrentUserVoterKey();
}

/**
 * Fetch Syllabus & Exam Planner progress (MongoDB with localStorage fallback)
 */
export async function getPlannerProgress(
  branch: string,
  semester: number
): Promise<PlannerProgressData> {
  const userKey = getActiveUserKey();
  const storageKey = `academia_planner_${userKey}_${branch}_${semester}`;

  try {
    const params = new URLSearchParams({
      userKey,
      branch,
      semester: String(semester),
    });
    const res = await fetch(`${API_BASE_URL}/planner?${params.toString()}`);
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        localStorage.setItem(storageKey, JSON.stringify(json.data));
        return json.data;
      }
    }
  } catch {
    // fallback to localStorage
  }

  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }

  return {
    userKey,
    branch,
    semester,
    examType: 'End-Sem',
    examDate: '',
    completedUnits: [],
  };
}

/**
 * Save Syllabus & Exam Planner progress (MongoDB + localStorage fallback)
 */
export async function savePlannerProgress(
  payload: Omit<PlannerProgressData, 'userKey'>
): Promise<PlannerProgressData> {
  const userKey = getActiveUserKey();
  const fullPayload: PlannerProgressData = { userKey, ...payload };
  const storageKey = `academia_planner_${userKey}_${payload.branch}_${payload.semester}`;

  try {
    localStorage.setItem(storageKey, JSON.stringify(fullPayload));
  } catch {
    // ignore
  }

  try {
    const res = await fetch(`${API_BASE_URL}/planner`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(fullPayload),
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) return json.data;
    }
  } catch {
    // fallback already saved locally
  }

  return fullPayload;
}

/**
 * Fetch saved AI Quiz attempts (MongoDB with localStorage fallback)
 */
export async function getQuizAttempts(): Promise<QuizAttemptDoc[]> {
  const userKey = getActiveUserKey();
  const storageKey = `academia_quiz_attempts_${userKey}`;

  try {
    const res = await fetch(
      `${API_BASE_URL}/quizzes/attempts?userKey=${encodeURIComponent(userKey)}`
    );
    if (res.ok) {
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        localStorage.setItem(storageKey, JSON.stringify(json.data));
        return json.data;
      }
    }
  } catch {
    // fallback to localStorage
  }

  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }

  return [];
}

/**
 * Save a completed AI Quiz attempt & weak-topic breakdown
 */
export async function saveQuizAttempt(payload: {
  resourceId: string;
  resourceTitle: string;
  subject: string;
  score: number;
  totalQuestions: number;
  weakTopics: string[];
  topicBreakdown: TopicBreakdownItem[];
}): Promise<QuizAttemptDoc> {
  const userKey = getActiveUserKey();
  const storageKey = `academia_quiz_attempts_${userKey}`;

  let savedDoc: QuizAttemptDoc = {
    _id: `local-${Date.now()}`,
    userKey,
    ...payload,
    createdAt: new Date().toISOString(),
  };

  try {
    const res = await fetch(`${API_BASE_URL}/quizzes/attempts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userKey, ...payload }),
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        savedDoc = json.data;
      }
    }
  } catch {
    // keep local fallback
  }

  try {
    const existingRaw = localStorage.getItem(storageKey);
    const existing: QuizAttemptDoc[] = existingRaw ? JSON.parse(existingRaw) : [];
    const next = [savedDoc, ...existing.filter((a) => a._id !== savedDoc._id)].slice(0, 25);
    localStorage.setItem(storageKey, JSON.stringify(next));
  } catch {
    // ignore
  }

  return savedDoc;
}

/**
 * Fetch Peer Mentorship Doubt Threads for a resource
 */
export async function getDoubtThreads(resourceId: string): Promise<DoubtThreadDoc[]> {
  const res = await fetch(`${API_BASE_URL}/doubts/${encodeURIComponent(resourceId)}`);
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.message || 'Failed to load doubts.');
  }
  return json.data || [];
}

/**
 * Post a new question doubt on a PYQ/Notes resource
 */
export async function createDoubtThread(
  resourceId: string,
  payload: {
    resourceTitle?: string;
    courseCode?: string;
    authorId?: string;
    authorName: string;
    authorEmail?: string;
    authorBranch?: string;
    authorRole?: string;
    question: string;
    codeSnippet?: string;
  }
): Promise<DoubtThreadDoc> {
  const res = await fetch(`${API_BASE_URL}/doubts/${encodeURIComponent(resourceId)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.message || 'Failed to post doubt.');
  }
  return json.data;
}

/**
 * Post a peer/senior solution to a doubt thread (+10 pts for contributors)
 */
export async function postDoubtAnswer(
  threadId: string,
  payload: {
    responderId?: string;
    authorName: string;
    authorEmail?: string;
    authorRole?: string;
    body: string;
    codeSnippet?: string;
  }
): Promise<{ thread: DoubtThreadDoc; awardedPoints: number }> {
  const res = await fetch(
    `${API_BASE_URL}/doubts/thread/${encodeURIComponent(threadId)}/answers`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }
  );
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.message || 'Failed to post answer.');
  }
  return { thread: json.data, awardedPoints: Number(json.awardedPoints || 0) };
}

/**
 * Upvote a doubt thread
 */
export async function upvoteDoubtThread(threadId: string): Promise<DoubtThreadDoc> {
  const res = await fetch(
    `${API_BASE_URL}/doubts/thread/${encodeURIComponent(threadId)}/upvote`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ voterKey: getActiveUserKey() }),
    }
  );
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.message || 'Could not upvote doubt.');
  }
  return json.data;
}

export async function upvoteDoubtAnswer(
  threadId: string,
  answerId: string
): Promise<DoubtThreadDoc> {
  const res = await fetch(
    `${API_BASE_URL}/doubts/thread/${encodeURIComponent(threadId)}/answers/${encodeURIComponent(answerId)}/upvote`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ voterKey: getActiveUserKey() }),
    }
  );
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.message || 'Could not upvote answer.');
  }
  return json.data;
}

export async function acceptDoubtAnswer(
  threadId: string,
  answerId: string
): Promise<{ thread: DoubtThreadDoc; awardedPoints: number }> {
  const res = await fetch(
    `${API_BASE_URL}/doubts/thread/${encodeURIComponent(threadId)}/answers/${encodeURIComponent(answerId)}/accept`,
    { method: 'PATCH' }
  );
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.message || 'Could not mark accepted solution.');
  }
  return { thread: json.data, awardedPoints: json.awardedPoints || 0 };
}

/**
 * Fetch Daily Study Streak and In-App Notifications
 */
export async function getStreakAndNotifications(
  branch = 'CSE',
  semester = '3'
): Promise<StreakStatusData> {
  const userKey = getActiveUserKey();
  const storageKey = `academia_streak_${userKey}`;
  try {
    const params = new URLSearchParams({
      userKey,
      branch: branch || 'CSE',
      semester: String(semester && semester !== 'all' ? semester : 3),
    });
    const res = await fetch(`${API_BASE_URL}/streak?${params.toString()}`);
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        const localRaw = localStorage.getItem(storageKey);
        const local = localRaw ? JSON.parse(localRaw) : null;
        const today = new Date().toISOString().slice(0, 10);
        const mergedStreak = Math.max(
          Number(json.data.streakDays || 0),
          local?.lastActiveDate === today ? Number(local.streakDays || 1) : 0
        );
        return {
          ...json.data,
          streakDays: mergedStreak,
          activeToday: Boolean(json.data.activeToday || local?.lastActiveDate === today),
        };
      }
    }
  } catch {
    // fallback to local storage
  }

  try {
    const raw = localStorage.getItem(storageKey);
    const local = raw ? JSON.parse(raw) : { streakDays: 0, lastActiveDate: '' };
    const today = new Date().toISOString().slice(0, 10);
    return {
      streakDays: local.streakDays || 0,
      activeToday: local.lastActiveDate === today,
      awardedToday: local.lastActiveDate === today,
      notifications: [],
    };
  } catch {
    return { streakDays: 0, activeToday: false, awardedToday: false, notifications: [] };
  }
}

/**
 * Log a daily study action (quiz, syllabus check, doubt answer, or pomodoro session)
 */
export async function pingStudyStreak(reason = 'study'): Promise<{
  streakDays: number;
  activeToday: boolean;
  awardedPoints: number;
}> {
  const userKey = getActiveUserKey();
  const storageKey = `academia_streak_${userKey}`;
  const today = new Date().toISOString().slice(0, 10);
  const y = new Date();
  y.setUTCDate(y.getUTCDate() - 1);
  const yesterday = y.toISOString().slice(0, 10);

  let localStreak = 1;
  try {
    const raw = localStorage.getItem(storageKey);
    const prev = raw ? JSON.parse(raw) : null;
    if (prev?.lastActiveDate === today) {
      localStreak = Math.max(1, Number(prev.streakDays || 1));
    } else if (prev?.lastActiveDate === yesterday) {
      localStreak = Number(prev.streakDays || 0) + 1;
    }
    localStorage.setItem(
      storageKey,
      JSON.stringify({ streakDays: localStreak, lastActiveDate: today })
    );
  } catch {
    // ignore storage errors
  }

  try {
    const res = await fetch(`${API_BASE_URL}/streak/ping`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userKey, reason }),
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        return {
          streakDays: Math.max(localStreak, Number(json.data.streakDays || 1)),
          activeToday: true,
          awardedPoints: Number(json.data.awardedPoints || 0),
        };
      }
    }
  } catch {
    // fallback
  }

  return { streakDays: localStreak, activeToday: true, awardedPoints: 0 };
}

/**
 * Fetch 3-tier resource unlock & Pro subscription status (MongoDB + localStorage fallback)
 */
function isProActiveClient(isPro?: boolean, expiry?: string | null): boolean {
  if (!isPro || !expiry) return false;
  const ts = new Date(expiry).getTime();
  return Number.isFinite(ts) && ts > Date.now();
}

export async function getUserAccessStatus(): Promise<UserAccessStatus> {
  const userKey = getActiveUserKey();
  const storageKey = `academia_access_${userKey}`;
  let localState: UserAccessStatus = {
    unlockedResourceIds: [],
    brainGameWins: 0,
    isProSubscriber: false,
    proExpiryDate: null,
  };

  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UserAccessStatus>;
      const localProActive = isProActiveClient(parsed.isProSubscriber, parsed.proExpiryDate);
      localState = {
        unlockedResourceIds: Array.isArray(parsed.unlockedResourceIds)
          ? parsed.unlockedResourceIds
          : [],
        brainGameWins: Number(parsed.brainGameWins || 0),
        isProSubscriber: localProActive,
        proPlan: localProActive ? parsed.proPlan || null : null,
        proExpiryDate: localProActive ? parsed.proExpiryDate || null : null,
      };
    }
  } catch {
    // ignore
  }

  try {
    const res = await fetch(
      `${API_BASE_URL}/users/access-status?userKey=${encodeURIComponent(userKey)}`
    );
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        const mergedIds = Array.from(
          new Set([...localState.unlockedResourceIds, ...(json.data.unlockedResourceIds || [])])
        );
        const serverProActive = isProActiveClient(
          json.data.isProSubscriber,
          json.data.proExpiryDate
        );
        const merged: UserAccessStatus = {
          unlockedResourceIds: mergedIds,
          brainGameWins: Math.max(localState.brainGameWins, Number(json.data.brainGameWins || 0)),
          isProSubscriber: serverProActive,
          proPlan: serverProActive ? json.data.proPlan || localState.proPlan || null : null,
          proExpiryDate: serverProActive ? json.data.proExpiryDate || null : null,
        };
        try {
          localStorage.setItem(storageKey, JSON.stringify(merged));
        } catch {
          // ignore
        }
        return merged;
      }
    }
  } catch {
    // fallback to localState
  }

  return localState;
}

/**
 * Unlock a milestone resource after winning a Brain Game (+15 Leaderboard Points)
 */
export async function unlockResourceWithGame(
  resourceId: string,
  gameName: string,
  awardPoints: number = 15
): Promise<{ status: UserAccessStatus; awardedPoints: number }> {
  const userKey = getActiveUserKey();
  const storageKey = `academia_access_${userKey}`;
  const prev = await getUserAccessStatus();
  const nextIds = prev.unlockedResourceIds.includes(resourceId)
    ? prev.unlockedResourceIds
    : [...prev.unlockedResourceIds, resourceId];
  const localUpdated: UserAccessStatus = {
    ...prev,
    unlockedResourceIds: nextIds,
    brainGameWins: prev.brainGameWins + 1,
  };
  try {
    localStorage.setItem(storageKey, JSON.stringify(localUpdated));
  } catch {
    // ignore
  }

  try {
    const res = await fetch(`${API_BASE_URL}/users/unlock-resource`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userKey, resourceId, gameName, awardPoints }),
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        const merged: UserAccessStatus = {
          unlockedResourceIds: Array.from(
            new Set([...nextIds, ...(json.data.unlockedResourceIds || [])])
          ),
          brainGameWins: Math.max(
            localUpdated.brainGameWins,
            Number(json.data.brainGameWins || 0)
          ),
          isProSubscriber: localUpdated.isProSubscriber,
          proExpiryDate: localUpdated.proExpiryDate,
        };
        try {
          localStorage.setItem(storageKey, JSON.stringify(merged));
        } catch {
          // ignore
        }
        window.dispatchEvent(new Event('academia-streak-updated'));
        return { status: merged, awardedPoints: Number(json.data.awardedPoints || 15) };
      }
    }
  } catch {
    // fallback
  }

  window.dispatchEvent(new Event('academia-streak-updated'));
  return { status: localUpdated, awardedPoints: 15 };
}

/**
 * Activate AcademiaPYQ Pro Pass (monthly ₹49 or semester ₹149)
 */
export async function subscribeProPass(
  plan: 'monthly' | 'semester'
): Promise<UserAccessStatus> {
  const userKey = getActiveUserKey();
  const storageKey = `academia_access_${userKey}`;
  const prev = await getUserAccessStatus();
  const durationDays = plan === 'semester' ? 180 : 30;
  const fallbackExpiry = new Date(Date.now() + durationDays * 86400000).toISOString();
  const localUpdated: UserAccessStatus = {
    ...prev,
    isProSubscriber: true,
    proExpiryDate: fallbackExpiry,
  };

  try {
    localStorage.setItem(storageKey, JSON.stringify(localUpdated));
  } catch {
    // ignore
  }

  try {
    const res = await fetch(`${API_BASE_URL}/users/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userKey, plan }),
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        const merged: UserAccessStatus = {
          ...localUpdated,
          isProSubscriber: true,
          proExpiryDate: json.data.proExpiryDate || fallbackExpiry,
        };
        try {
          localStorage.setItem(storageKey, JSON.stringify(merged));
        } catch {
          // ignore
        }
        return merged;
      }
    }
  } catch {
    // fallback
  }

  return localUpdated;
}

/**
 * Deactivate Pro Pass (for testing/demo reset)
 */
export async function deactivateProPass(): Promise<UserAccessStatus> {
  const userKey = getActiveUserKey();
  const storageKey = `academia_access_${userKey}`;
  const prev = await getUserAccessStatus();
  const localReset: UserAccessStatus = {
    ...prev,
    isProSubscriber: false,
    proPlan: null,
    proExpiryDate: null,
  };

  try {
    localStorage.setItem(storageKey, JSON.stringify(localReset));
  } catch {
    // ignore storage errors
  }

  try {
    await fetch(`${API_BASE_URL}/users/unsubscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userKey }),
    });
  } catch {
    // ignore network errors
  }

  return localReset;
}

/**
 * Fetch merchant UPI config & upi://pay deep link URI for Direct UPI QR
 */
export async function getUpiPaymentConfig(
  plan: 'monthly' | 'semester'
): Promise<UpiPaymentConfig> {
  const res = await fetch(`${API_BASE_URL}/payments/upi-config?plan=${encodeURIComponent(plan)}`);
  const json = await res.json().catch(() => ({}));
  if (res.ok && json.success && json.data) {
    return json.data as UpiPaymentConfig;
  }
  const amount = plan === 'semester' ? 149 : 49;
  const upiId = '6265021647-2@ybl';
  return {
    upiId,
    merchantName: 'Abhinav Kanwar',
    amount,
    plan,
    upiUri: `upi://pay?pa=${upiId}&pn=Abhinav%20Kanwar&am=${amount}&cu=INR`,
    configured: true,
  };
}

/**
 * Submit 12-digit UPI UTR / Reference ID for Admin verification
 */
export async function submitUpiUtr(payload: {
  studentName: string;
  studentEmail?: string;
  plan: 'monthly' | 'semester';
  utrNumber: string;
}): Promise<UpiPaymentTransaction> {
  const userKey = getActiveUserKey();
  const res = await fetch(`${API_BASE_URL}/payments/submit-utr`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userKey, ...payload }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.message || 'Failed to submit UPI UTR.');
  }
  return json.data as UpiPaymentTransaction;
}

/**
 * Check current student's UPI payment & Pro Pass status
 */
export async function getMyUpiPaymentStatus(): Promise<{
  latestTransaction: UpiPaymentTransaction | null;
  isProSubscriber: boolean;
  proPlan?: 'monthly' | 'semester' | null;
  proExpiryDate?: string | null;
}> {
  const userKey = getActiveUserKey();
  try {
    const res = await fetch(
      `${API_BASE_URL}/payments/my-status?userKey=${encodeURIComponent(userKey)}`
    );
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.success && json.data) {
      const storageKey = `academia_access_${userKey}`;
      const prev = await getUserAccessStatus();
      const activeNow = isProActiveClient(json.data.isProSubscriber, json.data.proExpiryDate);
      try {
        localStorage.setItem(
          storageKey,
          JSON.stringify({
            ...prev,
            isProSubscriber: activeNow,
            proPlan: activeNow ? json.data.proPlan || 'monthly' : null,
            proExpiryDate: activeNow ? json.data.proExpiryDate || prev.proExpiryDate : null,
          })
        );
      } catch {
        // ignore
      }
      return {
        ...json.data,
        isProSubscriber: activeNow,
        proPlan: activeNow ? json.data.proPlan || null : null,
        proExpiryDate: activeNow ? json.data.proExpiryDate || null : null,
      };
    }
  } catch {
    // ignore
  }
  return { latestTransaction: null, isProSubscriber: false };
}

/**
 * Admin: Fetch all UPI Pro payment submissions
 */
export async function getAdminUpiPayments(
  adminKey = DEFAULT_ADMIN_KEY
): Promise<UpiPaymentTransaction[]> {
  const res = await fetch(`${API_BASE_URL}/payments/admin/list`, {
    headers: { 'x-admin-key': adminKey },
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.message || 'Failed to load UPI payment requests.');
  }
  return (json.data || []) as UpiPaymentTransaction[];
}

/**
 * Admin: Approve a student's UPI UTR payment and activate Pro Pass
 */
export async function approveUpiPayment(
  id: string,
  adminKey = DEFAULT_ADMIN_KEY
): Promise<UpiPaymentTransaction> {
  const res = await fetch(`${API_BASE_URL}/payments/admin/${encodeURIComponent(id)}/approve`, {
    method: 'PATCH',
    headers: { 'x-admin-key': adminKey },
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.message || 'Failed to approve payment.');
  }
  return json.data as UpiPaymentTransaction;
}

/**
 * Admin: Reject a student's UPI UTR payment
 */
export async function rejectUpiPayment(
  id: string,
  adminKey = DEFAULT_ADMIN_KEY
): Promise<UpiPaymentTransaction> {
  const res = await fetch(`${API_BASE_URL}/payments/admin/${encodeURIComponent(id)}/reject`, {
    method: 'PATCH',
    headers: { 'x-admin-key': adminKey },
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.message || 'Failed to reject payment.');
  }
  return json.data as UpiPaymentTransaction;
}

/**
 * Fetch today's Gemini-analyzed Mixed-PDF Daily Quiz
 */
export async function getDailyMixedQuiz(
  branch: string = 'CSE',
  semester?: number | 'All'
): Promise<DailyMixedQuizData> {
  const userKey = getActiveUserKey();
  const params = new URLSearchParams({
    userKey,
    branch,
  });
  if (semester && semester !== 'All') {
    params.set('semester', String(semester));
  }
  const res = await fetch(`${API_BASE_URL}/daily-quiz/today?${params.toString()}`);
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success || !json.data) {
    throw new Error(json.message || 'Failed to load Daily Mixed Quiz.');
  }
  const data = json.data as DailyMixedQuizData;
  try {
    const localRaw = localStorage.getItem(`academia_dq_done_${userKey}_${data.dateKey}`);
    if (localRaw && !data.alreadyAttempted) {
      data.alreadyAttempted = true;
      data.existingAttempt = JSON.parse(localRaw) as DailyQuizLeaderboardEntry;
    }
  } catch {
    // ignore
  }
  return data;
}

/**
 * Fetch today's Daily Quiz Leaderboard (resets at 12 midnight IST)
 */
export async function getDailyQuizLeaderboard(): Promise<{
  dateKey: string;
  countdownSeconds: number;
  entries: DailyQuizLeaderboardEntry[];
}> {
  const res = await fetch(`${API_BASE_URL}/daily-quiz/leaderboard`);
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success || !json.data) {
    throw new Error(json.message || 'Failed to load Daily Quiz Leaderboard.');
  }
  return json.data;
}

/**
 * Submit today's Daily Mixed Quiz attempt
 */
export async function submitDailyQuizScore(payload: {
  studentName: string;
  branch: string;
  semester?: number;
  score: number;
  totalQuestions: number;
  timeTakenSeconds: number;
}): Promise<DailyQuizLeaderboardEntry> {
  const userKey = getActiveUserKey();
  const res = await fetch(`${API_BASE_URL}/daily-quiz/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userKey, ...payload }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success || !json.data) {
    throw new Error(json.message || 'Failed to submit Daily Quiz score.');
  }
  const entry = json.data as DailyQuizLeaderboardEntry;
  try {
    localStorage.setItem(
      `academia_dq_done_${userKey}_${entry.dateKey}`,
      JSON.stringify(entry)
    );
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event('academia-streak-updated'));
  return entry;
}

/**
 * Fetch student profile (MongoDB + localStorage fallback)
 */
export async function getStudentProfile(): Promise<StudentProfileData> {
  const userKey = getActiveUserKey();
  const storageKey = `academia_profile_${userKey}`;
  let local: Partial<StudentProfileData> = {};
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) local = JSON.parse(raw);
  } catch {
    // ignore
  }

  try {
    const res = await fetch(
      `${API_BASE_URL}/users/profile?userKey=${encodeURIComponent(userKey)}`
    );
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.success && json.data) {
      const merged: StudentProfileData = {
        ...json.data,
        name: local.name || json.data.name,
        email: local.email || json.data.email,
        branch: local.branch || json.data.branch || 'CSE',
        semester: local.semester || json.data.semester || 3,
        goal: local.goal || '',
      };
      return merged;
    }
  } catch {
    // fallback
  }

  return {
    name: local.name || 'IIIT-NR Student',
    email: local.email || 'student@iiitnr.edu.in',
    branch: (local.branch as any) || 'CSE',
    semester: local.semester || 3,
    goal: local.goal || '',
    points: 0,
    streakDays: 0,
    brainGameWins: 0,
    isProSubscriber: false,
    badges: [],
  };
}

/**
 * Update student profile (MongoDB + localStorage)
 */
export async function updateStudentProfile(payload: {
  name: string;
  email: string;
  branch: string;
  semester: number;
  goal?: string;
}): Promise<StudentProfileData> {
  const userKey = getActiveUserKey();
  const storageKey = `academia_profile_${userKey}`;
  try {
    localStorage.setItem(storageKey, JSON.stringify(payload));
    window.dispatchEvent(new CustomEvent('academia-profile-updated', { detail: payload }));
  } catch {
    // ignore
  }

  try {
    const res = await fetch(`${API_BASE_URL}/users/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userKey, ...payload }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.success && json.data) {
      return { ...json.data, goal: payload.goal || '' };
    }
  } catch {
    // fallback
  }

  return {
    name: payload.name,
    email: payload.email,
    branch: payload.branch as any,
    semester: payload.semester,
    goal: payload.goal || '',
    points: 0,
    streakDays: 0,
    brainGameWins: 0,
    isProSubscriber: false,
    badges: [],
  };
}

function buildCircleHeaders(adminKey?: string, userEmail?: string): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (adminKey) headers['x-admin-key'] = adminKey;
  if (userEmail) headers['x-user-email'] = userEmail;
  return headers;
}

export async function getSocialCircles(
  branch: 'CSE' | 'DSAI' | 'ECE',
  options?: { adminKey?: string; userEmail?: string }
): Promise<{
  isBranchAdmin: boolean;
  branchAdmin: { name: string; email: string; subtitle: string };
  circles: SocialCircleSummary[];
}> {
  const userKey = getActiveUserKey();
  const res = await fetch(
    `${API_BASE_URL}/circles?branch=${encodeURIComponent(branch)}&userKey=${encodeURIComponent(userKey)}`,
    { headers: buildCircleHeaders(options?.adminKey, options?.userEmail) }
  );
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.message || 'Failed to load social circles');
  }
  return {
    isBranchAdmin: Boolean(json.isBranchAdmin),
    branchAdmin: json.branchAdmin,
    circles: json.data || [],
  };
}

export async function getSocialCircleDetail(
  branch: 'CSE' | 'DSAI' | 'ECE',
  semester: number,
  options?: { adminKey?: string; userEmail?: string }
): Promise<SocialCircleDetail> {
  const userKey = getActiveUserKey();
  const res = await fetch(
    `${API_BASE_URL}/circles/${encodeURIComponent(branch)}/${semester}?userKey=${encodeURIComponent(userKey)}`,
    { headers: buildCircleHeaders(options?.adminKey, options?.userEmail) }
  );
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.message || 'Failed to load circle details');
  }
  return json.data;
}

export async function requestJoinSocialCircle(
  branch: 'CSE' | 'DSAI' | 'ECE',
  semester: number,
  payload: { name: string; email?: string; introNote?: string }
): Promise<{ status: string; message: string }> {
  const userKey = getActiveUserKey();
  const res = await fetch(
    `${API_BASE_URL}/circles/${encodeURIComponent(branch)}/${semester}/request`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userKey, ...payload }),
    }
  );
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.message || 'Failed to send join request');
  }
  return { status: json.status, message: json.message };
}

export async function leaveOrCancelSocialCircle(
  branch: 'CSE' | 'DSAI' | 'ECE',
  semester: number
): Promise<void> {
  const userKey = getActiveUserKey();
  const res = await fetch(
    `${API_BASE_URL}/circles/${encodeURIComponent(branch)}/${semester}/request`,
    {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userKey }),
    }
  );
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.message || 'Failed to update membership');
  }
}

export async function reviewSocialCircleRequest(
  branch: 'CSE' | 'DSAI' | 'ECE',
  semester: number,
  targetUserKey: string,
  action: 'approve' | 'reject' | 'remove',
  options?: { adminKey?: string; userEmail?: string }
): Promise<string> {
  const res = await fetch(
    `${API_BASE_URL}/circles/${encodeURIComponent(branch)}/${semester}/requests/${encodeURIComponent(targetUserKey)}`,
    {
      method: 'PATCH',
      headers: buildCircleHeaders(options?.adminKey, options?.userEmail),
      body: JSON.stringify({ action }),
    }
  );
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.message || 'Failed to review request');
  }
  return json.message;
}

export async function sendSocialCircleMessage(
  branch: 'CSE' | 'DSAI' | 'ECE',
  semester: number,
  payload: { senderName: string; text: string },
  options?: { adminKey?: string; userEmail?: string }
): Promise<void> {
  const userKey = getActiveUserKey();
  const res = await fetch(
    `${API_BASE_URL}/circles/${encodeURIComponent(branch)}/${semester}/messages`,
    {
      method: 'POST',
      headers: buildCircleHeaders(options?.adminKey, options?.userEmail),
      body: JSON.stringify({ userKey, ...payload }),
    }
  );
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.message || 'Failed to send message');
  }
}

export async function getBranchPendingRequests(
  branch: 'CSE' | 'DSAI' | 'ECE',
  options?: { adminKey?: string; userEmail?: string }
): Promise<BranchPendingRequestItem[]> {
  const res = await fetch(
    `${API_BASE_URL}/circles/admin/pending?branch=${encodeURIComponent(branch)}`,
    { headers: buildCircleHeaders(options?.adminKey, options?.userEmail) }
  );
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.message || 'Failed to load pending requests');
  }
  return json.data || [];
}

export interface DirectUpiConfig {
  upiId: string;
  merchantName: string;
  amount: number;
  plan: 'monthly' | 'semester';
  resourceId: string | null;
  itemTitle: string;
  orderCode: string;
  upiUri: string;
}

export interface PaymentRequestDoc {
  _id: string;
  requestId: string;
  orderCode: string;
  userId: string;
  studentName: string;
  studentEmail: string;
  resourceId?: string;
  plan?: 'monthly' | 'semester';
  itemTitle: string;
  amount: number;
  utrNumber: string;
  upiId: string;
  screenshotDataUrl?: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNote?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
}

export async function getDirectUpiConfig(
  plan: 'monthly' | 'semester' = 'monthly',
  resourceId?: string
): Promise<DirectUpiConfig> {
  const params = new URLSearchParams({ plan });
  if (resourceId) params.set('resourceId', resourceId);
  const res = await apiFetch(`/payments/upi-config?${params.toString()}`);
  const json = await res.json().catch(() => ({}));
  if (res.ok && json.success && json.data) {
    return json.data as DirectUpiConfig;
  }
  const envUpi = ((import.meta as any).env?.VITE_ADMIN_UPI_ID as string) || '6265021647-2@ybl';
  const amount = plan === 'semester' ? 149 : 49;
  const orderCode = `APQ-${Math.floor(1000 + Math.random() * 9000)}`;
  return {
    upiId: envUpi,
    merchantName: 'AcademiaPYQ',
    amount,
    plan,
    resourceId: resourceId || null,
    itemTitle: plan === 'semester' ? 'AcademiaPYQ Pro Pass (Semester · 180 Days)' : 'AcademiaPYQ Pro Pass (Monthly · 30 Days)',
    orderCode,
    upiUri: `upi://pay?pa=${encodeURIComponent(envUpi)}&pn=AcademiaPYQ&am=${amount}&cu=INR&tn=${encodeURIComponent(orderCode)}`,
  };
}

export async function submitDirectUpiRequest(payload: {
  studentName?: string;
  studentEmail?: string;
  plan?: 'monthly' | 'semester';
  resourceId?: string;
  orderCode?: string;
  utrNumber: string;
  screenshotDataUrl?: string;
}): Promise<PaymentRequestDoc> {
  const userKey = getActiveUserKey();
  const res = await apiFetch('/payments/submit-request', {
    method: 'POST',
    body: JSON.stringify({ userKey, ...payload }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success || !json.data) {
    throw new Error(json.message || 'Failed to submit UPI UTR request');
  }
  return json.data as PaymentRequestDoc;
}

export async function getMyPaymentRequests(): Promise<{
  requests: PaymentRequestDoc[];
  latestRequest: PaymentRequestDoc | null;
  isProSubscriber: boolean;
  proPlan?: 'monthly' | 'semester' | null;
  proExpiryDate?: string | null;
}> {
  const userKey = getActiveUserKey();
  try {
    const res = await apiFetch(`/payments/my-requests?userKey=${encodeURIComponent(userKey)}`);
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.success && json.data) {
      return json.data;
    }
  } catch {
    // ignore
  }
  return { requests: [], latestRequest: null, isProSubscriber: false };
}

export async function getAdminPaymentRequests(adminKey?: string): Promise<PaymentRequestDoc[]> {
  const key = adminKey || localStorage.getItem('academia_admin_key') || '';
  const res = await apiFetch('/admin/payments', {
    headers: key ? { 'x-admin-key': key } : {},
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.message || 'Failed to load payment requests');
  }
  return (json.data || []) as PaymentRequestDoc[];
}

export async function reviewAdminPaymentRequest(
  requestId: string,
  action: 'approve' | 'reject',
  adminKey?: string,
  adminNote?: string
): Promise<PaymentRequestDoc> {
  const key = adminKey || localStorage.getItem('academia_admin_key') || '';
  const res = await apiFetch(`/admin/payments/${encodeURIComponent(requestId)}`, {
    method: 'PATCH',
    headers: key ? { 'x-admin-key': key } : {},
    body: JSON.stringify({ action, adminNote }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success || !json.data) {
    throw new Error(json.message || `Failed to ${action} payment request`);
  }
  return json.data as PaymentRequestDoc;
}

// ============================================================================
// Study Circle: Instagram Friends + WhatsApp 1-on-1 DMs & Admin Group Chats
// ============================================================================

export async function searchPeers(params: {
  q?: string;
  branch?: string;
  semester?: string | number;
}): Promise<PeerProfile[]> {
  const userKey = getActiveUserKey();
  const qs = new URLSearchParams({ userKey });
  if (params.q) qs.set('q', params.q);
  if (params.branch) qs.set('branch', params.branch);
  if (params.semester) qs.set('semester', String(params.semester));
  const res = await fetch(`${API_BASE_URL}/social/people?${qs.toString()}`);
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) throw new Error(json.message || 'Failed to search classmates');
  return json.data || [];
}

export async function getFriendsData(): Promise<{
  friends: PeerProfile[];
  incomingRequests: PeerProfile[];
  sentRequests: PeerProfile[];
}> {
  const userKey = getActiveUserKey();
  const res = await fetch(`${API_BASE_URL}/social/friends?userKey=${encodeURIComponent(userKey)}`);
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) throw new Error(json.message || 'Failed to load friends');
  return json.data || { friends: [], incomingRequests: [], sentRequests: [] };
}

export async function sendFriendRequest(payload: {
  requesterName: string;
  requesterEmail?: string;
  requesterBranch?: string;
  requesterSemester?: number;
  recipient: PeerProfile;
}): Promise<string> {
  const userKey = getActiveUserKey();
  const res = await fetch(`${API_BASE_URL}/social/friends/request`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      userKey,
      requesterName: payload.requesterName,
      requesterEmail: payload.requesterEmail || '',
      requesterBranch: payload.requesterBranch || 'CSE',
      requesterSemester: payload.requesterSemester || 3,
      recipientKey: payload.recipient.userKey,
      recipientName: payload.recipient.name,
      recipientEmail: payload.recipient.email,
      recipientBranch: payload.recipient.branch,
      recipientSemester: payload.recipient.semester,
    }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) throw new Error(json.message || 'Failed to send request');
  return json.message;
}

export async function respondFriendRequest(
  requesterKey: string,
  action: 'accept' | 'decline'
): Promise<string> {
  const userKey = getActiveUserKey();
  const res = await fetch(`${API_BASE_URL}/social/friends/respond`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userKey, requesterKey, action }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) throw new Error(json.message || 'Failed to update friend request');
  return json.message;
}

export async function getDirectMessages(friendKey: string): Promise<{
  threadKey: string;
  online: boolean;
  messages: DirectMessageDoc[];
}> {
  const userKey = getActiveUserKey();
  const res = await fetch(
    `${API_BASE_URL}/social/dm/${encodeURIComponent(friendKey)}?userKey=${encodeURIComponent(userKey)}`
  );
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) throw new Error(json.message || 'Failed to load chat');
  return json.data;
}

export async function sendDirectMessage(
  friendKey: string,
  payload: { senderName: string; text: string; attachment?: ChatAttachment }
): Promise<DirectMessageDoc> {
  const userKey = getActiveUserKey();
  const res = await fetch(`${API_BASE_URL}/social/dm/${encodeURIComponent(friendKey)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userKey, ...payload }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) throw new Error(json.message || 'Failed to send message');
  return json.data;
}

export async function getCustomGroups(): Promise<CustomGroupSummary[]> {
  const userKey = getActiveUserKey();
  const res = await fetch(`${API_BASE_URL}/social/groups?userKey=${encodeURIComponent(userKey)}`);
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) throw new Error(json.message || 'Failed to load groups');
  return json.data || [];
}

export async function createCustomGroup(payload: {
  name: string;
  description?: string;
  branchTag?: string;
  semesterTag?: number;
  requireApproval?: boolean;
  creatorName: string;
  creatorEmail?: string;
  creatorBranch?: string;
  creatorSemester?: number;
  initialMembers?: PeerProfile[];
}): Promise<CustomGroupDetail> {
  const creatorKey = getActiveUserKey();
  const res = await fetch(`${API_BASE_URL}/social/groups`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ creatorKey, ...payload }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) throw new Error(json.message || 'Failed to create group');
  return json.data;
}

export async function getCustomGroupDetail(groupId: string): Promise<CustomGroupDetail> {
  const userKey = getActiveUserKey();
  const res = await fetch(
    `${API_BASE_URL}/social/groups/${encodeURIComponent(groupId)}?userKey=${encodeURIComponent(userKey)}`
  );
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) throw new Error(json.message || 'Failed to load group');
  return json.data;
}

export async function joinCustomGroup(
  groupId: string,
  payload: { name: string; email?: string; branch?: string; semester?: number }
): Promise<{ status: string; message: string }> {
  const userKey = getActiveUserKey();
  const res = await fetch(`${API_BASE_URL}/social/groups/${encodeURIComponent(groupId)}/join`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userKey, ...payload }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) throw new Error(json.message || 'Failed to join group');
  return { status: json.status, message: json.message };
}

export async function manageCustomGroup(
  groupId: string,
  payload: {
    action: 'add_member' | 'remove_member' | 'make_admin' | 'rename' | 'approve' | 'reject' | 'exit';
    targetUserKey?: string;
    targetUser?: PeerProfile;
    newName?: string;
  }
): Promise<string> {
  const actorKey = getActiveUserKey();
  const res = await fetch(`${API_BASE_URL}/social/groups/${encodeURIComponent(groupId)}/manage`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ actorKey, ...payload }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) throw new Error(json.message || 'Failed to update group');
  return json.message;
}

export async function sendCustomGroupMessage(
  groupId: string,
  payload: { senderName: string; text: string; attachment?: ChatAttachment }
): Promise<void> {
  const userKey = getActiveUserKey();
  const res = await fetch(`${API_BASE_URL}/social/groups/${encodeURIComponent(groupId)}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userKey, ...payload }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) throw new Error(json.message || 'Failed to send message');
}

export async function deleteCustomGroup(groupId: string, confirmText: string): Promise<string> {
  const actorKey = getActiveUserKey();
  const res = await fetch(`${API_BASE_URL}/social/groups/${encodeURIComponent(groupId)}/manage`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ actorKey, action: 'delete_group', confirmText }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) throw new Error(json.message || 'Failed to delete group');
  return json.message;
}

// ============================================================================
// 1-on-1 Peer Mentorship Directory & Session Booking
// ============================================================================

export async function getPeerMentors(params?: {
  branch?: string;
  focusArea?: string;
  q?: string;
}): Promise<{
  mentors: PeerMentorDoc[];
  myMentorProfile: PeerMentorDoc | null;
  myMenteeSessions: MentorBookingDoc[];
  incomingMentorRequests: MentorBookingDoc[];
}> {
  const userKey = getActiveUserKey();
  const qs = new URLSearchParams({ userKey });
  if (params?.branch) qs.set('branch', params.branch);
  if (params?.focusArea) qs.set('focusArea', params.focusArea);
  if (params?.q) qs.set('q', params.q);
  const res = await fetch(`${API_BASE_URL}/mentors?${qs.toString()}`);
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) throw new Error(json.message || 'Failed to load mentors');
  return (
    json.data || {
      mentors: [],
      myMentorProfile: null,
      myMenteeSessions: [],
      incomingMentorRequests: [],
    }
  );
}

export async function applyAsMentor(payload: {
  name: string;
  email?: string;
  branch: 'CSE' | 'DSAI' | 'ECE';
  semester: number;
  cgpaOrRankBadge: string;
  focusAreas: string[];
  expertiseTags: string[];
  bio: string;
  availableSlots: string[];
  isActive?: boolean;
}): Promise<PeerMentorDoc> {
  const userKey = getActiveUserKey();
  const res = await fetch(`${API_BASE_URL}/mentors/apply`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userKey, ...payload }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) throw new Error(json.message || 'Failed to save mentor profile');
  return json.data;
}

export async function bookMentorSession(payload: {
  studentName: string;
  studentEmail?: string;
  mentorId: string;
  topic: string;
  preferredSlot: string;
  notes?: string;
}): Promise<MentorBookingDoc> {
  const userKey = getActiveUserKey();
  const res = await fetch(`${API_BASE_URL}/mentors/book`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userKey, ...payload }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) throw new Error(json.message || 'Failed to book session');
  return json.data;
}

export async function updateMentorshipSessionStatus(
  sessionId: string,
  status: 'accepted' | 'completed' | 'declined'
): Promise<MentorBookingDoc> {
  const res = await fetch(
    `${API_BASE_URL}/mentors/sessions/${encodeURIComponent(sessionId)}/status`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    }
  );
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) throw new Error(json.message || 'Failed to update session');
  return json.data;
}

// ============================================================================
// Brain Arena (Server-Verified Attempts, 3 Games, Cooldown & Fallback Quiz)
// ============================================================================

export type ArenaGameType = 'branch_challenge' | 'fallback_quiz';

export interface ArenaStatusResponse {
  failedAttempts: number;
  cooldownSecondsRemaining: number;
  fallbackUnlocked: boolean;
  pointsAwarded: boolean;
  unlocked: boolean;
}

export interface ArenaAttemptStartResponse {
  attemptId: string;
  gameType: ArenaGameType;
  timeLimitSeconds: number | null;
  puzzle: any;
  failedAttempts: number;
  fallbackUnlocked: boolean;
}

export interface ArenaSubmitResponse {
  passed: boolean;
  score: number;
  message: string;
  failedAttempts?: number;
  cooldownSecondsRemaining?: number;
  fallbackUnlocked?: boolean;
  awardedPoints: number;
  isGuest?: boolean;
  totalPoints?: number;
  unlockedResourceIds?: string[];
  brainGameWins?: number;
  resourceId?: string;
  status?: UserAccessStatus;
}

export async function getArenaStatus(resourceId: string): Promise<ArenaStatusResponse> {
  const userKey = getActiveUserKey();
  const res = await fetch(
    `${API_BASE_URL}/arena/status?userKey=${encodeURIComponent(userKey)}&resourceId=${encodeURIComponent(resourceId)}`
  );
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.message || 'Failed to load arena status');
  }
  return json.data;
}

export async function startArenaAttempt(
  resourceId: string,
  gameType: ArenaGameType,
  options?: { branch?: string; semester?: number }
): Promise<ArenaAttemptStartResponse> {
  const userKey = getActiveUserKey();
  const res = await fetch(`${API_BASE_URL}/arena/attempt`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      userKey,
      resourceId,
      gameType,
      ...(options?.branch ? { branch: options.branch } : {}),
      ...(options?.semester ? { semester: options.semester } : {}),
    }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    const err: any = new Error(json.message || 'Failed to start attempt');
    err.cooldownSecondsRemaining = json.cooldownSecondsRemaining || 0;
    throw err;
  }
  return json.data;
}

export async function submitArenaAttempt(
  attemptId: string,
  resourceId: string,
  submission: any
): Promise<ArenaSubmitResponse> {
  const userKey = getActiveUserKey();
  const res = await fetch(`${API_BASE_URL}/arena/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userKey, attemptId, submission }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.message || 'Failed to submit attempt');
  }
  const data: ArenaSubmitResponse = json.data;

  if (data.passed) {
    const prev = await getUserAccessStatus();
    const nextIds = Array.from(
      new Set([
        ...prev.unlockedResourceIds,
        ...(data.unlockedResourceIds || []),
        resourceId,
      ])
    );
    const updatedStatus: UserAccessStatus = {
      ...prev,
      unlockedResourceIds: nextIds,
      brainGameWins: data.brainGameWins || prev.brainGameWins + 1,
    };
    try {
      localStorage.setItem(`academia_access_${userKey}`, JSON.stringify(updatedStatus));
    } catch {
      // ignore
    }
    data.status = updatedStatus;
  }

  return data;
}

export interface ScenarioGauntletQuestion {
  id: string;
  type: 'detective' | 'number_series' | 'paheli_paradox';
  title: string;
  promptEn: string;
  storyHinglish: string;
  clues?: string[];
  sequence?: string[];
  options: [string, string, string, string];
  optionsHinglish?: [string, string, string, string];
  hint: string;
  hintHinglish?: string;
}

export interface ScenarioGauntletResponse {
  runId: string;
  mode: 'scenario_gauntlet';
  timeLimitSec: number;
  source: 'ai' | 'pool' | 'bank';
  model: string;
  alreadyUnlocked?: boolean;
  isOfflinePractice?: boolean;
  questions: ScenarioGauntletQuestion[];
}

export interface BranchQuizQuestion {
  id: string;
  difficulty: 'easy' | 'medium' | 'hard';
  topic: string;
  prompt: string;
  codeSnippet?: string;
  options: [string, string, string, string];
}

export interface BranchQuizRunResponse {
  runId: string;
  mode: 'branch_quiz';
  branch: 'CSE' | 'DSAI' | 'ECE';
  timeLimitSec: number;
  source: 'ai' | 'pool' | 'bank';
  isPracticeMode: boolean;
  isOfflinePractice?: boolean;
  dailyRunsUsed: number;
  dailyRunsCap: number;
  questions: BranchQuizQuestion[];
}

export interface GradeRunQuestionResult {
  index: number;
  correctIndex: number;
  selectedIndex: number;
  isCorrect: boolean;
  explanation: string;
  explanationHinglish?: string;
}

export interface GradeRunResponse {
  runId: string;
  mode: 'scenario_gauntlet' | 'branch_quiz';
  score: number;
  total: number;
  passed: boolean;
  timedOutServer?: boolean;
  awardedPoints: number;
  unlocked: boolean;
  perfectSweep: boolean;
  isPracticeMode: boolean;
  dailyCapReached?: boolean;
  cooldownSeconds: number;
  badges: string[];
  unlockedResourceIds: string[];
  totalPoints: number;
  results: GradeRunQuestionResult[];
}

export async function pingServerHealth(): Promise<void> {
  try {
    await fetch(`${API_BASE_URL}/health`, { method: 'GET' });
  } catch {
    // Silent wake-up ping
  }
}

export async function ensureAuthToken(): Promise<string> {
  const existingUserToken =
    sessionStorage.getItem('academia_auth_token') ||
    localStorage.getItem('academia_auth_token') ||
    localStorage.getItem('academia_token');
  if (existingUserToken) return existingUserToken;

  const existingGuestToken = localStorage.getItem('academia_guest_token');
  if (existingGuestToken) return existingGuestToken;

  const savedGuestId = localStorage.getItem('academia_guest_id') || undefined;
  const res = await fetch(`${API_BASE_URL}/auth/guest-pass`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(savedGuestId ? { guestId: savedGuestId } : {}),
  });
  const json = await res.json().catch(() => ({}));
  if (res.ok && json.success && json.token) {
    try {
      localStorage.setItem('academia_guest_token', json.token);
      if (json.guestId) localStorage.setItem('academia_guest_id', json.guestId);
    } catch {
      // ignore storage errors
    }
    return json.token as string;
  }
  throw new Error(json.message || 'Unable to authenticate session');
}

export async function fetchScenarioGauntlet(
  excludeIds: string[] = [],
  resourceId?: string
): Promise<ScenarioGauntletResponse> {
  const token = await ensureAuthToken();
  const res = await fetch(`${API_BASE_URL}/ai/scenario-gauntlet`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ excludeIds, resourceId }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success || !Array.isArray(json.questions)) {
    throw new Error(json.message || 'Failed to load 3-in-1 Scenario & IQ Gauntlet');
  }
  return {
    runId: String(json.runId || ''),
    mode: 'scenario_gauntlet',
    timeLimitSec: Number(json.timeLimitSec || 60),
    source: json.source === 'ai' ? 'ai' : json.source === 'pool' ? 'pool' : 'bank',
    model: String(json.model || 'server'),
    alreadyUnlocked: Boolean(json.alreadyUnlocked),
    questions: json.questions,
  };
}

export async function fetchBranchQuizRun(
  branch: 'CSE' | 'DSAI' | 'ECE',
  semester?: number
): Promise<BranchQuizRunResponse> {
  const token = await ensureAuthToken();
  const res = await fetch(`${API_BASE_URL}/ai/branch-quiz`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ branch, semester }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success || !Array.isArray(json.questions)) {
    throw new Error(json.message || 'Failed to load Branch Challenge Quiz');
  }
  return {
    runId: String(json.runId || ''),
    mode: 'branch_quiz',
    branch: json.branch || branch,
    timeLimitSec: Number(json.timeLimitSec || 180),
    source: json.source === 'ai' ? 'ai' : json.source === 'pool' ? 'pool' : 'bank',
    isPracticeMode: Boolean(json.isPracticeMode),
    dailyRunsUsed: Number(json.dailyRunsUsed || 0),
    dailyRunsCap: Number(json.dailyRunsCap || 2),
    questions: json.questions,
  };
}

export async function uploadChatAttachment(file: File): Promise<{
  fileUrl: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
}> {
  const form = new FormData();
  form.append('file', file);
  const res = await fetch(`${API_BASE_URL}/social/upload-attachment`, {
    method: 'POST',
    body: form,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success || !json.data) {
    throw new Error(json.message || 'Failed to upload chat file');
  }
  return json.data;
}

export async function gradeQuizRun(
  runId: string,
  answers: number[],
  resourceId?: string
): Promise<GradeRunResponse> {
  const token = await ensureAuthToken();
  const res = await fetch(`${API_BASE_URL}/ai/grade-run`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ runId, answers }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(json.message || 'Failed to grade run');
  }

  // Mirror unlocks & badges in localStorage for guest Student Pass sessions
  const userKey = getActiveUserKey();
  if (json.unlocked && resourceId) {
    try {
      const prev = await getUserAccessStatus();
      const nextIds = Array.from(
        new Set([...prev.unlockedResourceIds, ...(json.unlockedResourceIds || []), resourceId])
      );
      localStorage.setItem(
        `academia_access_${userKey}`,
        JSON.stringify({
          ...prev,
          unlockedResourceIds: nextIds,
          brainGameWins: prev.brainGameWins + (json.isPracticeMode ? 0 : 1),
        })
      );
    } catch {
      // ignore
    }
  }
  if (Array.isArray(json.badges) && json.badges.length > 0) {
    try {
      localStorage.setItem('academia_guest_badges', JSON.stringify(json.badges));
    } catch {
      // ignore
    }
  }

  return json as GradeRunResponse;
}


