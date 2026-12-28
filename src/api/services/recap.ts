import { RECAP_IMAGE_PATH, isRecapImageKey } from '@/api/constants/recapImage';
import { privateApi, publicApi } from '@/api/core/client';
import { handleApiRequest } from '@/api/core/request';
import type {
  RecapImageResponse,
  RecapMemberResponse,
  RecapPath,
  RecapSummaryResponse,
} from '@/api/types/recap';

class RecapApi {
  imagePost = (png: Blob) =>
    handleApiRequest(async () => {
      // 카드 이미지는 프론트와 같은 도메인의 Netlify Function에서만 처리한다.
      const { data } = await privateApi.post<RecapImageResponse>(RECAP_IMAGE_PATH, png, {
        baseURL: window.location.origin,
        headers: { 'Content-Type': 'image/png' },
        timeout: 12_000,
      });
      if (!data?.key || !isRecapImageKey(data.key)) throw new Error('INVALID_RECAP_IMAGE_KEY');
      const path = `${RECAP_IMAGE_PATH}/${data.key}`;
      // 브라우저의 다운로드 요청은 MSW를 거치지 않아 개발 환경에서만 직접 읽는다.
      if (import.meta.env.DEV && import.meta.env.VITE_ENABLE_MSW === 'true') {
        const response = await publicApi.get<Blob>(path, { baseURL: window.location.origin, responseType: 'blob' });
        return response.data;
      }
      return path;
    });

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
