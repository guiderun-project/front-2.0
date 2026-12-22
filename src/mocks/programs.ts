import type {
  EventPermissions,
  PendingProgramPolicies,
  PendingProgramPolicy,
  ProgramPolicySubmission,
} from '@/api/types';
import type { MockEvent, MockUser } from '@/mocks/fixtures';

const winterPolicies: PendingProgramPolicy[] = ['A', 'B'].map((sponsor, index) => ({
  policyId: 31 + index,
  policyVersionId: 101 + index,
  version: 1,
  type: 'OPTIONAL_CONSENT',
  title: `후원사 ${sponsor} 사진 제공`,
  summary: `동계 훈련 사진을 후원사 ${sponsor}에 제공하는 선택 항목이에요.`,
  content: [
    `제공받는 곳 — 예시 후원사 ${sponsor}`,
    '제공 목적 — 프로그램 활동 소개',
    '제공 항목 — 해당 프로그램에서 촬영된 사진',
    '보유 및 이용 기간 — 훈련 종료 후 3개월',
    '거절해도 훈련에 참여할 수 있어요. 철회를 원하면 운영 문의 창구를 이용해주세요.',
  ].join('\n\n'),
  displayOrder: index + 1,
}));

const programs = [
  {
    id: 7,
    name: '2027 동계 훈련',
    status: 'ACTIVE',
    managerIds: ['user-vi-1'],
    imageUrl: new URL('/og-image.jpg', import.meta.url).href,
    policies: winterPolicies,
  },
  {
    id: 8,
    name: '마라톤 준비반',
    status: 'ACTIVE',
    managerIds: ['user-vi-1'],
    imageUrl: null,
    policies: [],
  },
  {
    id: 9,
    name: '종료된 훈련',
    status: 'ARCHIVED',
    managerIds: ['user-vi-1'],
    imageUrl: null,
    policies: [],
  },
] as const;

const responsesByUser = new Map<string, Map<number, ProgramPolicySubmission['response']>>();

export const findMockProgram = (programId?: number | null) =>
  programs.find((program) => program.id === programId);

export const getMockManageablePrograms = (user: MockUser) =>
  programs.filter((program) =>
    program.status === 'ACTIVE' &&
    (user.role === 'ADMIN' || (
      (user.role === 'USER' || user.role === 'COACH') &&
      program.managerIds.some((id) => id === user.userId)
    )),
  );

export const getMockPendingPolicies = (
  userId: string,
  programId?: number | null,
): PendingProgramPolicies => {
  const program = findMockProgram(programId);
  const answers = responsesByUser.get(userId);

  return {
    programId: program?.id ?? null,
    programName: program?.name ?? null,
    items: program?.policies.filter((item) => !answers?.has(item.policyVersionId)) ?? [],
  };
};

export const validateMockProgramResponses = (
  userId: string,
  programId?: number | null,
  responses: ProgramPolicySubmission[] = [],
) => {
  const program = findMockProgram(programId);
  const submitted = new Map(responses.map(({ policyVersionId, response }) => [policyVersionId, response]));

  if (submitted.size !== responses.length || responses.some(({ policyVersionId, response }) => {
    const item = program?.policies.find((policy) => policy.policyVersionId === policyVersionId);
    return !item || (item.type === 'NOTICE'
      ? response !== 'ACKNOWLEDGED'
      : response !== 'AGREED' && response !== 'DECLINED');
  })) return 'invalid';

  const pending = getMockPendingPolicies(userId, programId).items;
  if (pending.length !== responses.length || pending.some(({ policyVersionId }) => !submitted.has(policyVersionId))) {
    return 'conflict';
  }

  return null;
};

export const saveMockProgramResponses = (userId: string, responses: ProgramPolicySubmission[] = []) => {
  if (!responses.length) return;

  const current = responsesByUser.get(userId) ?? new Map();
  for (const { policyVersionId, response } of responses) current.set(policyVersionId, response);
  responsesByUser.set(userId, current);
};

export const getMockEventPermissions = (
  event: MockEvent,
  user: MockUser,
  hasOtherApplicants: boolean,
): EventPermissions => {
  const isOrganizer = event.organizerId === user.userId;
  const isAdmin = user.role === 'ADMIN';
  const managesProgram = getMockManageablePrograms(user).some((item) => item.id === event.programId);
  const canEdit = isOrganizer || isAdmin || managesProgram;
  const canOperate = canEdit || user.role === 'COACH';

  return {
    canEdit,
    canViewApplicantForm: canEdit,
    canDelete: isOrganizer || isAdmin,
    canCloseRecruitment: canEdit,
    canManageMatching: canOperate,
    canManageAttendance: canOperate,
    canChangeProgram: isOrganizer && !hasOtherApplicants &&
      (event.programId == null || managesProgram),
  };
};
