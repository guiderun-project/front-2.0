import type {
  EventDetailResponse,
  EventPermissions,
  RecruitStatus,
  UserInfoGetResponse,
} from '@/api/types';
import { USER_ROLES } from '@/constants/roles';

type EventDetailPermissionParams = {
  event: EventDetailResponse;
  user: UserInfoGetResponse | null;
};

const ORGANIZER_GROUP_CHANGEABLE_RECRUIT_STATUSES: ReadonlySet<RecruitStatus> =
  new Set(['RECRUIT_UPCOMING', 'RECRUIT_OPEN']);

export const isEventOrganizer = (event: EventDetailResponse): boolean =>
  event.viewer?.isOrganizer === true;

export const canChangeOrganizerGroup = (event: EventDetailResponse): boolean =>
  isEventOrganizer(event) &&
  event.viewer?.isApplied === true &&
  ORGANIZER_GROUP_CHANGEABLE_RECRUIT_STATUSES.has(event.recruitStatus);

const isOrganizerOrAdmin = ({ event, user }: EventDetailPermissionParams) =>
  user !== null && (isEventOrganizer(event) || user.role === USER_ROLES.ADMIN);

export const canViewEventApplicantForm = (params: EventDetailPermissionParams) =>
  params.user !== null &&
  (params.event.viewer?.permissions?.canViewApplicantForm ?? isOrganizerOrAdmin(params));

export const getEventPermissions = ({
  event,
  user,
}: EventDetailPermissionParams): EventPermissions => {
  if (user && event.viewer?.permissions) return event.viewer.permissions;

  // 권한 필드가 아직 없는 API 응답은 기존 역할 규칙으로 처리한다.
  const canManagePost = isOrganizerOrAdmin({ event, user });
  const canManageOperations = canManagePost || user?.role === USER_ROLES.COACH;

  return {
    canEdit: canManagePost,
    canDelete: canManagePost,
    canCloseRecruitment: canManagePost,
    canManageMatching: canManageOperations,
    canManageAttendance: canManageOperations,
    canChangeProgram: false,
    canViewApplicantForm: canManagePost,
  };
};
