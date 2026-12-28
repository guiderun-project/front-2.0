import { Buffer } from 'node:buffer';
import { randomUUID } from 'node:crypto';

import {
  RECAP_IMAGE_MAX_BYTES,
  RECAP_IMAGE_PATH,
  RECAP_IMAGE_TTL_MS,
  isAndroidKakao,
  isExpiredImage,
  isRecapImageKey,
  recapImageHeaders,
} from '../../src/api/constants/recapImage';
import { recapImages } from '../recapImages';

export const config = {
  path: ['/recap-images/2026', '/recap-images/2026/:key'],
  rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};

const failure = (status: number) => new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });

// PNG 시그니처, IHDR, 1080×1920 크기와 마지막 IEND를 검사한다.
const header = Buffer.from('89504e470d0a1a0a0000000d494844520000043800000780', 'hex');
const end = Buffer.from('0000000049454e44ae426082', 'hex');

const upload = async (request: Request) => {
  if (!isAndroidKakao(request.headers.get('user-agent') ?? '')) return failure(403);
  const authorization = request.headers.get('authorization');
  if (!authorization?.startsWith('Bearer ')) return failure(401);
  if (request.headers.get('content-type') !== 'image/png') return failure(415);
  if (Number(request.headers.get('content-length')) > RECAP_IMAGE_MAX_BYTES) return failure(413);

  const data = await request.arrayBuffer();
  if (data.byteLength > RECAP_IMAGE_MAX_BYTES) return failure(413);
  const png = Buffer.from(data);
  if (!png.subarray(0, header.length).equals(header) || !png.subarray(-end.length).equals(end)) {
    return failure(415);
  }

  // 기존 회원 전용 API로 접근 권한만 확인한다. 쿠키와 이미지는 백엔드로 보내지 않고 응답 본문은 버린다.
  const base = process.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, '');
  if (!base?.startsWith('https://')) return failure(503);
  const access = await fetch(`${base}/recap/2026/me`, {
    headers: { authorization },
    redirect: 'error',
    signal: AbortSignal.timeout(5000),
  });
  await access.body?.cancel();
  if (access.status === 401 || access.status === 403) return failure(access.status);
  if (!access.ok || !access.headers.get('content-type')?.includes('application/json')) return failure(502);

  const key = `${Date.now() + RECAP_IMAGE_TTL_MS}-${randomUUID().replaceAll('-', '')}.png`;
  await recapImages().set(key, data);
  return Response.json({ key }, { status: 201, headers: { 'Cache-Control': 'no-store' } });
};

export default async (request: Request) => {
  const { pathname } = new URL(request.url);
  if (request.method === 'POST' && pathname === RECAP_IMAGE_PATH) return upload(request);
  if (request.method !== 'GET' && request.method !== 'HEAD') return failure(405);

  // 기기 다운로드 관리자는 웹뷰의 인증 헤더와 UA를 유지하지 않을 수 있다.
  // 임시 주소로만 읽고 HEAD 확인, 재시도에 대비해 만료 전까지 유지한다.
  const key = pathname.slice(RECAP_IMAGE_PATH.length + 1);
  if (!isRecapImageKey(key) || isExpiredImage(key)) return failure(404);
  const data = await recapImages().get(key, { type: 'arrayBuffer' });
  if (!data) return failure(404);
  return new Response(request.method === 'HEAD' ? null : data, { headers: recapImageHeaders(data.byteLength) });
};
