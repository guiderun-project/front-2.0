import type { Role } from '../types';

/** 기획서 4장. 횟수·인원 카드는 가이드 러너 기준과 시각장애 러너 기준의 숫자가 다르다. */
export const THRESHOLDS: Record<Role, { race: number; training: number; weeks: number; firstRun: number; newPartners: number; partners: number; buddy: number }> = {
  guide: { race: 3, training: 10, weeks: 5, firstRun: 3, newPartners: 5, partners: 5, buddy: 3 },
  vi: { race: 5, training: 30, weeks: 8, firstRun: 8, newPartners: 8, partners: 10, buddy: 4 },
};
