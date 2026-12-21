const KAKAO_LOGIN_STATE_KEY = 'guiderun.kakaoLoginState';
const KAKAO_LOGIN_STATE_TTL_MS = 15 * 60_000;

export const createKakaoLoginState = () => {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const state = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  const expiresAt = Date.now() + KAKAO_LOGIN_STATE_TTL_MS;

  sessionStorage.setItem(KAKAO_LOGIN_STATE_KEY, `${state}:${expiresAt}`);

  return state;
};

export const consumeKakaoLoginState = (returnedState: string | null) => {
  try {
    const pendingState = sessionStorage.getItem(KAKAO_LOGIN_STATE_KEY);
    sessionStorage.removeItem(KAKAO_LOGIN_STATE_KEY);

    if (!returnedState || !pendingState) return false;

    const [state, expiresAt] = pendingState.split(':');

    return returnedState === state && Date.now() < Number(expiresAt);
  } catch {
    return false;
  }
};
