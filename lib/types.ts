export type UserRole = "admin" | "member" | "viewer";

export type TestCaseStatus =
  | "draft"
  | "pending_review"
  | "approved"
  | "rejected"
  | "outdated";

export type TestCaseStatusFilter = "all" | TestCaseStatus;

export type TestRunStatus =
  | "queued"
  | "running"
  | "passed"
  | "failed"
  | "errored";

export type BrowserType = "chromium" | "firefox" | "webkit";

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

export interface ComponentDoc {
  id: number;
  component_id: number;
  version: number;
  markdown_content: string;
  frontmatter: {
    component?: string;
    route?: string;
    test_ids?: string[];
    [key: string]: unknown;
  };
  content_hash: string;
  generation_status: "pending" | "processing" | "completed" | "failed";
  generation_error: string | null;
  created_by: number | null;
  created_at: string;
  updated_at: string;
}

export interface TestCase {
  id: number;
  component_id: number;
  title: string;
  steps: string[];
  expected_result: string;
  playwright_script?: string | null;
  spec_file_path?: string | null;
  source_doc_id?: number | null;
  status: TestCaseStatus;
  approved_by?: number | null;
  approved_at?: string | null;
  rejection_reason?: string | null;
  version?: number;
  created_at: string;
  updated_at: string;
}

export interface GitSyncRecord {
  id: number;
  component_id: number;
  test_case_id: number | null;
  proposal_id: number | null;
  approved_by: number;
  repo_name: string;
  branch_name: string;
  commit_sha: string | null;
  pr_number: number | null;
  pr_url: string | null;
  status: "queued" | "pushed" | "pr_opened" | "merged" | "failed";
  error_message: string | null;
  created_at: string;
  updated_at: string;
}

export interface TestCaseProposal {
  id: number;
  component_id: number;
  component_name?: string;
  component_route?: string;
  component_doc_id: number;
  target_test_case_id: number | null;
  target_test_case?: TestCase | null;
  ai_provider: string;
  ai_model: string;
  proposed_title: string;
  proposed_steps: string[];
  proposed_expected_result: string;
  proposed_script: string;
  status: "pending_review" | "approved" | "rejected";
  reviewed_by: number | null;
  reviewed_at: string | null;
  rejection_reason: string | null;
  version: number;
  git_sync_records?: GitSyncRecord[];
  created_at: string;
  updated_at: string;
}

export interface TestArtifact {
  id: number;
  test_run_id: number;
  test_run_result_id: number | null;
  type: "screenshot" | "video" | "trace" | "html_report";
  storage_disk: string;
  storage_key: string;
  mime_type: string;
  size_bytes: number | null;
  signed_url: string;
  created_at: string;
}

export interface JiraIssue {
  id: number;
  test_run_result_id: number;
  test_case_id: number | null;
  jira_key: string;
  jira_url: string;
  summary: string;
  filing_mode: "manual" | "auto";
  created_by: number | null;
  created_at: string;
}

export interface TestRunResult {
  id: number;
  test_run_id?: number;
  test_case_id: number | null;
  browser?: BrowserType;
  title: string;
  status: "passed" | "failed" | "flaky" | "skipped";
  duration_ms?: number | null;
  failed_step?: string | null;
  error_message?: string | null;
  error_stack?: string | null;
  retry_count?: number;
  artifacts?: TestArtifact[];
  jira_issues?: JiraIssue[];
  created_at?: string;
}

export type TestRunCaseResult = TestRunResult;

export interface TestEnvironment {
  id: number;
  name: string;
  target_url: string;
  e2e_test_user_email: string | null;
  has_password: boolean;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface TestRun {
  id: number;
  component_id: number | null;
  component_name?: string | null;
  suite_name?: string | null;
  browsers?: BrowserType[];
  trigger_source?: "manual" | "ci_deploy" | "nightly";
  target_url?: string | null;
  triggered_by?: number | null;
  status: TestRunStatus;
  passed_count: number;
  failed_count: number;
  flaky_count?: number;
  error_summary?: string | null;
  results?: TestRunResult[];
  artifacts?: TestArtifact[];
  started_at: string | null;
  finished_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Component {
  id: number;
  name: string;
  slug?: string;
  route: string;
  description: string;
  auto_file_jira?: boolean;
  current_doc_id?: number | null;
  current_doc?: ComponentDoc | null;
  has_doc?: boolean;
  is_outdated?: boolean;
  test_cases_count?: number;
  approved_test_cases_count?: number | null;
  pending_proposals_count?: number;
  test_runs_count?: number;
  last_run_status?: TestRunStatus | null;
  docs?: ComponentDoc[];
  test_cases?: TestCase[];
  proposals?: TestCaseProposal[];
  git_sync_records?: GitSyncRecord[];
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
  pending_reviews_count: number;
  test_cases_by_status: {
    draft: number;
    pending_review?: number;
    approved: number;
    rejected: number;
    outdated?: number;
  };
  test_runs_count: number;
  test_runs_by_status: {
    queued: number;
    running: number;
    passed: number;
    failed: number;
    errored?: number;
  };
  total_passed: number;
  total_failed: number;
  total_flaky?: number;
  pass_rate_trend: Array<{
    date: string;
    passed: number;
    failed: number;
    pass_rate: number;
  }>;
  failures_by_component: Array<{
    component_id: number;
    name: string;
    route: string;
    failed_count: number;
  }>;
  flaky_tests: Array<{
    test_case_id: number;
    title: string;
    runs_count: number;
    failed_count: number;
    flaky_count: number;
  }>;
  missing_or_outdated_components: Array<{
    component_id: number;
    name: string;
    route: string;
    reason: "missing_doc" | "missing_tests" | "outdated_tests";
  }>;
}
