import { describe, expect, it } from 'vitest';

import { storySaveMode } from './saveStory';

describe('리캡 이미지 저장 방식', () => {
  it.each([
    'Mozilla/5.0 (Linux; Android 15; SM-S921N) Chrome/131 Mobile KAKAOTALK 25.1.0',
    'Mozilla/5.0 (Linux; Android 14; Pixel 7; wv) Mobile KakaoTalk/25.1.0',
  ])('안드로이드 카카오톡에서만 서버 다운로드를 사용한다 (%s)', (userAgent) => {
    expect(storySaveMode(userAgent, false, true)).toBe('server');
    expect(storySaveMode(userAgent, true, false)).toBe('server');
  });

  it.each([
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148 KakaoTalk/25.1.0',
    'Mozilla/5.0 (Linux; Android 14; Pixel 7; wv) Version/4.0 Chrome/131 Mobile',
  ])('download 속성이 있는 인앱에서도 원본을 표시한다 (%s)', (userAgent) => {
    expect(storySaveMode(userAgent, false, true)).toBe('preview');
  });

  it('앱 웹뷰와 다운로드 미지원 브라우저에서도 원본을 표시한다', () => {
    expect(storySaveMode('', true, true)).toBe('preview');
    expect(storySaveMode('', false, false)).toBe('preview');
  });

  it.each([
    'Mozilla/5.0 (Linux; Android 14; Pixel 7) Chrome/131 Mobile Safari/537.36',
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Version/18.0 Mobile Safari/604.1',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/131 Safari/537.36',
  ])('일반 브라우저에서는 직접 다운로드한다 (%s)', (userAgent) => {
    expect(storySaveMode(userAgent, false, true)).toBe('local');
  });
});
