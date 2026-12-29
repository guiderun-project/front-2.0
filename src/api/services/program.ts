import { privateApi } from '@/api/core/client';
import { handleApiRequest } from '@/api/core/request';
import type { PendingProgramPolicies, SelectableProgram } from '@/api/types/program';

const programApi = {
  manageableGet: () =>
    handleApiRequest(async () => {
      const { data } = await privateApi.get<{ items: SelectableProgram[] }>(
        '/programs/manageable',
      );
      return data;
    }),

  pendingGet: (programId: number) =>
    handleApiRequest(async () => {
      const { data } = await privateApi.get<PendingProgramPolicies>(
        `/programs/${programId}/policies/pending`,
      );
      return data;
    }),

  eventPendingGet: (eventId: number) =>
    handleApiRequest(async () => {
      const { data } = await privateApi.get<PendingProgramPolicies>(
        `/event/${eventId}/program-policies/pending`,
      );
      return data;
    }),
};

export default programApi;
