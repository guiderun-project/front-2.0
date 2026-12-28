/** 배경 장식의 도형. 화면과 저장 이미지가 함께 쓴다. */

/**
 * 뒤쪽 빌딩 실루엣(375×56, 바닥 y=56). 지붕 모양과 높이를 모두 다르게 그린다.
 * far 는 옅게 뒤에, near 는 진하게 앞에 겹친다.
 */
export const FAR_BUILDINGS = [
  'M20 56V18h8v-6h10v6h8v38Z', // 옥탑
  'M76 56V8l13-6v54Z', // 비스듬한 지붕
  'M128 56V22Q141 6 154 22v34Z', // 둥근 지붕
  'M192 56V14h9V4h2v10h15v42Z', // 안테나
  'M258 56V24l14-12 14 12v32Z', // 박공지붕
  'M318 56V10h24v46Z',
  'M358 56V26h17v30Z',
];
export const NEAR_BUILDINGS = [
  'M0 56V28h24v28Z',
  'M44 56V20h10v8h20v28Z', // 계단형
  'M92 56V32l20-8v32Z',
  'M112 56V36h22v20Z',
  'M156 56V12h6V6h10v6h6v44Z',
  'M218 56V30h30v26Z',
  'M236 30V22h2v8Z',
  'M286 56V34Q298 22 310 34v22Z',
  'M338 56V18h8v10h14v28Z',
];
/** 드문드문 불 켜진 창 */
export const WINDOWS = [
  [8, 36], [15, 44], [50, 34], [62, 40], [164, 20], [170, 32], [226, 38], [238, 46], [346, 36], [101, 40], [297, 42],
];

/** 트랙의 레인 선 높이. 두 레인만 남겨 배경에 머물게 한다. */
export const LANES = [1, 16, 35];

/** 출발선: 두 칸 너비의 픽셀 체크 무늬 */
export const START_LINE = Array.from({ length: 16 }, (_, index) => ({
  x: 296 + (index % 2) * 4,
  y: 2 + Math.floor(index / 2) * 4,
  on: index % 2 === Math.floor(index / 2) % 2,
})).filter((cell) => cell.on);


/** 결과 화면의 새벽 하늘. [꼭대기, 중간, 지평선 위, 지평선, 땅] */
export const DAWN_SKY = ['#102032', '#1A3955', '#3F7394', '#BE9184', '#27252F'] as const;
