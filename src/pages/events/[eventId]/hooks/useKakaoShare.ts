import { useCallback, useEffect } from 'react';

const KAKAO_DEFAULT_SHARE_IMAGE_URL =
  'https://d6wueuvlxdntp.cloudfront.net/Logo.png';

export const useKakaoShare = () => {
  useEffect(() => {
    const kakao = window.Kakao;
    const key = import.meta.env.VITE_KAKAO_JAVASCRIPT_KEY;

    if (kakao && key && !kakao.isInitialized()) {
      kakao.init(key);
    }
  }, []);

  const shareLink = useCallback(
    (title: string, organizer: string, programImageUrl?: string | null) => {
      const kakao = window.Kakao;

      if (!kakao?.isInitialized()) {
        window.alert('카카오톡 공유를 준비하지 못했어요.');
        return;
      }

      const baseUrl = new URL(window.location.pathname, window.location.origin);
      const statusUrl = new URL(baseUrl);
      statusUrl.searchParams.set('section', 'applicants');
      const eventLink = { mobileWebUrl: baseUrl.href, webUrl: baseUrl.href };

      try {
        kakao.Share.sendDefault({
          objectType: 'feed',
          content: {
            title,
            description: `${organizer}님이 만든 이벤트에 참여해보세요!`,
            imageUrl: programImageUrl || KAKAO_DEFAULT_SHARE_IMAGE_URL,
            link: eventLink,
          },
          buttons: [
            { title: '이벤트 상세', link: eventLink },
            {
              title: '신청 현황',
              link: { mobileWebUrl: statusUrl.href, webUrl: statusUrl.href },
            },
          ],
        });
      } catch {
        window.alert('카카오톡 공유를 준비하지 못했어요.');
      }
    },
    [],
  );

  return { shareLink };
};
