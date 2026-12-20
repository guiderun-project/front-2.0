import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aggregate,
  localDate,
  longestStreak,
} from '../src/pages/recap/2026/aggregate.ts';
import {
  rules,
  selectCards,
  fallback,
  designs,
} from '../src/pages/recap/2026/types.ts';
import { mockSource, scenarios, fetchRecap } from '../src/mocks/recap2026.ts';

const defaults = scenarios[0].values;
const report = (profile) => aggregate(mockSource({ ...defaults, ...profile }));
const base = report({}).user;
const thresholds = {
  veteran: [
    { activityYears: 3, participationCount: 30 },
    { activityYears: 2 },
    { participationCount: 29 },
  ],
  debut: [
    { activityYears: 1, participationCount: 10 },
    { activityYears: 2 },
    { participationCount: 9 },
  ],
  social: [{ uniquePartnerCount: 20 }, { uniquePartnerCount: 19 }],
  welcome: [{ newMemberPartnerCount: 5 }, { newMemberPartnerCount: 4 }],
  friends: [{ mostMatchedPartnerCount: 5 }, { mostMatchedPartnerCount: 4 }],
  stars: [{ newPartnerCount: 15 }, { newPartnerCount: 14 }],
  romantic: [
    { participationSeasons: ['봄', '여름', '가을', '겨울'] },
    { participationSeasons: ['봄', '여름', '가을'] },
  ],
  routine: [{ maxConsecutiveWeeks: 8 }, { maxConsecutiveWeeks: 7 }],
  saturday: [
    { saturdayParticipationCount: 14, participationCount: 20 },
    { saturdayParticipationCount: 9, participationCount: 9 },
    { participationCount: 21 },
  ],
  race: [{ raceCount: 5 }, { raceCount: 4 }],
  return: [{ returningPartnerCount: 5 }, { returningPartnerCount: 4 }],
  team: [{ trainingToRacePartnerCount: 2 }, { trainingToRacePartnerCount: 1 }],
};
for (const rule of rules) {
  test(rule.title + ' 경계값', () => {
    const [pass, ...fail] = thresholds[rule.id];
    assert.equal(rule.qualifies({ ...base, ...pass }), true);
    for (const below of fail)
      assert.equal(rule.qualifies({ ...base, ...pass, ...below }), false);
  });
}
test('기본 사용자, 안정적인 추천 순서, 동일 카드의 개인화', () => {
  assert.deepEqual(
    [
      base.name,
      base.activityYears,
      base.participationCount,
      base.uniquePartnerCount,
    ],
    ['재석', 4, 124, 32],
  );
  assert.deepEqual(
    selectCards(base).map((c) => c.id),
    ['veteran', 'social', 'welcome'],
  );
  const second = report({ years: 3, count: 53, partners: 18 }).user;
  const [card] = selectCards(second);
  assert.equal(card.id, 'veteran');
  assert.match(card.reason(second), /3년째/);
  assert.match(card.reason(base), /4년째/);
  assert.equal(designs.length, 13);
  assert.equal(new Set(designs.map((card) => card.id)).size, 13);
});
test('모든 시나리오의 캘린더, 참여 내역, 매칭 수와 카드가 일치한다', () => {
  for (const { guest, values } of scenarios) {
    const data = aggregate(mockSource(values, guest));
    const { global: g, user: u } = data;
    assert.equal(g.eventCount, 156);
    assert.equal(g.trainingCount + g.raceCount, g.eventCount);
    assert.deepEqual(data, aggregate(mockSource(values, guest)));
    if (guest || values.count === 0) {
      assert.equal(u, null);
      assert.deepEqual(selectCards(u), []);
      continue;
    }
    assert.equal(u.activityYears, values.years);
    assert.equal(u.participationCount, u.trainingCount + u.raceCount);
    assert.equal(u.participationCount, values.count);
    assert.equal(u.raceCount, values.races);
    assert.equal(u.saturdayParticipationCount, values.saturdays);
    assert.equal(u.months.flat().length, u.participationCount);
    assert.equal(u.uniquePartnerCount, values.partners);
    assert.equal(u.newMemberPartnerCount, values.newcomers);
    assert.equal(u.returningPartnerCount, values.returning);
    assert.equal(u.mostMatchedPartnerCount, values.favorite);
    assert.ok(u.participationDates.every((day) => g.eventDates.includes(day)));
    assert.ok(selectCards(u).length >= 1 && selectCards(u).length <= 3);
  }
});
test('신규 및 기존 1회 참여, 매칭 없음, 참여 없음', () => {
  const first = report(scenarios[2].values).user;
  const existing = report({ ...scenarios[2].values, years: 2 }).user;
  assert.deepEqual(selectCards(first), [fallback]);
  assert.deepEqual(selectCards(existing), [fallback]);
  assert.notEqual(fallback.reason(first), fallback.reason(existing));
  assert.deepEqual(selectCards({ ...first, participationCount: 0 }), []);
  assert.equal(report(scenarios[9].values).user.uniquePartnerCount, 0);
});
test('신규와 기존의 전체 조건 시나리오를 합치면 모든 조건을 검토할 수 있다', () => {
  const users = scenarios.slice(7, 9).map((s) => report(s.values).user);
  for (const rule of rules) assert.ok(users.some(rule.qualifies), rule.id);
});
test('서울 연도 경계, 월요일 시작, 같은 주 중복과 공백', () => {
  assert.equal(localDate('2025-12-31T15:00:00Z'), '2026-01-01');
  assert.equal(localDate('2026-12-31T15:00:00Z'), '2027-01-01');
  assert.equal(
    longestStreak(['2026-01-04', '2026-01-05', '2026-01-11', '2026-01-26']),
    2,
  );
  assert.equal(longestStreak([]), 0);
});
test('불참·취소·중복 제외, 복수 가이드, 첫 참여와 첫 매칭, 훈련 이후 대회, 동률', () => {
  const a = { id: 'a', name: '가', firstParticipation: '2024-12-11' };
  const b = { id: 'b', name: '나', firstParticipation: '2026-01-03' };
  const c = { id: 'c', name: '다', firstParticipation: '2025-01-10' };
  function run(start, partners, type = 'training', status = 'attended') {
    return { id: start, start, name: '모임', status, partners, type };
  }
  const one = run('2026-01-03', [a, a, b]);
  const history = [
    one,
    one,
    { ...one, partners: [c] },
    run('2026-01-10', [a, b], 'race'),
    run('2026-01-17', [c]),
    run('2025-11-10', [a]),
    run('2026-01-20', [b], 'race', 'absent'),
    run('2026-01-21', [b], 'training', 'cancelled'),
    run('2026-12-31T15:00:00Z', [a]),
  ];
  const source = { ...mockSource(defaults), history, meetings: history };
  const { global, user } = aggregate(source);
  assert.equal(global.eventCount, 5);
  assert.equal(user.participationCount, 3);
  assert.equal(user.uniquePartnerCount, 3);
  assert.equal(user.newMemberPartnerCount, 1);
  assert.equal(user.newPartnerCount, 2);
  assert.equal(user.returningPartnerCount, 1);
  assert.equal(user.trainingToRacePartnerCount, 2);
  assert.equal(user.rematchedPartnerCount, 3);
  assert.deepEqual(
    user.partners.map((p) => p.matchCount),
    [2, 2, 2],
  );
  assert.deepEqual(
    aggregate({ ...source, history: history.reverse() }).user,
    user,
  );
});
test('집계 오류를 재현할 수 있다', async () => {
  await assert.rejects(
    fetchRecap(defaults, false, true),
    /aggregation failure/,
  );
});
