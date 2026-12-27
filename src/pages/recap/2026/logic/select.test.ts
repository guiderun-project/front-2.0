import { describe, expect, it } from 'vitest';

import { SCENARIOS } from '../data/scenarios';
import { issueCards, pickNonParticipant, pickParticipant } from './select';
import { deriveStats } from './stats';

const run = (id: string) => {
  const { global, session } = SCENARIOS.find((s) => s.id === id)!.build();
  if (session.kind !== 'member') throw new Error('member scenario expected');
  return { stats: deriveStats(session.user, '2026-12-31'), global };
};

/** 기획서 7장 ‘규칙 검증 케이스’에 맞춘 가상 사용자 */
const PARTICIPANTS = {
  veteran: ['A01', 'B01', 'C01', 'E01'],
  newcomer: ['A03', 'B01', 'C03', 'E02'],
  crew: ['A05', 'B04', 'C04', 'C01'],
  continuing: ['A10', 'B04', 'C07', 'C05'],
  'first-race': ['A04', 'B06', 'C07', null],
  once: ['A06', 'B06', 'C08', null],
  'first-season': ['A07', 'B05', 'C06', null],
  again: ['A09', 'B06', 'C06', null],
  unknown: ['A05', 'B06', 'F05', null],
  evening: ['A08', 'B04', 'C06', null],
} as const;

describe('카드 발급', () => {
  it.each(Object.entries(PARTICIPANTS))('%s', (id, [d01, d02, d03, d04]) => {
    const { stats, global } = run(id);
    expect(pickParticipant(stats, global)).toEqual({ d01, d02, d03, d04 });
    expect(issueCards(stats, global)).toHaveLength(d04 ? 4 : 3);
  });

  it('시각장애 러너는 횟수·인원 카드의 기준이 더 높다', () => {
    const { stats, global } = run('crew');
    const asVi = { ...stats, member: { ...stats.member, role: 'vi' as const } };
    // 파트너 5명·첫 참여자 3명은 가이드 러너 기준만 넘는다.
    expect(pickParticipant(stats, global)).toMatchObject({ d03: 'C04', d04: 'C01' });
    expect(pickParticipant(asVi, global)).toMatchObject({ d03: 'C06', d04: null });
  });

  it.each([
    [1, 73, 'A00'],
    [2, 73, 'A01'],
    [8, 73, 'A01'],
    [9, 73, 'A02'],
    [null, 73, 'A02'],
    [1, 1, 'A01'],
  ])('순위 카드: 같은 유형 %s위, 참여자 %s명이면 %s', (attendanceRank, typeParticipantCount, card) => {
    const { stats, global } = run('top');
    const ranked = { ...stats, member: { ...stats.member, attendanceRank, typeParticipantCount } };
    expect(pickParticipant(ranked, global).d01).toBe(card);
  });

  it('상위 10%여도 10회 미만이면 올스타를 주지 않는다', () => {
    const { stats, global } = run('crew');
    const ranked = { ...stats, member: { ...stats.member, attendanceRank: 2 } };
    expect(stats.a).toBeLessThan(10);
    expect(pickParticipant(ranked, global).d01).toBe('A05');
  });

  it.each([
    ['np-past', 'F04'],
    ['np-new', 'F06'],
    ['np-old', 'F03'],
    ['np-unknown', 'F05'],
  ])('%s', (id, card) => {
    expect(pickNonParticipant(run(id).stats)).toBe(card);
  });
});
