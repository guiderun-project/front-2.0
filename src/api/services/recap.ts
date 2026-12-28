import { privateApi, publicApi } from '@/api/core/client';
import { handleApiRequest } from '@/api/core/request';
import type {
  RecapMemberResponse,
  RecapPath,
  RecapSummaryResponse,
} from '@/api/types/recap';

class RecapApi {
  summaryGet = async ({ year }: RecapPath) => {
    return handleApiRequest(async () => {
      const response = await publicApi.get<RecapSummaryResponse>(
        `/recap/${year}`,
      );

      return response.data;
    });
  };

  myRecordGet = async ({ year }: RecapPath) => {
    return handleApiRequest(async () => {
      const response = await privateApi.get<RecapMemberResponse>(
        `/recap/${year}/me`,
      );

      return response.data;
    });
  };
}

const recapApi = new RecapApi();

export default recapApi;
