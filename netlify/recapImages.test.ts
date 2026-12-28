import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { setEnvironmentContext } from '@netlify/blobs';
import { BlobsServer } from '@netlify/blobs/server';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { RECAP_IMAGE_PATH, RECAP_IMAGE_TTL_MS } from '../src/api/constants/recapImage';
import cleanup from './functions/cleanup-recap-images';
import handle from './functions/recap-image';
import { recapImages } from './recapImages';

const url = `https://example.org${RECAP_IMAGE_PATH}`;
const headers = {
  'User-Agent': 'Android KAKAOTALK',
  'Content-Type': 'image/png',
  Authorization: 'Bearer mock',
};
const png = Buffer.from('89504e470d0a1a0a0000000d4948445200000438000007800000000049454e44ae426082', 'hex');
const post = (overrides = {}, body = png) =>
  handle(new Request(url, { method: 'POST', headers: { ...headers, ...overrides }, body }));

describe('카카오톡 리캡 다운로드', () => {
  let server: BlobsServer;
  let directory: string;

  beforeAll(async () => {
    directory = await mkdtemp(join(tmpdir(), 'recap-test-'));
    server = new BlobsServer({ directory });
    const { port } = await server.start();
    const edgeURL = `http://localhost:${port}`;
    setEnvironmentContext({ edgeURL, uncachedEdgeURL: edgeURL, siteID: 'test', token: 'local' });
  });

  afterAll(async () => {
    await server.stop();
    await rm(directory, { recursive: true });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('카카오톡 외 브라우저, 미인증, 형식 오류, 권한 거부 시 저장하지 않는다', async () => {
    expect((await post({ 'User-Agent': 'Android Chrome' })).status).toBe(403);
    expect((await post({ 'User-Agent': 'iPhone KAKAOTALK' })).status).toBe(403);
    expect((await post({ Authorization: '' })).status).toBe(401);
    expect((await post({}, Buffer.from('bad'))).status).toBe(415);
    expect((await post({ 'Content-Length': '4000000' })).status).toBe(413);
    vi.stubEnv('VITE_API_BASE_URL', 'https://api.example.org/api');
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response(null, { status: 403 }));
    expect((await post()).status).toBe(403);
    expect((await recapImages().list()).blobs).toHaveLength(0);
  });

  it('회원 인증 후 원본을 내려주고, 만료 즉시 차단한 뒤 예약 작업으로 삭제한다', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'https://api.example.org/api/');
    const api = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(Response.json({ year: 2026 }));
    const response = await post();
    expect(api).toHaveBeenCalledWith('https://api.example.org/api/recap/2026/me',
      expect.objectContaining({ headers: { authorization: headers.Authorization } }));
    expect(response.status).toBe(201);
    const { key } = (await response.json()) as { key: string };
    const download = () => handle(new Request(`${url}/${key}`));
    await cleanup();
    const file = await download();
    expect(file.headers.get('Content-Type')).toBe('image/png');
    expect(file.headers.get('Content-Disposition')).toContain('attachment');
    expect(file.headers.get('Cache-Control')).toContain('no-store');
    expect(Buffer.from(await file.arrayBuffer())).toEqual(png);
    vi.spyOn(Date, 'now').mockReturnValue(Date.now() + RECAP_IMAGE_TTL_MS);
    expect((await download()).status).toBe(404);
    expect((await recapImages().list()).blobs).toHaveLength(1);
    await cleanup();
    expect((await recapImages().list()).blobs).toHaveLength(0);
  });
});
