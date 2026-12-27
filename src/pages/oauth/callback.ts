import { matchRoutes } from 'react-router-dom';

import { APP_PATH } from '@/router/path';

type OAuthCallback =
  | { provider: 'apple'; ticket: string | null; error: string | null }
  | { provider: 'kakao'; code: string | null; state: string | null; error: string | null };

let pendingCallback: OAuthCallback | null = null;

export const captureInitialOAuthCallback = () => {
  const url = new URL(window.location.href);

  if (!matchRoutes([{ path: APP_PATH.OAUTH }], url.pathname)) return;

  const isApple = url.searchParams.get('provider') === 'apple';
  const error = url.searchParams.get('error');

  pendingCallback = isApple
    ? { provider: 'apple', ticket: new URLSearchParams(url.hash.slice(1)).get('ticket'), error }
    : { provider: 'kakao', code: url.searchParams.get('code'), state: url.searchParams.get('state'), error };

  // Strip callback credentials before the router and analytics read the URL.
  const cleanPath = isApple ? `${APP_PATH.OAUTH}?provider=apple` : APP_PATH.OAUTH;
  window.history.replaceState(window.history.state, '', cleanPath);
};

export const consumeInitialOAuthCallback = () => {
  const callback = pendingCallback;
  pendingCallback = null;

  return callback;
};
