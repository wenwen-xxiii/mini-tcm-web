import type {
  BrowserType,
  Component,
  ComponentDoc,
  DashboardStats,
  GitSyncRecord,
  JiraIssue,
  PaginatedResponse,
  TestCase,
  TestCaseProposal,
  TestCaseStatus,
  TestCaseStatusFilter,
  TestEnvironment,
  TestRun,
  User,
} from "@/lib/types";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";
const API_ORIGIN = API_URL.replace(/\/api\/?$/, "");

export class ApiError extends Error {
  status: number;
  errors?: Record<string, string[]>;

  constructor(
    message: string,
    status: number,
    errors?: Record<string, string[]>
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

function getXsrfToken(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith("XSRF-TOKEN="));
  if (!match) return null;
  return decodeURIComponent(match.split("=").slice(1).join("="));
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const xsrfToken = getXsrfToken();
  const isFormData = init?.body instanceof FormData;

  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      Accept: "application/json",
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...(xsrfToken ? { "X-XSRF-TOKEN": xsrfToken } : {}),
      ...init?.headers,
    },
  });

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    let errors: Record<string, string[]> | undefined;
    try {
      const body = await response.json();
      if (body?.message) {
        message = body.message;
      }
      if (body?.errors && typeof body.errors === "object") {
        errors = body.errors;
      }
    } catch {
      // Ignore non-JSON error bodies
    }
    throw new ApiError(message, response.status, errors);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

// Auth (Sanctum SPA)

export async function fetchCsrfCookie(): Promise<void> {
  const response = await fetch(`${API_ORIGIN}/sanctum/csrf-cookie`, {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    throw new ApiError("Failed to initialize CSRF cookie.", response.status);
  }
}

export async function login(payload: {
  email: string;
  password: string;
}): Promise<User> {
  await fetchCsrfCookie();
  const json = await apiFetch<{ user: User }>("/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return json.user;
}

export async function logout(): Promise<void> {
  await apiFetch<{ message: string }>("/logout", { method: "POST" });
}

export async function getCurrentUser(): Promise<User> {
  return apiFetch<User>("/user");
}

// Stats

export async function getStats(): Promise<DashboardStats> {
  return apiFetch<DashboardStats>("/stats");
}

// Components

export async function getComponents(params?: {
  page?: number;
  search?: string;
}): Promise<PaginatedResponse<Component>> {
  const query = new URLSearchParams();
  if (params?.page && params.page > 1) {
    query.set("page", String(params.page));
  }
  if (params?.search && params.search.trim() !== "") {
    query.set("search", params.search.trim());
  }
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return apiFetch<PaginatedResponse<Component>>(`/components${suffix}`);
}

export async function getComponent(id: string | number): Promise<Component> {
  const json = await apiFetch<{ data: Component }>(`/components/${id}`);
  return json.data;
}

export interface CreateComponentPayload {
  name: string;
  route: string;
  description: string;
}

export async function createComponent(
  payload: CreateComponentPayload
): Promise<Component> {
  const json = await apiFetch<{ data: Component }>("/components", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return json.data;
}

export async function updateComponent(
  id: string | number,
  payload: Partial<CreateComponentPayload>
): Promise<Component> {
  const json = await apiFetch<{ data: Component }>(`/components/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
  return json.data;
}

export async function deleteComponent(id: string | number): Promise<void> {
  await apiFetch<void>(`/components/${id}`, { method: "DELETE" });
}

// Component Docs

export async function getComponentDocs(
  componentId: string | number
): Promise<ComponentDoc[]> {
  const json = await apiFetch<{ data: ComponentDoc[] }>(
    `/components/${componentId}/docs`
  );
  return json.data;
}

export async function saveComponentDoc(
  componentId: string | number,
  markdownContent: string
): Promise<ComponentDoc> {
  const json = await apiFetch<{ data: ComponentDoc }>(
    `/components/${componentId}/docs`,
    {
      method: "POST",
      body: JSON.stringify({ markdown_content: markdownContent }),
    }
  );
  return json.data;
}

export async function uploadComponentDoc(
  componentId: string | number,
  file: File
): Promise<ComponentDoc> {
  const formData = new FormData();
  formData.append("file", file);
  const json = await apiFetch<{ data: ComponentDoc }>(
    `/components/${componentId}/docs`,
    {
      method: "POST",
      body: formData,
    }
  );
  return json.data;
}

export async function regenerateComponentDoc(
  componentId: string | number,
  docId: number
): Promise<ComponentDoc> {
  const json = await apiFetch<{ data: ComponentDoc }>(
    `/components/${componentId}/docs/${docId}/regenerate`,
    { method: "POST" }
  );
  return json.data;
}

// Test Cases

export async function getTestCases(
  componentId: string | number,
  status: TestCaseStatusFilter = "all"
): Promise<TestCase[]> {
  const query = status !== "all" ? `?status=${encodeURIComponent(status)}` : "";
  const json = await apiFetch<{ data: TestCase[] }>(
    `/components/${componentId}/test-cases${query}`
  );
  return json.data;
}

export interface CreateTestCasePayload {
  title: string;
  steps: string[];
  expected_result: string;
  status?: TestCaseStatus;
}

export async function createTestCase(
  componentId: string | number,
  payload: CreateTestCasePayload
): Promise<TestCase> {
  const json = await apiFetch<{ data: TestCase }>(
    `/components/${componentId}/test-cases`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
  return json.data;
}

export interface UpdateTestCasePayload {
  title?: string;
  steps?: string[];
  expected_result?: string;
  status?: TestCaseStatus;
}

export async function updateTestCase(
  testCaseId: string | number,
  payload: UpdateTestCasePayload
): Promise<TestCase> {
  const json = await apiFetch<{ data: TestCase }>(`/test-cases/${testCaseId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  return json.data;
}

export async function deleteTestCase(
  testCaseId: string | number
): Promise<void> {
  await apiFetch<void>(`/test-cases/${testCaseId}`, { method: "DELETE" });
}

// AI Proposals & Review Queue

export async function getReviews(params?: {
  status?: "pending_review" | "approved" | "rejected" | "all";
  component_id?: number;
}): Promise<PaginatedResponse<TestCaseProposal>> {
  const query = new URLSearchParams();
  if (params?.status) query.set("status", params.status);
  if (params?.component_id) {
    query.set("component_id", String(params.component_id));
  }
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return apiFetch<PaginatedResponse<TestCaseProposal>>(`/reviews${suffix}`);
}

export async function approveProposal(
  proposalId: number,
  payload: {
    version: number;
    title?: string;
    steps?: string[];
    expected_result?: string;
    playwright_script?: string;
  }
): Promise<{
  proposal: TestCaseProposal;
  test_case: TestCase;
  git_sync: GitSyncRecord;
}> {
  return apiFetch(`/proposals/${proposalId}/approve`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function rejectProposal(
  proposalId: number,
  payload: { version: number; rejection_reason?: string }
): Promise<{ proposal: TestCaseProposal }> {
  return apiFetch(`/proposals/${proposalId}/reject`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function retryGitSync(syncId: number): Promise<GitSyncRecord> {
  const json = await apiFetch<{ data: GitSyncRecord }>(
    `/git-syncs/${syncId}/retry`,
    { method: "POST" }
  );
  return json.data;
}

// Test Runs & Jira

export async function getGlobalRuns(params?: {
  page?: number;
  status?: string;
}): Promise<PaginatedResponse<TestRun>> {
  const query = new URLSearchParams();
  if (params?.page && params.page > 1) query.set("page", String(params.page));
  if (params?.status && params.status !== "all") {
    query.set("status", params.status);
  }
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return apiFetch<PaginatedResponse<TestRun>>(`/runs${suffix}`);
}

export async function getComponentRuns(
  componentId: string | number
): Promise<TestRun[]> {
  const json = await apiFetch<{ data: TestRun[] }>(
    `/components/${componentId}/runs`
  );
  return json.data;
}

export async function startTestRun(
  componentId: string | number,
  options?: {
    browsers?: BrowserType[];
    test_environment_id?: number | null;
    target_url?: string;
    e2e_test_user_email?: string;
    e2e_test_user_password?: string;
  }
): Promise<TestRun> {
  const json = await apiFetch<{ data: TestRun }>(
    `/components/${componentId}/runs`,
    {
      method: "POST",
      body: JSON.stringify(options ?? { browsers: ["chromium"] }),
    }
  );
  return json.data;
}

export async function startGlobalRun(payload: {
  component_id?: number | null;
  suite_name?: string;
  browsers: BrowserType[];
  test_environment_id?: number | null;
  target_url?: string;
  e2e_test_user_email?: string;
  e2e_test_user_password?: string;
}): Promise<TestRun> {
  const json = await apiFetch<{ data: TestRun }>("/runs", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return json.data;
}

// Test Environments

export async function getEnvironments(): Promise<TestEnvironment[]> {
  const json = await apiFetch<{ data: TestEnvironment[] }>("/environments");
  return json.data;
}

export async function createEnvironment(payload: {
  name: string;
  target_url: string;
  e2e_test_user_email?: string | null;
  e2e_test_user_password?: string | null;
  is_default?: boolean;
}): Promise<TestEnvironment> {
  const json = await apiFetch<{ data: TestEnvironment }>("/environments", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return json.data;
}

export async function updateEnvironment(
  id: number,
  payload: {
    name?: string;
    target_url?: string;
    e2e_test_user_email?: string | null;
    e2e_test_user_password?: string | null;
    clear_password?: boolean;
    is_default?: boolean;
  }
): Promise<TestEnvironment> {
  const json = await apiFetch<{ data: TestEnvironment }>(`/environments/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
  return json.data;
}

export async function deleteEnvironment(id: number): Promise<void> {
  await apiFetch<void>(`/environments/${id}`, { method: "DELETE" });
}

export async function getTestRun(runId: string | number): Promise<TestRun> {
  const json = await apiFetch<{ data: TestRun }>(`/runs/${runId}`);
  return json.data;
}

export async function createJiraBug(
  runResultId: number,
  payload?: { summary?: string; description?: string }
): Promise<JiraIssue> {
  const json = await apiFetch<{ data: JiraIssue }>(
    `/run-results/${runResultId}/jira-bug`,
    {
      method: "POST",
      body: JSON.stringify(payload ?? {}),
    }
  );
  return json.data;
}
