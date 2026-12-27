import { css } from '@emotion/react';

import headingMedium from '../assets/Paperlogy-5Medium.woff2';
import mainBold from '../assets/Paperlogy-7Bold.woff2';
import introTitle from '../assets/Paperlogy-8ExtraBold.woff2';
import mainNumber from '../assets/Galmuri11.woff2';
import heading from '../assets/Mona12TextKR.woff2';

export const recapFontFaces = css`
  /* 제목·큰 글자·숫자: Mona12 한글판(Regular). 굵기를 가짜로 덧칠하지 않도록 전 구간에 지정한다. */
  @font-face {
    font-family: 'Mona12';
    src: url(${heading}) format('woff2');
    font-weight: 100 900;
    font-display: swap;
  }
  /* 가장 큰 메인 숫자만 Galmuri11(SIL OFL 1.1). 단위 글자는 다음 글꼴인 Mona 로 넘어간다. */
  @font-face {
    font-family: 'GalmuriMain';
    src: url(${mainNumber}) format('woff2');
    font-weight: 100 900;
    font-display: swap;
    unicode-range: U+0030-0039, U+002C;
  }
  /* 데이터 화면 제목에 쓰는 페이퍼로지 미디엄 */
  @font-face {
    font-family: 'PaperlogyHeading';
    src: url(${headingMedium}) format('woff2');
    font-weight: 500;
    font-display: swap;
  }
  /* 데이터 화면의 큰 숫자 */
  @font-face {
    font-family: 'PaperlogyNumber';
    src: url(${mainBold}) format('woff2');
    font-weight: 700;
    font-display: swap;
  }
  /* 첫 화면의 큰 제목에만 쓰는 페이퍼로지 */
  @font-face {
    font-family: 'PaperlogyIntro';
    src: url(${introTitle}) format('woff2');
    font-weight: 100 900;
    font-display: swap;
  }
`;
