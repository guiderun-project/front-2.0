import { getStore } from '@netlify/blobs';

// 업로드 직후 기기 다운로드 관리자가 같은 파일을 조회한다.
export const recapImages = () => getStore({ name: 'recap-images-2026', consistency: 'strong' });
