import { useEffect, useId, useRef, useState } from 'react';

import styled from '@emotion/styled';

import type {
  PendingProgramPolicies,
  PendingProgramPolicy,
  ProgramPolicyAnswer,
  ProgramPolicySubmission,
} from '@/api/types';
import { BottomSheet, Button, HiddenText, Text } from '@/components';
import { GUIDERUN_INQUIRY_URL } from '@/constants/inquiry';

type ProgramPolicySheetProps = {
  policies: PendingProgramPolicies;
  wasUpdated: boolean;
  isSubmitting: boolean;
  submitLabel: string;
  onClose: () => void;
  onSubmit: (responses: ProgramPolicySubmission[]) => void;
};

const consentOptions = [
  { value: 'AGREED', label: '동의해요' },
  { value: 'DECLINED', label: '동의하지 않아요' },
] as const;

const NOTICE_ACKNOWLEDGE_LABEL = '내용 확인했어요';

export const ProgramPolicySheet = ({
  policies,
  wasUpdated,
  isSubmitting,
  submitLabel,
  onClose,
  onSubmit,
}: ProgramPolicySheetProps) => {
  const fieldPrefix = useId();
  const [answers, setAnswers] = useState<Partial<Record<number, ProgramPolicyAnswer>>>({});
  const [detail, setDetail] = useState<PendingProgramPolicy | null>(null);
  const [attempted, setAttempted] = useState(false);
  const firstControls = useRef<Partial<Record<number, HTMLInputElement | null>>>({});
  const detailTitle = useRef<HTMLHeadingElement>(null);
  const updateNotice = useRef<HTMLParagraphElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const detailTrigger = useRef<HTMLButtonElement | null>(null);
  const listScroll = useRef<{ container: HTMLElement; top: number } | null>(null);

  useEffect(() => {
    if (detail) {
      if (listScroll.current) listScroll.current.container.scrollTop = 0;
      detailTitle.current?.focus({ preventScroll: true });
    } else {
      if (listScroll.current) listScroll.current.container.scrollTop = listScroll.current.top;
      (detailTrigger.current ?? updateNotice.current)?.focus({ preventScroll: true });
    }
  }, [detail]);

  const setAnswer = (policyVersionId: number, answer?: ProgramPolicyAnswer) => {
    setAnswers((previous) => ({ ...previous, [policyVersionId]: answer }));
  };

  const setFirstControl = (policyVersionId: number) => (node: HTMLInputElement | null) => {
    firstControls.current[policyVersionId] = node;
  };

  const submit = () => {
    const responses: ProgramPolicySubmission[] = [];

    for (const { policyVersionId } of policies.items) {
      const response = answers[policyVersionId];

      if (!response) {
        setAttempted(true);
        window.requestAnimationFrame(() => {
          firstControls.current[policyVersionId]?.focus();
        });
        return;
      }

      responses.push({ policyVersionId, response });
    }

    onSubmit(responses);
  };

  return (
    <BottomSheet
      open
      topBarTitle={detail ? '안내 상세' : '프로그램 참여 안내'}
      isBackdropCloseDisabled={isSubmitting}
      isEscapeCloseDisabled={isSubmitting}
      isCloseButtonHidden={isSubmitting || detail !== null}
      onClose={detail ? () => setDetail(null) : onClose}
      footer={
        <Footer>
          <Button
            fullWidth
            size="l"
            type="button"
            disabled={isSubmitting}
            onClick={detail ? () => setDetail(null) : submit}
          >
            {detail ? '목록으로 돌아가기' : isSubmitting ? '제출하고 있어요' : submitLabel}
          </Button>
        </Footer>
      }
    >
      {/* 목록을 유지해 상세 화면에서 돌아올 때 선택과 포커스를 복원한다. */}
      <div hidden={detail !== null} ref={list}>
        <Content>
          {wasUpdated && (
            <UpdateNotice
              as="p"
              ref={updateNotice}
              tabIndex={-1}
              color="text.primary"
              font="body-m-sb"
            >
              참여 안내가 변경됐어요. 최신 내용을 확인하고 다시 선택해주세요.
            </UpdateNotice>
          )}
          <Text as="h2" font="heading-s-sb">
            {policies.programName} 참여 전 확인해주세요
          </Text>
          {policies.items.some((item) => item.type === 'OPTIONAL_CONSENT') && (
            <Text as="p" color="text.secondary" font="body-m-m">
              선택은 이 프로그램의 모든 회차에 적용돼요. 동의하지 않아도 참여할 수 있어요.
            </Text>
          )}
          {policies.items.map((item) => {
            const isMissing = attempted && !answers[item.policyVersionId];
            const errorId = `${fieldPrefix}-${item.policyVersionId}-error`;

            return (
              <PolicyField key={item.policyVersionId} disabled={isSubmitting}>
                <PolicyTitle as="legend" font="body-l-sb">
                  {item.title}{item.type === 'OPTIONAL_CONSENT' ? ' (선택 동의)' : ''}
                </PolicyTitle>
                <PolicyCopy as="p" color="text.secondary" font="body-m-m">
                  {item.summary}
                </PolicyCopy>
                <Button
                  aria-label={`${item.title} 자세히 보기`}
                  level="secondary"
                  size="s"
                  type="button"
                  disabled={isSubmitting}
                  onClick={(event) => {
                    detailTrigger.current = event.currentTarget;
                    const container = list.current?.parentElement;
                    listScroll.current = container ? { container, top: container.scrollTop } : null;
                    setDetail(item);
                  }}
                >
                  자세히 보기
                </Button>
                <Choices>
                  {item.type === 'NOTICE' ? (
                    <Choice>
                      <input
                        ref={setFirstControl(item.policyVersionId)}
                        type="checkbox"
                        aria-label={`${item.title}, ${NOTICE_ACKNOWLEDGE_LABEL}`}
                        aria-describedby={isMissing ? errorId : undefined}
                        aria-invalid={isMissing || undefined}
                        checked={answers[item.policyVersionId] === 'ACKNOWLEDGED'}
                        onChange={(event) => setAnswer(
                          item.policyVersionId,
                          event.currentTarget.checked ? 'ACKNOWLEDGED' : undefined,
                        )}
                      />
                      <span aria-hidden={true}>{NOTICE_ACKNOWLEDGE_LABEL}</span>
                    </Choice>
                  ) : consentOptions.map(({ value, label }, index) => (
                    <Choice key={value}>
                      <input
                        ref={index === 0 ? setFirstControl(item.policyVersionId) : undefined}
                        type="radio"
                        aria-label={`${item.title}, ${label}`}
                        aria-describedby={isMissing ? errorId : undefined}
                        name={`${fieldPrefix}-${item.policyVersionId}`}
                        value={value}
                        checked={answers[item.policyVersionId] === value}
                        onChange={() => setAnswer(item.policyVersionId, value)}
                      />
                      <span aria-hidden={true}>{label}</span>
                    </Choice>
                  ))}
                </Choices>
                {isMissing && (
                  <Text as="p" id={errorId} color="text.danger" font="detail-m-m">
                    {item.type === 'NOTICE'
                      ? '내용을 확인한 뒤 체크해주세요.'
                      : '동의 여부를 선택해주세요.'}
                  </Text>
                )}
              </PolicyField>
            );
          })}
          {policies.items.some((item) => item.type === 'OPTIONAL_CONSENT') && (
            <InquiryLink href={GUIDERUN_INQUIRY_URL} target="_blank" rel="noopener noreferrer">
              동의 철회 문의 (새 탭에서 열림)
            </InquiryLink>
          )}
        </Content>
      </div>
      {detail && (
        <Content>
          <PolicyCopy as="h2" ref={detailTitle} tabIndex={-1} font="heading-s-sb">
            {detail.title}
          </PolicyCopy>
          <PolicyCopy as="p" color="text.primary" font="body-m-m">
            {detail.content}
          </PolicyCopy>
        </Content>
      )}
      <HiddenText role="status">{isSubmitting ? '제출하고 있어요.' : ''}</HiddenText>
    </BottomSheet>
  );
};

const Footer = styled.div(({ theme }) => ({
  padding: `${theme.spacing.lg} ${theme.spacing['2xl']}`,
}));

const Content = styled.div(({ theme }) => ({
  display: 'grid',
  gap: theme.spacing.lg,
  padding: `${theme.spacing.lg} ${theme.spacing['2xl']}`,
}));

const PolicyField = styled.fieldset(({ theme }) => ({
  minInlineSize: 0,
  margin: 0,
  padding: `0 0 ${theme.spacing.md}`,
  border: 0,
}));

const UpdateNotice = styled(Text)({
  overflowWrap: 'anywhere',
});

const PolicyTitle = styled(Text)({
  padding: 0,
  overflowWrap: 'anywhere',
});

const PolicyCopy = styled(Text)(({ theme }) => ({
  marginBottom: theme.spacing.sm,
  whiteSpace: 'pre-wrap',
  overflowWrap: 'anywhere',
}));

const Choices = styled.div(({ theme }) => ({
  display: 'flex',
  flexWrap: 'wrap',
  gap: theme.spacing.lg,
  marginTop: theme.spacing.sm,
}));

const Choice = styled.label(({ theme }) => ({
  ...theme.typography['body-m-m'],
  color: theme.color.text.primary,
  display: 'inline-flex',
  alignItems: 'center',
  gap: theme.spacing.sm,
  minHeight: theme.pxToRem(44),
  cursor: 'pointer',
}));

const InquiryLink = styled.a(({ theme }) => ({
  ...theme.typography['body-s-m'],
  color: theme.color.text.primary,
  justifySelf: 'start',
  textDecoration: 'underline',
}));
