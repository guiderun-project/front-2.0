import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  fetchRecap,
  mockSource,
  scenarios,
  type Profile,
} from '@/mocks/recap2026';
import { aggregate, type Recap } from './aggregate';
import { designs, selectCards } from './types';

export type Settings = {
  scenario: number;
  profile: Profile;
  step: number;
  preview: string;
  fail: boolean;
};
export const titles = [
  '로딩',
  '나의 GrP 러너 유형 찾기',
  '우리가 함께 달린 날',
  '나의 달리기 캘린더',
  '우리가 만든 인연',
  '특별한 인연',
  '러너 유형 공개',
  '나의 러너 카드',
];
const initial: Settings = {
  scenario: 0,
  profile: scenarios[0].values,
  step: 0,
  preview: '',
  fail: false,
};
function chapters(data?: Recap) {
  if (!data?.user) return [1, 2, 4];
  return data.user.uniquePartnerCount ? [1, 2, 3, 4, 5, 6, 7] : [1, 2, 3, 6, 7];
}

export function useRecap() {
  const [settings, setSettings] = useState(initial);
  const [data, setData] = useState<Recap>();
  const [error, setError] = useState(false);
  const [step, setStep] = useState(0);
  const [position, setPosition] = useState(0);
  const [edition, setEdition] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const steps = chapters(data);
  const index = steps.indexOf(step);
  const user = data?.user;
  const preview = !!settings.preview && !!user;
  const cards = preview ? designs : selectCards(user ?? null);
  const current = cards[position];
  const last = index === steps.length - 1;
  const guest = scenarios[settings.scenario].guest;

  useEffect(() => {
    if (settings.step !== 0) return;
    let active = true;
    fetchRecap(settings.profile, guest, settings.fail)
      .then(aggregate)
      .then((result) => {
        if (active) {
          setData(result);
          setStep(1);
        }
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [settings, guest]);
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    heading.current?.focus({ preventScroll: true });
  }, [step, edition, error]);

  function apply(next: Settings) {
    setEdition((n) => n + 1);
    setError(false);
    const result = next.step
      ? aggregate(mockSource(next.profile, scenarios[next.scenario].guest))
      : undefined;
    const target =
      next.step && !chapters(result).includes(next.step) ? 1 : next.step;
    const id = result?.user ? next.preview : '';
    setSettings({ ...next, preview: id });
    setPosition(
      Math.max(
        0,
        designs.findIndex((d) => d.id === id),
      ),
    );
    setData(result);
    setStep(target);
  }
  const restart = () =>
    apply({ ...settings, step: 0, preview: '', fail: false });
  const title =
    step === 0
      ? error
        ? '기록을 모으지 못했어요'
        : '우리의 2026년을 모으고 있어요'
      : step === 1 && !user
        ? '함께 달린 가이드런'
        : step === 6
          ? `2026년 ${user?.name}님의 러너 유형은…`
          : step === 7 && preview
            ? '카드 디자인 미리보기'
            : titles[step];
  const nextLabel =
    step === 1
      ? user
        ? '내 러너 유형 알아보기'
        : '우리의 기록 살펴보기'
      : last
        ? '처음부터 다시 보기'
        : step === 6
          ? '내 카드 확인하기'
          : steps[index + 1] === 6
            ? '내 러너 유형 공개하기'
            : '다음';

  return {
    heading,
    steps,
    step,
    setStep,
    edition,
    index,
    user,
    preview,
    position,
    setPosition,
    current,
    settings,
    apply,
    title,
    error,
    data,
    cards,
    last,
    restart,
    nextLabel,
  };
}
