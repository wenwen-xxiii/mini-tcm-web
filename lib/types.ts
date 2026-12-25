export type TestCaseStatus = "draft" | "approved" | "rejected";
export type TestCaseStatusFilter = "all" | TestCaseStatus;
export type TestRunStatus = "queued" | "running" | "passed" | "failed";

export interface User {
  id: number;
  name: string;
  email: string;
}

export interface TestCase {
  id: number;
  component_id: number;
  title: string;
  steps: string[];
  expected_result: string;
  status: TestCaseStatus;
  created_at: string;
  updated_at: string;
}

export interface TestRunCaseResult {
  test_case_id: number;
  title: string;
  status: "passed" | "failed";
}

export interface TestRun {
  id: number;
  component_id: number;
  status: TestRunStatus;
  passed_count: number;
  failed_count: number;
  results?: TestRunCaseResult[];
  started_at: string | null;
  finished_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Component {
  id: number;
  name: string;
  route: string;
  description: string;
  test_cases_count?: number;
  test_runs_count?: number;
  test_cases?: TestCase[];
  test_runs?: TestRun[];
  created_at: string;
  updated_at: string;
}

export interface PaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface DashboardStats {
  components_count: number;
  test_cases_count: number;
  test_cases_by_status: {
    draft: number;
    approved: number;
    rejected: number;
  };
  test_runs_count: number;
  test_runs_by_status: {
    queued: number;
    running: number;
    passed: number;
    failed: number;
  };
  total_passed: number;
  total_failed: number;
}
