/**
 * API Client for HireQ
 * 
 * This module handles all communication with the backend API.
 */

const _raw = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
const API_BASE_URL = _raw.endsWith('/api') ? _raw : `${_raw.replace(/\/+$/, '')}/api`;

// Token storage
let authToken: string | null = null;

// SSR-safe localStorage helpers
const isBrowser = typeof window !== 'undefined';

const AUTH_COOKIE_MAX_AGE = 60 * 60 * 24; // 1 day (middleware gate; JWT expiry enforced by API)

/**
 * Mirror token to localStorage + document.cookie so Next.js middleware can read auth_token
 * on the app origin (API Set-Cookie is scoped to the API host only).
 */
function persistAuthToBrowser(token: string | null) {
  if (!isBrowser) return;
  if (!token) {
    localStorage.removeItem('auth_token');
    let cleared = 'auth_token=; path=/; max-age=0; SameSite=Lax';
    if (window.location.protocol === 'https:') cleared += '; Secure';
    document.cookie = cleared;
    return;
  }
  localStorage.setItem('auth_token', token);
  const value = encodeURIComponent(token);
  let cookie = `auth_token=${value}; path=/; max-age=${AUTH_COOKIE_MAX_AGE}; SameSite=Lax`;
  if (window.location.protocol === 'https:') cookie += '; Secure';
  document.cookie = cookie;
}

/**
 * Set the authentication token (memory + localStorage + cookie for middleware)
 */
export function setAuthToken(token: string | null) {
  authToken = token;
  persistAuthToBrowser(token);
}

function shouldRedirectToLoginOn401(endpoint: string): boolean {
  if (endpoint.includes('/auth/login') || endpoint.includes('/auth/register')) {
    return false;
  }
  if (isBrowser && (window.location.pathname === '/candidate/login' || window.location.pathname === '/login')) {
    return false;
  }
  return true;
}

/**
 * Get the authentication token
 */
export function getAuthToken(): string | null {
  if (!authToken && isBrowser) {
    authToken = localStorage.getItem('auth_token');
  }
  return authToken;
}

/**
 * Execute an authenticated fetch with cookie + optional Bearer credentials and 401 handling
 */
async function authenticatedFetch(
  endpoint: string,
  options: RequestInit = {},
  defaultError = 'Request failed'
): Promise<Response> {
  const token = getAuthToken();

  const headers: HeadersInit = {
    ...options.headers,
  };

  if (token) {
    (headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;
  }

  if (options.body && typeof options.body === 'string') {
    (headers as Record<string, string>)['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (!response.ok) {
    if (response.status === 401 && isBrowser && shouldRedirectToLoginOn401(endpoint)) {
      setAuthToken(null);
      localStorage.removeItem('hireq-storage');
      const isCandidate = window.location.pathname.startsWith('/candidate');
      window.location.href = isCandidate ? '/candidate/login' : '/login';
      throw new Error('Session expired. Please log in again.');
    }

    const error = await response.json().catch(() => ({ detail: defaultError }));
    let message = defaultError || `HTTP ${response.status}`;
    if (typeof error.detail === 'string' && error.detail) {
      message = error.detail;
    } else if (Array.isArray(error.detail)) {
      message = error.detail.map((e: { msg?: string }) => e.msg || JSON.stringify(e)).join('; ');
    } else if (error.detail) {
      message = JSON.stringify(error.detail);
    }
    throw new Error(message);
  }

  return response;
}

/**
 * Make an authenticated API request
 */
async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await authenticatedFetch(endpoint, options, 'Request failed');

  // Handle empty responses
  const text = await response.text();
  if (!text) return {} as T;

  return JSON.parse(text);
}

// ==================== Authentication ====================

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  name: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    is_active: boolean;
    account_status?: string;
    company?: string;
    created_at: string;
    last_login: string | null;
  };
}

export async function login(email: string, password: string): Promise<AuthResponse> {
  const response = await apiRequest<AuthResponse>('/auth/login/json', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });

  setAuthToken(response.access_token);
  return response;
}

export async function register(
  name: string,
  email: string,
  password: string,
  role: 'hr_manager' | 'candidate' = 'hr_manager',
  company?: string
): Promise<AuthResponse> {
  const response = await apiRequest<AuthResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password, role, company }),
  });

  // Only set token if account is approved (candidates get tokens immediately)
  if (response.access_token) {
    setAuthToken(response.access_token);
  }
  return response;
}

export async function logout(): Promise<void> {
  try {
    await apiRequest('/auth/logout', { method: 'POST' });
  } finally {
    setAuthToken(null);
  }
}

export async function getCurrentUser(): Promise<AuthResponse['user']> {
  return apiRequest('/auth/me');
}

// ==================== Resumes ====================

export interface ParsedResumeData {
  name: string;
  email: string;
  phone: string;
  skills: string[];
  education: string;
  experience: string;
  summary?: string;
  linkedin?: string;
  github?: string;
  years_of_experience?: number;
}

export interface ResumeResponse {
  id: string;
  file_name: string;
  is_parsed: boolean;
  parsed_data: ParsedResumeData;
  created_at: string;
}

export async function uploadResume(file: File): Promise<ResumeResponse> {
  const formData = new FormData();
  formData.append('file', file);

  const token = getAuthToken();

  const response = await fetch(`${API_BASE_URL}/resumes/upload`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
    },
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Upload failed' }));
    throw new Error(error.detail);
  }

  return response.json();
}

export async function uploadMultipleResumes(files: File[]): Promise<ResumeResponse[]> {
  const formData = new FormData();
  files.forEach(file => formData.append('files', file));

  const token = getAuthToken();

  const response = await fetch(`${API_BASE_URL}/resumes/upload/batch`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
    },
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Upload failed' }));
    throw new Error(error.detail);
  }

  return response.json();
}

export async function getResumes(): Promise<ResumeResponse[]> {
  return apiRequest('/resumes');
}

export async function getResume(id: string): Promise<ResumeResponse> {
  return apiRequest(`/resumes/${id}`);
}

export async function deleteResume(id: string): Promise<void> {
  await apiRequest(`/resumes/${id}`, { method: 'DELETE' });
}

export async function downloadResume(id: string): Promise<Blob> {
  const token = getAuthToken();

  const response = await fetch(`${API_BASE_URL}/resumes/${id}/download`, {
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error('Failed to download resume');
  }

  return response.blob();
}

// ==================== Job Descriptions ====================

export type ApplicationMode = 'auto_include' | 'require_approval';

export interface JobDescriptionCreate {
  title: string;
  description: string;
  experience_required?: string;
  education_required?: string;
  location?: string;
  salary_range?: string;
  job_type?: string;
  application_mode?: ApplicationMode;
}

export interface JobDescriptionResponse {
  id: string;
  title: string;
  description: string;
  required_skills: string[];
  preferred_skills: string[];
  experience_required: string;
  education_required: string;
  location?: string;
  salary_range?: string;
  job_type: string;
  remote?: boolean;
  is_active: boolean;
  candidates_screened: number;
  company?: string;
  company_logo?: string;
  application_mode: ApplicationMode;
  is_external?: boolean;
  source_platform?: string;
  external_apply_url?: string;
  is_india?: boolean;
  is_worldwide_remote?: boolean;
  is_freelance?: boolean;
  city?: string;
  country?: string;
  match_score?: number;
  created_at: string;
}

export interface ResumeWithScore {
  id: string;
  name: string;
  email: string;
  phone: string;
  skills: string[];
  education: string;
  experience: string;
  score: number;
  skill_matches: string[];
  source?: 'hr_upload' | 'candidate_portal';
  application_id?: string;
  candidate_user_id?: string;
}

export async function createJobDescription(data: JobDescriptionCreate): Promise<JobDescriptionResponse> {
  return apiRequest('/jobs', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getJobDescriptions(): Promise<JobDescriptionResponse[]> {
  return apiRequest('/jobs', { cache: 'no-store' });
}

export async function getJobDescription(id: string): Promise<JobDescriptionResponse> {
  return apiRequest(`/jobs/${id}`);
}

export async function updateJobDescription(id: string, data: Partial<JobDescriptionCreate>): Promise<JobDescriptionResponse> {
  return apiRequest(`/jobs/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteJobDescription(id: string): Promise<void> {
  await apiRequest(`/jobs/${id}`, { method: 'DELETE' });
}
// ==================== Application Approval ====================

export interface PendingApplication {
  application_id: string;
  candidate_id: string;
  candidate_name: string;
  resume_id?: string;
  applied_at: string;
  status: string;
}

export async function getPendingApplications(jobId: string): Promise<PendingApplication[]> {
  return apiRequest(`/jobs/${jobId}/applications/pending`);
}

export async function approveApplication(applicationId: string): Promise<{
  message: string;
  application_id: string;
  screening_result_id?: string;
  score?: number;
}> {
  return apiRequest(`/jobs/applications/${applicationId}/approve`, {
    method: 'PUT',
  });
}

export async function rejectApplication(applicationId: string, reason?: string): Promise<{
  message: string;
  application_id: string;
}> {
  const params = reason ? `?reason=${encodeURIComponent(reason)}` : '';
  return apiRequest(`/jobs/applications/${applicationId}/reject${params}`, {
    method: 'PUT',
  });
}

export async function updateApplicationStatus(
  applicationId: string,
  status: string,
  note?: string
): Promise<{
  message: string;
  application_id: string;
  new_status: string;
  old_status: string;
}> {
  return apiRequest(`/jobs/applications/${applicationId}/status`, {
    method: 'PUT',
    body: JSON.stringify({ status, note }),
  });
}

export async function getApplicationsByStatus(status: string): Promise<CandidateApplication[]> {
  return apiRequest(`/jobs/applications/by-status/${status}`);
}

export async function screenCandidates(jobId: string, resumeIds?: string[]): Promise<ResumeWithScore[]> {
  return apiRequest(`/jobs/${jobId}/screen`, {
    method: 'POST',
    body: JSON.stringify({ resume_ids: resumeIds || [] }),
  });
}

export async function getScreeningResults(jobId: string): Promise<ResumeWithScore[]> {
  return apiRequest(`/jobs/${jobId}/results`);
}

// ==================== Interviews ====================

export interface SentimentAnalysis {
  overall_sentiment: string;
  sentiment_score: number;
  confidence_score: number;
  positive_phrases: string[];
  negative_phrases: string[];
  key_topics: string[];
  clarity_score: number;
  enthusiasm_score: number;
  professionalism_score: number;
}

export interface InterviewResponse {
  id: string;
  resume_id: string;
  file_name: string;
  transcript?: string;
  analysis: SentimentAnalysis;
  is_transcribed: boolean;
  is_analyzed: boolean;
  created_at: string;
}

export async function uploadInterview(resumeId: string, file: File): Promise<InterviewResponse> {
  const formData = new FormData();
  formData.append('file', file);

  const token = getAuthToken();

  const response = await fetch(`${API_BASE_URL}/interviews/upload?resume_id=${resumeId}`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
    },
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Upload failed' }));
    throw new Error(error.detail);
  }

  return response.json();
}

export async function transcribeInterview(interviewId: string): Promise<InterviewResponse> {
  return apiRequest(`/interviews/${interviewId}/transcribe`, { method: 'POST' });
}

export async function analyzeInterview(interviewId: string): Promise<InterviewResponse> {
  return apiRequest(`/interviews/${interviewId}/analyze`, { method: 'POST' });
}

export async function processInterview(interviewId: string): Promise<InterviewResponse> {
  return apiRequest(`/interviews/${interviewId}/process`, { method: 'POST' });
}

export interface InterviewListItem {
  id: string;
  resume_id: string;
  file_name: string;
  candidate_name?: string;
  candidate_email?: string;
  sentiment_score: number;
  confidence_score: number;
  is_analyzed: boolean;
  created_at: string;
}

export async function getInterviews(params?: {
  search?: string;
  min_score?: number;
  max_score?: number;
  analyzed_only?: boolean;
}): Promise<InterviewListItem[]> {
  const queryParts: string[] = [];
  if (params?.search) queryParts.push(`search=${encodeURIComponent(params.search)}`);
  if (params?.min_score != null) queryParts.push(`min_score=${params.min_score}`);
  if (params?.max_score != null) queryParts.push(`max_score=${params.max_score}`);
  if (params?.analyzed_only) queryParts.push('analyzed_only=true');
  const query = queryParts.length ? `?${queryParts.join('&')}` : '';
  return apiRequest(`/interviews${query}`);
}

export async function getInterview(id: string): Promise<InterviewResponse> {
  return apiRequest(`/interviews/${id}`);
}

export async function getInterviewByResume(resumeId: string): Promise<InterviewResponse> {
  return apiRequest(`/interviews/resume/${resumeId}`);
}

// ==================== Reports ====================

export interface CandidateReport {
  candidate_id: string;
  name: string;
  email: string;
  phone: string;
  skills: string[];
  education: string;
  experience: string;
  resume_score: number;
  sentiment_score?: number;
  confidence_score?: number;
  final_score: number;
  recommendation: string;
  skill_matches: string[];
  transcript?: string;
  job_title: string;
  has_interview: boolean;
  generated_at: string;
}

export interface DashboardStats {
  total_resumes: number;
  total_screened: number;
  total_interviews: number;
  average_score: number;
  excellent_matches: number;
  good_matches: number;
  fair_matches: number;
  low_matches: number;
  top_candidates: Array<{
    id: string;
    name: string;
    email: string;
    score: number;
  }>;
  skills_distribution: Array<{
    skill: string;
    count: number;
  }>;
  score_distribution: Array<{
    range: string;
    count: number;
  }>;
}

export async function getCandidateReport(resumeId: string, jobId?: string): Promise<CandidateReport> {
  const query = jobId ? `?job_id=${jobId}` : '';
  return apiRequest(`/reports/${resumeId}${query}`);
}

export async function downloadReportPdf(resumeId: string, jobId?: string): Promise<Blob> {
  const token = getAuthToken();
  const query = jobId ? `?job_id=${jobId}` : '';

  const response = await fetch(`${API_BASE_URL}/reports/${resumeId}/pdf${query}`, {
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error('Failed to download PDF');
  }

  return response.blob();
}

export async function getDashboardStats(): Promise<DashboardStats> {
  return apiRequest('/reports/dashboard/stats');
}

export async function cleanupOrphanedScreeningResults(): Promise<{ message: string; deleted_count: number }> {
  return apiRequest('/reports/cleanup/orphaned-screening-results', {
    method: 'DELETE',
  });
}

// ==================== External Job Pipeline & Maintenance ====================

export interface JobSyncStatusResponse {
  status: string;
  total_jobs: number;
  active_jobs: number;
  active_external_jobs: number;
  india_tech_jobs: number;
  worldwide_remote_jobs: number;
  freelance_jobs: number;
  last_synced_at: string | null;
  source_breakdown: Record<string, number>;
}

export interface JobSyncResultResponse {
  status: string;
  track: string;
  total_scanned: number;
  new_ingested: number;
  existing_updated: number;
  india_tagged: number;
  worldwide_remote_tagged: number;
  freelance_tagged: number;
  pruned_stale_count: number;
  synced_at: string;
}

export async function syncExternalJobs(params?: {
  track?: 'all' | 'fast' | 'india' | 'remote' | 'freelance' | 'enterprise';
  limit_per_company?: number;
  auto_prune?: boolean;
}): Promise<JobSyncResultResponse> {
  const query = new URLSearchParams();
  if (params?.track) query.set('track', params.track);
  if (params?.limit_per_company) query.set('limit_per_company', params.limit_per_company.toString());
  if (params?.auto_prune !== undefined) query.set('auto_prune', params.auto_prune.toString());
  const qs = query.toString();
  return apiRequest(`/jobs/sync-external${qs ? `?${qs}` : ''}`, {
    method: 'POST',
  });
}

export async function pruneStaleJobs(days: number = 30): Promise<{
  status: string;
  pruned_count: number;
  cutoff_days: number;
  cutoff_date: string;
  timestamp: string;
}> {
  return apiRequest(`/jobs/prune-stale?days=${days}`, {
    method: 'POST',
  });
}

export async function getJobSyncStatus(): Promise<JobSyncStatusResponse> {
  return apiRequest('/jobs/sync-status');
}

export async function getCandidateJobSyncStatus(): Promise<JobSyncStatusResponse> {
  return apiRequest('/candidate/sync-status');
}

// ==================== Health Check ====================

export async function healthCheck(): Promise<{ status: string }> {
  return apiRequest('/health');
}

// ==================== Profile Management ====================

export async function updateProfile(data: { name?: string; email?: string; company?: string }): Promise<{ message: string }> {
  return apiRequest('/auth/me', {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function updateNotificationPreferences(preferences: Record<string, boolean>): Promise<{ message: string }> {
  return apiRequest('/auth/me', {
    method: 'PUT',
    body: JSON.stringify({ notification_preferences: preferences }),
  });
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<{ message: string }> {
  return apiRequest('/auth/change-password', {
    method: 'POST',
    body: JSON.stringify({
      current_password: currentPassword,
      new_password: newPassword,
    }),
  });
}

export async function deleteAccount(password: string): Promise<{ message: string }> {
  return apiRequest('/auth/account', {
    method: 'DELETE',
    body: JSON.stringify({ password }),
  });
}

// ==================== Candidate Portal ====================

export interface CandidateApplication {
  id: string;
  candidate_id: string;
  job_id: string;
  job_title?: string;
  company?: string;
  resume_id?: string;
  status: string;
  status_history: Array<{
    from_status?: string;
    to_status: string;
    changed_at: string;
    note?: string;
  }>;
  screening_result_id?: string;
  applied_at: string;
  updated_at: string;
  created_at?: string;
  title?: string;
  candidate_name?: string;
  score?: number;
  score_visible?: boolean;
  feedback?: string;
  feedback_at?: string;
  is_external?: boolean;
  source_platform?: string;
  external_apply_url?: string;
  location?: string;
  source?: string;
  candidate_notes?: string;
}

export interface CandidateApplicationList {
  applications: CandidateApplication[];
  total: number;
  status_counts?: Record<string, number>;
}

export interface JobsFeedParams {
  page?: number;
  limit?: number;
  search?: string;
  quick_filter?: string;
  source_type?: 'all' | 'direct' | 'external';
  job_type?: string;
  location?: string;
  experience?: string;
  work_mode?: string;
  salary_range?: string;
  saved_only?: boolean;
  sort_by?: string;
  skills?: string[];
}

export interface PaginatedJobsFeedResponse {
  jobs: JobDescriptionResponse[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
  counts: {
    all: number;
    direct?: number;
    external?: number;
    high_match: number;
    india: number;
    worldwide_remote: number;
    intern_fresher: number;
    freelance: number;
    remote: number;
    saved: number;
    applied: number;
  };
  facets: {
    locations: string[];
    experience_options: string[];
    salary_options: string[];
    job_types: Record<string, number>;
    work_modes: Record<string, number>;
    location_counts: Record<string, number>;
    experience_counts: Record<string, number>;
    salary_counts: Record<string, number>;
  };
}

export async function getOpenJobs(limit: number = 1000): Promise<JobDescriptionResponse[]> {
  return apiRequest(`/candidate/jobs?limit=${limit}`, { cache: 'no-store' });
}

export async function getOpenJobsFeed(params: JobsFeedParams = {}): Promise<PaginatedJobsFeedResponse> {
  const qs = new URLSearchParams();
  if (params.page) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));
  if (params.search?.trim()) qs.set('search', params.search.trim());
  if (params.quick_filter && params.quick_filter !== 'all') qs.set('quick_filter', params.quick_filter);
  if (params.source_type && params.source_type !== 'all') qs.set('source_type', params.source_type);
  if (params.job_type) qs.set('job_type', params.job_type);
  if (params.location) qs.set('location', params.location);
  if (params.experience) qs.set('experience', params.experience);
  if (params.work_mode && params.work_mode !== 'all') qs.set('work_mode', params.work_mode);
  if (params.salary_range) qs.set('salary_range', params.salary_range);
  if (params.saved_only) qs.set('saved_only', 'true');
  if (params.sort_by) qs.set('sort_by', params.sort_by);
  if (params.skills && params.skills.length > 0) qs.set('skills', params.skills.join(','));
  return apiRequest(`/candidate/jobs/feed?${qs.toString()}`, { cache: 'no-store' });
}

export async function getJobDetail(id: string): Promise<JobDescriptionResponse> {
  return apiRequest(`/candidate/jobs/${id}`);
}

export async function applyToJob(jobId: string, resumeId?: string): Promise<CandidateApplication> {
  return apiRequest(`/candidate/jobs/${jobId}/apply`, {
    method: 'POST',
    body: JSON.stringify({ resume_id: resumeId }),
  });
}

export async function unapplyFromJob(jobId: string): Promise<{ message: string; job_id: string }> {
  return apiRequest(`/candidate/jobs/${jobId}/apply`, {
    method: 'DELETE',
  });
}

export async function updateExternalApplicationStatus(
  applicationId: string,
  status: string,
  note?: string
): Promise<CandidateApplication> {
  return apiRequest(`/candidate/applications/${applicationId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status, note }),
  });
}

export async function updateApplicationNotes(
  applicationId: string,
  notes: string
): Promise<CandidateApplication> {
  return apiRequest(`/candidate/applications/${applicationId}/notes`, {
    method: 'PATCH',
    body: JSON.stringify({ notes }),
  });
}

export async function getCandidateApplications(
  page: number = 1,
  limit: number = 100,
  options?: { status?: string; search?: string; sort?: string }
): Promise<CandidateApplicationList> {
  const skip = (page - 1) * limit;
  const params = new URLSearchParams({
    skip: String(skip),
    limit: String(limit),
  });
  if (options?.status) params.set('status', options.status);
  if (options?.search && options.search.trim()) params.set('search', options.search.trim());
  if (options?.sort) params.set('sort', options.sort);
  return apiRequest(`/candidate/applications?${params.toString()}`);
}

export async function getApplicationDetail(id: string): Promise<CandidateApplication> {
  return apiRequest(`/candidate/applications/${id}`);
}

export async function withdrawApplication(id: string): Promise<{ message: string }> {
  return apiRequest(`/candidate/applications/${id}/withdraw`, {
    method: 'POST',
  });
}

export async function deleteApplication(id: string): Promise<{ message: string }> {
  return apiRequest(`/candidate/applications/${id}`, {
    method: 'DELETE',
  });
}

export async function getCandidateResume(): Promise<ResumeVersion | { resume: ResumeVersion }> {
  return apiRequest('/candidate/resume');
}

export async function uploadCandidateResume(file: File): Promise<ResumeResponse> {
  const formData = new FormData();
  formData.append('file', file);
  const response = await authenticatedFetch('/candidate/resume', {
    method: 'POST',
    body: formData,
  }, 'Upload failed');
  return response.json();
}

// ==================== Multi-Version Resume Management ====================

export interface ResumeVersion {
  id: string;
  _id?: string;
  file_name: string;
  file_size: number;
  version_label: string | null;
  is_primary: boolean;
  version_number: number;
  parsed_data: {
    name: string;
    email: string;
    phone: string;
    skills: string[];
    education: string;
    experience: string;
    projects?: string[];
    summary: string | null;
    certifications: string[];
    languages: string[];
    linkedin: string | null;
    github: string | null;
    years_of_experience: number | null;
  };
  is_parsed: boolean;
  low_resume_confidence?: boolean;
  confidence_warnings?: string[];
  layout_metadata?: {
    file_ext?: string;
    page_count?: number;
    has_tables?: boolean;
    is_multi_column?: boolean;
    word_count?: number;
  };
  created_at: string;
  updated_at: string;
}

export async function getCandidateResumes(): Promise<ResumeVersion[]> {
  return apiRequest('/candidate/resumes');
}

export async function uploadCandidateResumeVersion(file: File, versionLabel?: string): Promise<ResumeVersion> {
  const formData = new FormData();
  formData.append('file', file);
  if (versionLabel) {
    formData.append('version_label', versionLabel);
  }
  const response = await authenticatedFetch('/candidate/resumes', {
    method: 'POST',
    body: formData,
  }, 'Upload failed');
  return response.json();
}

export async function replaceCandidateResumeVersion(resumeId: string, file: File): Promise<ResumeVersion> {
  const formData = new FormData();
  formData.append('file', file);
  const response = await authenticatedFetch(`/candidate/resumes/${resumeId}/replace`, {
    method: 'PUT',
    body: formData,
  }, 'Replace failed');
  return response.json();
}

export async function setResumeAsPrimary(resumeId: string): Promise<{ message: string; resume_id: string }> {
  return apiRequest(`/candidate/resumes/${resumeId}/set-primary`, {
    method: 'PUT',
  });
}

export async function updateResumeLabel(resumeId: string, versionLabel: string): Promise<{ message: string }> {
  return apiRequest(`/candidate/resumes/${resumeId}?version_label=${encodeURIComponent(versionLabel)}`, {
    method: 'PUT',
  });
}

export async function deleteCandidateResume(resumeId: string): Promise<{ message: string }> {
  return apiRequest(`/candidate/resumes/${resumeId}`, {
    method: 'DELETE',
  });
}

export async function viewCandidateResume(resumeId: string): Promise<void> {
  const response = await authenticatedFetch(
    `/candidate/resumes/${resumeId}/download`,
    { method: 'GET' },
    'Failed to download resume'
  );

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);

  // Open in a new tab for viewing
  window.open(url, '_blank', 'noopener,noreferrer');

  // Clean up blob URL after a delay
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

// ==================== Resume Percentile & Rankings ====================

export interface PercentileData {
  percentile: number;
  total_candidates: number;
  badge: string;
  rank: number;
  score: number;
}

export async function getResumePercentile(resumeId: string): Promise<PercentileData> {
  return apiRequest(`/insights/${resumeId}/percentile`);
}

// ==================== Detailed ATS Insights ====================

export interface ATSSectionScore {
  score: number;
  issues: string[];
}

export interface ATSDetailedBreakdown {
  total_score: number;
  sections: {
    contact: ATSSectionScore;
    experience: ATSSectionScore;
    skills: ATSSectionScore;
    education: ATSSectionScore;
    formatting: ATSSectionScore;
  };
  issues: string[];
  quick_wins: string[];
}

export async function getATSDetailedBreakdown(resumeId: string): Promise<ATSDetailedBreakdown> {
  return apiRequest(`/insights/${resumeId}/ats-detailed`);
}

// ==================== Job-Specific ATS ====================

export interface SkillMatchEntry {
  skill: string;
  match_type: string;
  confidence: number;
}

export interface JobSpecificATS {
  job_id: string;
  job_title: string;
  ats_score: number;
  required_skills: {
    matched: SkillMatchEntry[];
    missing: SkillMatchEntry[];
    match_rate: number;
  };
  preferred_skills: {
    matched: SkillMatchEntry[];
    missing: SkillMatchEntry[];
    match_rate: number;
  };
  experience: {
    match: boolean;
    note: string;
  };
  suggestions: string[];
}

export async function getJobSpecificATS(resumeId: string, jobId: string): Promise<JobSpecificATS> {
  return apiRequest(`/insights/${resumeId}/ats-job/${jobId}`);
}

// ==================== Resume Improvements ====================

export interface ImprovementSection {
  name: string;
  score: number;
  suggestions: string[];
}

export interface QuickWin {
  section: string;
  suggestion: string;
  impact: number;
}

export interface ResumeImprovements {
  overall_score: number;
  sections: ImprovementSection[];
  quick_wins: QuickWin[];
}

export async function getResumeImprovements(resumeId: string): Promise<ResumeImprovements> {
  return apiRequest(`/insights/${resumeId}/improvements`);
}

export type AvailabilityStatusType = 'active' | 'open' | 'unavailable';
export type WorkModalityType = 'remote' | 'hybrid' | 'onsite';
export type NoticePeriodType = 'immediate' | '2weeks' | '30days' | 'exploring';

export interface CandidateProfile {
  name: string;
  email: string;
  phone?: string;
  location?: string;
  title?: string;
  bio?: string;
  website?: string;
  linkedin?: string;
  github?: string;
  experience_years?: number;
  education?: string;
  skills?: string[];
  resume_url?: string;
  availability_status?: AvailabilityStatusType;
  work_modality?: WorkModalityType;
  open_to_relocate?: boolean;
  notice_period?: NoticePeriodType;
  target_compensation?: string;
  is_public_profile?: boolean;
  public_slug?: string | null;
}

export interface PublicCandidateProfile {
  slug?: string;
  public_slug?: string;
  name: string;
  title?: string;
  bio?: string;
  location?: string;
  experience_years?: number;
  education?: string;
  skills: string[];
  website?: string;
  linkedin?: string;
  github?: string;
  availability_status?: AvailabilityStatusType;
  work_modality?: WorkModalityType;
  open_to_relocate?: boolean;
  notice_period?: NoticePeriodType;
}

function normalizeCandidateProfileResponse(u: any, fallback: Partial<CandidateProfile> = {}): CandidateProfile {
  return {
    name: u?.name ?? fallback.name ?? '',
    email: u?.email ?? fallback.email ?? '',
    phone: u?.phone ?? fallback.phone ?? '',
    location: u?.location ?? fallback.location ?? '',
    title: u?.title ?? fallback.title ?? '',
    bio: u?.bio ?? fallback.bio ?? '',
    website: u?.website ?? fallback.website ?? '',
    linkedin: u?.linkedin ?? fallback.linkedin ?? '',
    github: u?.github ?? fallback.github ?? '',
    experience_years: u?.experience_years ?? fallback.experience_years ?? 0,
    education: u?.education ?? fallback.education ?? '',
    skills: Array.isArray(u?.skills) ? u.skills : fallback.skills || [],
    resume_url: u?.resume_url ?? fallback.resume_url,
    availability_status: u?.availability_status ?? fallback.availability_status ?? 'active',
    work_modality: u?.work_modality ?? fallback.work_modality ?? 'remote',
    open_to_relocate: u?.open_to_relocate ?? fallback.open_to_relocate ?? true,
    notice_period: u?.notice_period ?? fallback.notice_period ?? '2weeks',
    target_compensation: u?.target_compensation ?? fallback.target_compensation ?? '',
    is_public_profile: Boolean(u?.is_public_profile ?? fallback.is_public_profile ?? false),
    public_slug: u?.public_slug ?? fallback.public_slug ?? null,
  };
}

export async function getCandidateProfile(): Promise<CandidateProfile> {
  const res = await apiRequest<any>('/candidate/profile');
  return normalizeCandidateProfileResponse(res?.user || res);
}

export async function updateCandidateProfile(
  data: Partial<CandidateProfile>
): Promise<CandidateProfile> {
  const res = await apiRequest<any>('/candidate/profile', {
    method: 'PUT',
    body: JSON.stringify(data),
  });
  return normalizeCandidateProfileResponse(res?.user || res, data);
}

export async function getPublicCandidateProfile(slug: string): Promise<PublicCandidateProfile> {
  return apiRequest(`/candidate/public/${encodeURIComponent(slug)}`);
}

export interface CandidateDashboardStats {
  total: number;
  pending: number;
  screening: number;
  interview: number;
  offers: number;
  hired: number;
  rejected: number;
  upcoming_interviews: Array<{
    application_id: string;
    job_id: string;
    job_title: string;
    company?: string;
    applied_at?: string;
    updated_at?: string;
  }>;
}

export async function getCandidateDashboardStats(): Promise<CandidateDashboardStats> {
  return apiRequest('/candidate/dashboard/stats');
}

// ==================== Messaging ====================

export interface ChatMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  sent_at: string;
  read_at?: string;
  created_at?: string;
  timestamp?: string;
  is_mine?: boolean;
  is_read?: boolean;
}

export interface ChatConversation {
  id: string;
  other_user?: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
  // HR view fields
  hr_user_id?: string;
  hr_user_name?: string;
  candidate_user_id?: string;
  candidate_user_name?: string;
  candidate_email?: string;
  // Common fields
  company?: string;
  job_id?: string;
  job_title?: string;
  last_message_at: string;
  last_message_preview?: string;
  last_message?: string;
  last_message_time?: string;
  updated_at?: string;
  unread_count?: number;
  unread_count_hr?: number;
  unread_count_candidate?: number;
  created_at?: string;
}

export async function getConversations(): Promise<{ conversations: ChatConversation[]; total: number }> {
  return apiRequest('/messages/conversations');
}

export async function getConversationMessages(
  conversationId: string
): Promise<{ messages: ChatMessage[]; conversation_id: string; total: number }> {
  return apiRequest(`/messages/conversations/${conversationId}`);
}

export async function sendMessage(
  receiverId: string,
  content: string,
  jobId?: string
): Promise<ChatMessage> {
  return apiRequest('/messages/send', {
    method: 'POST',
    body: JSON.stringify({
      receiver_id: receiverId,
      content,
      job_id: jobId,
    }),
  });
}

export async function markMessagesAsRead(conversationId: string): Promise<{ message: string }> {
  return apiRequest(`/messages/read/${conversationId}`, {
    method: 'POST',
  });
}

export async function sendTypingIndicator(conversationId: string, isTyping: boolean = true): Promise<{ message: string }> {
  return apiRequest(`/messages/typing/${conversationId}?is_typing=${isTyping}`, {
    method: 'POST',
  });
}

export async function deleteConversation(conversationId: string): Promise<{ message: string }> {
  return apiRequest(`/messages/conversations/${conversationId}`, {
    method: 'DELETE',
  });
}

export async function getUnreadCount(): Promise<{ unread_count: number }> {
  return apiRequest('/messages/unread');
}

// ==================== Saved / Bookmarked Jobs ====================

export async function saveJob(jobId: string): Promise<{ message: string; saved_jobs: string[] }> {
  return apiRequest(`/candidate/jobs/${jobId}/save`, { method: 'POST' });
}

export async function unsaveJob(jobId: string): Promise<{ message: string; saved_jobs: string[] }> {
  return apiRequest(`/candidate/jobs/${jobId}/save`, { method: 'DELETE' });
}

export async function getSavedJobs(): Promise<{ saved_jobs: string[] }> {
  return apiRequest('/candidate/jobs/saved');
}

// ==================== Admin ====================

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  is_active: boolean;
  account_status: string;
  rejection_reason?: string;
  created_at: string;
  last_login?: string;
}

export async function getAllUsers(
  filters?: { role?: string; account_status?: string; search?: string }
): Promise<AdminUser[]> {
  const params = new URLSearchParams();
  if (filters?.role) params.append('role', filters.role);
  if (filters?.account_status) params.append('account_status', filters.account_status);
  if (filters?.search) params.append('search', filters.search);

  const query = params.toString();
  return apiRequest(`/admin/users${query ? `?${query}` : ''}`);
}

export async function getPendingUsers(): Promise<AdminUser[]> {
  return apiRequest('/admin/users/pending');
}

export async function approveUser(userId: string): Promise<{ message: string }> {
  return apiRequest(`/admin/users/${userId}/approve`, {
    method: 'POST',
  });
}

export async function rejectUser(userId: string, reason: string): Promise<{ message: string }> {
  return apiRequest(`/admin/users/${userId}/reject`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });
}

export async function getAdminStats(): Promise<{
  total_users: number;
  pending_approval: number;
  active_users: number;
  by_role: { hr_managers: number; candidates: number; admins: number };
}> {
  return apiRequest('/admin/stats');
}

export async function toggleUserActive(userId: string): Promise<{ message: string; user: { id: string; name: string; is_active: boolean } }> {
  return apiRequest(`/admin/users/${userId}/toggle-active`, {
    method: 'POST',
  });
}

export async function deleteUser(userId: string): Promise<{ message: string }> {
  return apiRequest(`/admin/users/${userId}`, {
    method: 'DELETE',
  });
}

export async function getUserDetail(userId: string): Promise<AdminUser> {
  return apiRequest(`/admin/users/${userId}`);
}

export async function reparseResume(resumeId: string): Promise<ResumeResponse> {
  return apiRequest(`/resumes/${resumeId}/reparse`, {
    method: 'POST',
  });
}

// ==================== HR Feedback ====================

export async function sendCandidateFeedback(
  screeningId: string,
  feedback: string,
  showScore: boolean = true
): Promise<{ message: string }> {
  return apiRequest(`/reports/screening/${screeningId}/feedback`, {
    method: 'POST',
    body: JSON.stringify({ feedback, show_score: showScore }),
  });
}

// ==================== Resume Insights ====================

export async function getResumeInsights(resumeId: string): Promise<{
  match_score: number;
  keyword_coverage: number;
  formatting_health: number;
  matched_jobs?: { job_id: string; title: string; score: number }[];
}> {
  return apiRequest(`/insights/${resumeId}`);
}

// ==================== Resume Optimization ====================

export interface OptimizeChange {
  section: string;
  type: string;
  detail: string;
}

export async function optimizeResumeWithAI(
  resumeId: string,
  instructions?: string,
  targetJobId?: string
): Promise<{
  original_text: string;
  improved_text: string;
  changes: OptimizeChange[];
  summary: string;
  skills_added: string[];
  skills_total: number;
}> {
  return apiRequest(`/insights/${resumeId}/optimize`, {
    method: 'POST',
    body: JSON.stringify({
      instructions: instructions || undefined,
      target_job_id: targetJobId || undefined,
    }),
    headers: { 'Content-Type': 'application/json' },
  });
}

export async function transformBulletWithAI(
  bullet: string,
  strategy: 'metrics' | 'leadership' | 'scale' = 'metrics'
): Promise<{ transformed_bullet: string; grounded: boolean }> {
  return apiRequest('/insights/transform-bullet', {
    method: 'POST',
    body: JSON.stringify({ bullet, strategy }),
    headers: { 'Content-Type': 'application/json' },
  });
}

// ==================== ATS Compatibility ====================

export async function checkATSCompatibility(resumeId: string): Promise<{
  ats_score: number;
  issues: string[];
}> {
  return apiRequest(`/insights/${resumeId}/ats-compatibility`);
}

// ==================== Notifications ====================

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  job_id?: string;
  application_id?: string;
  candidate_id?: string;
  candidate_name?: string;
  job_title?: string;
  is_read: boolean;
  created_at: string;
}

export interface NotificationListResponse {
  notifications: NotificationItem[];
  total: number;
  unread_count: number;
}

export async function getNotifications(unreadOnly = false): Promise<NotificationListResponse> {
  const params = unreadOnly ? '?unread_only=true' : '';
  return apiRequest(`/notifications${params}`);
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  return apiRequest(`/notifications/${notificationId}/read`, { method: 'PUT' });
}

export async function markAllNotificationsRead(): Promise<void> {
  return apiRequest('/notifications/read-all', { method: 'PUT' });
}

export async function deleteNotification(notificationId: string): Promise<void> {
  return apiRequest(`/notifications/${notificationId}`, { method: 'DELETE' });
}

export async function deleteAllNotifications(): Promise<void> {
  return apiRequest('/notifications/all', { method: 'DELETE' });
}

// ==================== Candidate Job Alerts ====================

export interface JobAlertItem {
  id: string;
  candidate_id: string;
  title: string;
  keywords: string[];
  tracks: string[];
  min_match_score: number;
  is_active: boolean;
  matches_count: number;
  last_evaluated_at?: string;
  created_at: string;
  updated_at: string;
}

export interface JobAlertCreatePayload {
  title: string;
  keywords: string[];
  tracks: string[];
  min_match_score?: number;
  is_active?: boolean;
}

export interface JobAlertUpdatePayload {
  title?: string;
  keywords?: string[];
  tracks?: string[];
  min_match_score?: number;
  is_active?: boolean;
}

export interface JobAlertPreviewItem {
  id: string;
  title: string;
  company?: string;
  location?: string;
  is_india?: boolean;
  is_worldwide_remote?: boolean;
  is_freelance?: boolean;
  source_platform?: string;
  estimated_match: number;
}

export interface JobAlertTestResponse {
  total_matching_jobs: number;
  preview_jobs: JobAlertPreviewItem[];
}

export async function getJobAlerts(): Promise<JobAlertItem[]> {
  return apiRequest('/candidate/alerts');
}

export async function createJobAlert(payload: JobAlertCreatePayload): Promise<JobAlertItem> {
  return apiRequest('/candidate/alerts', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateJobAlert(alertId: string, payload: JobAlertUpdatePayload): Promise<JobAlertItem> {
  return apiRequest(`/candidate/alerts/${alertId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function deleteJobAlert(alertId: string): Promise<{ message: string }> {
  return apiRequest(`/candidate/alerts/${alertId}`, {
    method: 'DELETE',
  });
}

export async function testJobAlert(alertId: string): Promise<JobAlertTestResponse> {
  return apiRequest(`/candidate/alerts/${alertId}/test`, {
    method: 'POST',
  });
}

export async function previewJobAlert(payload: JobAlertCreatePayload): Promise<JobAlertTestResponse> {
  return apiRequest('/candidate/alerts/preview', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
