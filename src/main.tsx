import { StrictMode, type ReactNode } from 'react';

import { Global, ThemeProvider } from '@emotion/react';
import { PostHogProvider } from '@posthog/react';
import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';

import {
  POSTHOG_PROJECT_TOKEN,
  captureApiError,
  filterOAuthReplayRequest,
  registerSessionProperties,
} from '@/api/core';
import { baseURL } from '@/api/core/client';
import { LoaderScreen } from '@/components/Loader';
import {
  PageLayout,
  type PageLayoutBackground,
  type PageLayoutGradientBackground,
} from '@/components/PageLayout';
import { ToastProvider } from '@/components/Toast';
import { AuthProvider } from '@/contexts';
import { APP_PATH } from '@/router/path';
import { router } from '@/router/router';
import { ColorModeProvider } from '@/styles/colorMode';
import { ContrastModeProvider } from '@/styles/contrastMode';
import { globalStyles } from '@/styles/globalStyles';
import { theme } from '@/styles/theme';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Failed to find the root element');
}

void baseURL;

const root = createRoot(rootElement);
const EVENT_DETAIL_PATH_PREFIX = `${APP_PATH.EVENTS}/`;
const EVENT_DETAIL_RESERVED_PATHS = [
  APP_PATH.EVENT_NEW,
  APP_PATH.EVENT_SEARCH,
  APP_PATH.EVENT_SUPPORT,
] as const;
const STALE_CHUNK_RELOAD_STORAGE_KEY = 'guiderun-stale-chunk-reload-at';
const STALE_CHUNK_RELOAD_COOLDOWN_MS = 60_000;
const postHogOptions = {
  api_host: import.meta.env.VITE_POSTHOG_HOST,
  defaults: '2026-05-30',
  capture_exceptions: {
    capture_unhandled_errors: true,
    capture_unhandled_rejections: true,
    capture_console_errors: false,
  },
  session_recording: {
    // A custom replay filter replaces the SDK's default body scrubber.
    recordBody: false,
    maskCapturedNetworkRequestFn: filterOAuthReplayRequest,
  },
  loaded: registerSessionProperties,
} as const;

type BootstrapLoaderState = {
  background: PageLayoutBackground;
  gradient?: PageLayoutGradientBackground;
  showLoader: boolean;
};

const queryClient = new QueryClient({
  mutationCache: new MutationCache({
    onError: (error) => {
      captureApiError(error);
    },
  }),
  queryCache: new QueryCache({
    onError: (error) => {
      captureApiError(error);
    },
  }),
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

const enableMocking = async () => {
  if (!import.meta.env.DEV || import.meta.env.VITE_ENABLE_MSW !== 'true') {
    return;
  }

  const { worker } = await import('@/mocks/browser');

  await worker.start({
    onUnhandledRequest: 'bypass',
  });
};

const isEventDetailPath = (pathname: string) => {
  if (!pathname.startsWith(EVENT_DETAIL_PATH_PREFIX)) {
    return false;
  }

  return EVENT_DETAIL_RESERVED_PATHS.every(
    (path) => pathname !== path && !pathname.startsWith(`${path}/`),
  );
};

const getBootstrapLoaderState = (): BootstrapLoaderState => {
  const { pathname } = window.location;

  if (pathname === APP_PATH.HOME) {
    return {
      background: 'bg.subtle',
      gradient: 'gradient.bg.brand-main',
      showLoader: true,
    };
  }

  if (pathname === APP_PATH.INTRO) {
    return {
      background: 'bg.subtle',
      gradient: 'gradient.bg.brand-main',
      showLoader: false,
    };
  }

  if (isEventDetailPath(pathname)) {
    return {
      background: 'bg.brand-event',
      gradient: 'gradient.bg.brand-event',
      showLoader: true,
    };
  }

  return {
    background: 'bg.default',
    showLoader: false,
  };
};

const renderBootstrapLoader = () => {
  const { background, gradient, showLoader } = getBootstrapLoaderState();

  root.render(
    <StrictMode>
      <ThemeProvider theme={theme}>
        <Global styles={globalStyles} />
        <ColorModeProvider>
          <ContrastModeProvider>
            <PageLayout background={background} gradient={gradient}>
              {showLoader ? <LoaderScreen /> : null}
            </PageLayout>
          </ContrastModeProvider>
        </ColorModeProvider>
      </ThemeProvider>
    </StrictMode>,
  );
};

const renderWithPostHogProvider = (children: ReactNode) => {
  if (!POSTHOG_PROJECT_TOKEN) {
    return children;
  }

  return (
    <PostHogProvider apiKey={POSTHOG_PROJECT_TOKEN} options={postHogOptions}>
      {children}
    </PostHogProvider>
  );
};

const reloadOnStaleChunk = () => {
  if (!navigator.onLine) {
    return;
  }

  try {
    const lastReloadAt = Number(
      window.sessionStorage.getItem(STALE_CHUNK_RELOAD_STORAGE_KEY),
    );

    if (Date.now() - lastReloadAt < STALE_CHUNK_RELOAD_COOLDOWN_MS) {
      return;
    }

    window.sessionStorage.setItem(
      STALE_CHUNK_RELOAD_STORAGE_KEY,
      String(Date.now()),
    );
  } catch {
    return;
  }

  window.location.reload();
};

const bootstrap = async () => {
  renderBootstrapLoader();

  await enableMocking();

  root.render(
    <StrictMode>
      {renderWithPostHogProvider(
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <ThemeProvider theme={theme}>
              <Global styles={globalStyles} />
              <ColorModeProvider>
                <ContrastModeProvider>
                  <ToastProvider>
                    <RouterProvider router={router} />
                  </ToastProvider>
                </ContrastModeProvider>
              </ColorModeProvider>
            </ThemeProvider>
          </AuthProvider>
        </QueryClientProvider>,
      )}
    </StrictMode>,
  );
};

window.addEventListener('vite:preloadError', reloadOnStaleChunk);

void bootstrap();
