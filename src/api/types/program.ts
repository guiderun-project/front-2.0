export type SelectableProgram = {
  programId: number;
  name: string;
};

export type EventProgramSummary = {
  id: number;
  name: string;
  status: 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
};

export type EventPermissions = {
  canEdit: boolean;
  canDelete: boolean;
  canCloseRecruitment: boolean;
  canManageMatching: boolean;
  canManageAttendance: boolean;
  canChangeProgram: boolean;
  canViewApplicantForm?: boolean;
};

export type ProgramPolicyAnswer = 'AGREED' | 'DECLINED' | 'ACKNOWLEDGED';

export type ProgramPolicySubmission = {
  policyVersionId: number;
  response: ProgramPolicyAnswer;
};

export type PendingProgramPolicy = {
  policyId: number;
  policyVersionId: number;
  version: number;
  type: 'OPTIONAL_CONSENT' | 'NOTICE';
  title: string;
  summary: string;
  content: string;
  displayOrder: number;
};

export type PendingProgramPolicies = {
  programId: number | null;
  programName: string | null;
  items: PendingProgramPolicy[];
};

export type EventProgramChange = {
  expectedProgramId: number | null;
  targetProgramId: number | null;
  programPolicyResponses?: ProgramPolicySubmission[];
};
