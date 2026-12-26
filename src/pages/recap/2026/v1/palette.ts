import { color, effect } from '@/styles/tokens';

import type { Season } from './types';

/**
 * Recap 색상. 서비스 본 화면(홈·로그인)과 같은 semantic 토큰을 CSS 변수로 참조하므로
 * 라이트/다크/고대비 모드가 앱 설정을 그대로 따른다.
 * (이전 팔레트와 키 이름을 맞춰 두었다: navy = 페이지 글자, ink = 카드 위 글자)
 */
export const RECAP_COLOR = {
  /** 페이지 위 주 글자 */
  navy: color.text.primary,
  /** 카드: 배경이 비치는 서리 낀 면. 테두리(line)와 함께 쓴다. */
  white: color.bg['light-soft'],
  /** 뒤가 비치면 안 되는 면(개발자 패널) */
  solid: color.bg.default,
  background: color.bg.subtle,
  /** 보조 글자 */
  muted: color.text.secondary,
  /** 개발자 패널의 한 단계 다른 면 */
  lightBlue: color.bg.surface,
  line: color.border.default,
  /** 주 버튼 면: 앱 Button(primary)과 같은 조합 */
  primary: color.bg['brand-primary'],
  /** 강조 글자 */
  accent: color.text.brand,
  skyBlue: color.bg['brand-soft2'],
  cyan: color.bg['brand-primary'],
  danger: color.text.danger,
  /** 카드 위 글자 */
  ink: color.text.primary,
  inkMuted: color.text.secondary,
  /** 주 버튼 위 글자 */
  onPrimary: color.text.inverse,
  /** 큰 숫자용 브랜드 글자색 (홈의 200KM과 동일) */
  brandText: color.text.brand,
} as const;

export const RECAP_GLOW = effect['card-shadow'];

/** 제목·큰 값·숫자용 픽셀 글꼴(Mona12). 픽셀이 뭉개지지 않게 자간은 0 */
export const RECAP_POINT_FONT = "'Mona12', sans-serif";
/** 카드의 가장 큰 메인 숫자용 */
export const RECAP_NUMBER_FONT = "'GalmuriMain', 'Mona12', sans-serif";
/** 본문은 서비스 기본 글꼴인 프리텐다드. 행간은 150% */
export const RECAP_FONT = "'Pretendard', sans-serif";
export const RECAP_LETTER_SPACING = '-0.18px';

/** 계절 그림 색. 색 가짓수를 줄여 하나의 하늘색으로 통일한다. */
export const SEASON_COLOR: Record<Season, string> = {
  spring: '#9BE3F8',
  summer: '#9BE3F8',
  autumn: '#9BE3F8',
  winter: '#9BE3F8',
};

/** 정보 패널: 서비스 다크 배경(bg.brand-main)과 같은 청록 남색이 흐르는 카드 안에 밝은 안쪽 면. 모드와 무관한 고정 조합이다. */
export const PANEL = {
  surface: '#0C5B7D',
  // cyan 800 → 900 쪽 → 950. 아래로 갈수록 짙어져 밤하늘 배경에 스며든다.
  face: 'linear-gradient(180deg, #0C5B7D 0%, #094768 45%, #06314F 100%)',
  edge: 'rgba(155, 227, 248, 0.2)',
  title: '#9BE3F8',
  text: '#F7F9FB',
  line: 'rgba(155, 227, 248, 0.45)',
  inner: '#EEF2F6',
  ink: '#0C5B7D',
} as const;
