import type { KeyboardEvent, ReactElement } from "react";
import { useEffect, useMemo, useRef, useState } from "react";

import styled from "@emotion/styled";
import {
  Controller,
  type SubmitErrorHandler,
  type UseFormReturn,
} from "react-hook-form";

import { ANALYTICS_EVENT, trackEvent } from "@/api/core";
import type { EventDetailResponse, UserInfoGetResponse } from "@/api/types";
import {
  Badge,
  FooterButton,
  FormPageLayout,
  HiddenText,
  Input,
  PageLayout,
  Select,
  Text,
  Textarea,
} from "@/components";

import { AdditionalSelectQuestion } from "./components/AdditionalSelectQuestion";
import { AdditionalTextQuestion } from "./components/AdditionalTextQuestion";
import { getEventGroupOptions } from "../utils";
import {
  EVENT_APPLY_DETAIL_MAX_LENGTH,
  EVENT_TYPE_LABELS,
  getPrimarySelectLabel,
  type EventApplyGroupValue,
} from "./constants";
import { focusFirstHeading } from "./focusFirstHeading";
import type { EventApplyFormValues } from "./schema";
import {
  getFirstInvalidEventApplyFieldName,
  type EventApplyInvalidFocusFieldName,
} from "./validationFocus";

const AGREEMENT_ANNOUNCE_DELAY_MS = 150;

type EventApplyFormProps = {
  event: EventDetailResponse;
  form: UseFormReturn<EventApplyFormValues>;
  hasJustAgreedTrainingSafety: boolean;
  isEditMode: boolean;
  isSubmitLocked: boolean;
  isSubmitting: boolean;
  submitCancelCount: number;
  submitErrorCount: number;
  user: UserInfoGetResponse;
  onBack: () => void;
  onSubmit: (values: EventApplyFormValues) => void;
};

export const EventApplyForm = ({
  event,
  form,
  hasJustAgreedTrainingSafety,
  isEditMode,
  isSubmitLocked,
  isSubmitting,
  submitCancelCount,
  submitErrorCount,
  user,
  onBack,
  onSubmit,
}: EventApplyFormProps): ReactElement => {
  const primarySelectLabel = getPrimarySelectLabel(
    event.eventType,
    event.eventCategory,
  );
  const primarySelectOptions = useMemo(
    () => getEventGroupOptions(event, user.type),
    [event, user.type],
  );
  const [invalidFocusRequest, setInvalidFocusRequest] = useState<{
    id: number;
    fieldName?: EventApplyInvalidFocusFieldName;
  }>({ id: 0 });
  const applicationStartedTrackedRef = useRef(false);
  const submitButtonRef = useRef<HTMLButtonElement>(null);
  // 면책 동의 저장 안내. 상시 마운트된 status 리전을 빈 상태로 두고 잠시 후
  // 텍스트를 주입해야 iOS VoiceOver/TalkBack이 변경을 안정적으로 낭독한다.
  const [agreementAnnouncement, setAgreementAnnouncement] = useState("");

  useEffect(() => {
    if (isEditMode || applicationStartedTrackedRef.current) {
      return;
    }

    applicationStartedTrackedRef.current = true;
    trackEvent(ANALYTICS_EVENT.APPLICATION_STARTED, {
      eventCategory: event.eventCategory,
      eventId: event.eventId,
      eventType: event.eventType,
      participantType: user.type,
    });
  }, [
    event.eventCategory,
    event.eventId,
    event.eventType,
    isEditMode,
    user.type,
  ]);

  // 로딩 화면(또는 면책 동의 시트)이 폼으로 교체될 때 스크린리더가 전환을
  // 인지하도록 페이지 제목 h1으로 포커스를 옮긴다(EventApplyCompleted와 동일 패턴).
  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      focusFirstHeading(document.querySelector("main"));
    });

    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, []);

  useEffect(() => {
    if (!hasJustAgreedTrainingSafety) {
      return undefined;
    }

    const timeoutId = window.setTimeout(() => {
      setAgreementAnnouncement(
        "동의가 저장되어 신청서 입력 화면으로 이동했어요.",
      );
    }, AGREEMENT_ANNOUNCE_DELAY_MS);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [hasJustAgreedTrainingSafety]);

  // 제출 실패(alert 닫힘)나 참여 안내 시트 취소 뒤 포커스가 body 로 떨어지지
  // 않도록 제출 버튼으로 복귀시킨다. 이 effect 시점에는 제출 잠금이 풀려
  // 버튼이 다시 활성화된 뒤라 rAF 후 focus 가 실제로 동작한다.
  useEffect(() => {
    if (submitErrorCount === 0 && submitCancelCount === 0) {
      return undefined;
    }

    const frameId = window.requestAnimationFrame(() => {
      submitButtonRef.current?.focus();
    });

    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, [submitErrorCount, submitCancelCount]);

  useEffect(() => {
    const fieldName = invalidFocusRequest.fieldName;

    if (!fieldName) {
      return undefined;
    }

    const activeElement = document.activeElement;

    if (activeElement instanceof HTMLElement) {
      activeElement.blur();
    }

    const animationFrameId = window.requestAnimationFrame(() => {
      form.setFocus(fieldName);
    });

    return () => {
      window.cancelAnimationFrame(animationFrameId);
    };
  }, [form, invalidFocusRequest]);

  const handleInvalidSubmit: SubmitErrorHandler<EventApplyFormValues> = (
    errors,
  ) => {
    const invalidFieldName = getFirstInvalidEventApplyFieldName({
      additionalQuestions: event.additionalQuestions,
      errors,
    });

    if (!invalidFieldName) {
      return;
    }

    setInvalidFocusRequest((previous) => ({
      id: previous.id + 1,
      fieldName: invalidFieldName,
    }));
  };

  // 단일 라인 입력에서 Enter 로 폼이 암묵적으로 제출되는 것을 막는다.
  // IME 조합 중에는 무시하고, textarea 줄바꿈과 버튼 동작은 그대로 둔다.
  const handleFormKeyDown = (event: KeyboardEvent<HTMLFormElement>) => {
    if (
      event.key !== "Enter" ||
      event.nativeEvent.isComposing ||
      !(event.target instanceof HTMLInputElement)
    ) {
      return;
    }

    event.preventDefault();
  };

  return (
    <PageLayout background="bg.subtle">
      <FormPageLayout
        description={
          <DescriptionRow>
            <Badge
              size="m"
              tone={event.eventType === "COMPETITION" ? "cyan" : "gray"}
              variant="solid"
            >
              {EVENT_TYPE_LABELS[event.eventType]}
            </Badge>
            <EventName>{event.name}</EventName>
          </DescriptionRow>
        }
        title={"신청 정보를\n입력해주세요"}
        topNavigation={{
          right: [
            {
              ariaLabel: "이벤트 상세로 이동",
              icon: "delete-lined",
              onClick: onBack,
            },
          ],
        }}
      >
        <Form
          noValidate
          onKeyDown={handleFormKeyDown}
          onSubmit={form.handleSubmit(onSubmit, handleInvalidSubmit)}
        >
          <FormSection>
            <SectionHeader>
              <Text as="h2" color="text.secondary" font="body-m-sb">
                기본 정보
              </Text>
            </SectionHeader>
            <Controller
              control={form.control}
              name="group"
              render={({ field, fieldState }) => (
                <FieldStack>
                  <Select<EventApplyGroupValue>
                    ariaLabel={primarySelectLabel}
                    errorText={fieldState.error?.message}
                    label={primarySelectLabel}
                    options={primarySelectOptions}
                    placeholder={primarySelectLabel}
                    required
                    sheetTitle={primarySelectLabel}
                    triggerRef={field.ref}
                    value={field.value}
                    onChange={field.onChange}
                  />
                </FieldStack>
              )}
            />
          </FormSection>

          <Divider aria-hidden="true" />

          <FormSection>
            <SectionHeader>
              <Text as="h2" color="text.secondary" font="body-m-sb">
                추가 입력정보
              </Text>
            </SectionHeader>
            <FieldStack>
              <Controller
                control={form.control}
                name="partner"
                render={({ field }) => (
                  <Input
                    controlRef={field.ref}
                    label="희망 파트너"
                    placeholder="이름"
                    value={field.value}
                    onBlur={field.onBlur}
                    onChange={field.onChange}
                  />
                )}
              />
              <Controller
                control={form.control}
                name="detail"
                render={({ field }) => (
                  <Textarea
                    controlRef={field.ref}
                    label="추가 코멘트"
                    maxLength={EVENT_APPLY_DETAIL_MAX_LENGTH}
                    placeholder="추가로 전달하고 싶은 내용을 입력해주세요"
                    value={field.value}
                    onBlur={field.onBlur}
                    onChange={field.onChange}
                  />
                )}
              />
              {event.additionalQuestions.map((question) =>
                question.type === "TEXT" ? (
                  <AdditionalTextQuestion
                    key={question.questionId}
                    control={form.control}
                    question={question}
                  />
                ) : (
                  <AdditionalSelectQuestion
                    key={question.questionId}
                    control={form.control}
                    question={question}
                  />
                ),
              )}
            </FieldStack>
          </FormSection>

          <HiddenText role="status">{agreementAnnouncement}</HiddenText>
          <HiddenText role="status">
            {isSubmitting ? "신청서를 제출하고 있어요." : ""}
          </HiddenText>

          <FooterButton>
            <FooterButton.Button
              ref={submitButtonRef}
              disabled={isSubmitLocked}
              fullWidth
              size="l"
              type="submit"
            >
              {isEditMode ? "신청서 수정하기" : "참여 신청하기"}
            </FooterButton.Button>
          </FooterButton>
        </Form>
      </FormPageLayout>
    </PageLayout>
  );
};

const DescriptionRow = styled.span(({ theme }) => ({
  display: "inline-flex",
  alignItems: "center",
  maxWidth: "100%",
  gap: theme.spacing.md,
  verticalAlign: "middle",
}));

const EventName = styled.span({
  minWidth: 0,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

const Form = styled.form(({ theme }) => ({
  display: "grid",
  paddingTop: theme.spacing["4xl"],
}));

const FormSection = styled.section(({ theme }) => ({
  display: "grid",
  gap: theme.spacing.lg,
  paddingInline: theme.spacing["2xl"],
}));

const SectionHeader = styled.div({
  display: "grid",
});

const FieldStack = styled.div(({ theme }) => ({
  display: "grid",
  gap: theme.spacing.lg,
  width: "100%",
}));

const Divider = styled.div(({ theme }) => ({
  height: theme.spacing.lg,
  marginBlock: theme.spacing["2xl"],
  background: theme.color.border.subtle,
}));
