import type { ReactElement } from "react";

import styled from "@emotion/styled";

import { getApiErrorMessage } from "@/api/core";
import type { EventApplicant, EventApplicantListResponse } from "@/api/types";
import { Badge, HiddenText, Icon, RunnerTypeAvatar, Text } from "@/components";
import { RUNNER_TYPE_LABELS } from "@/constants";

import {
  getEventGroupDisplayLabel,
  type EventGroupLabelContext,
} from "../utils";
import { AnnouncedPanelState } from "./PanelState";
import { ProfileAvatar } from "./ProfileAvatar";
import { highContrastBoundary } from "@/styles/highContrastStyles";

type ApplicantsPanelProps = {
  data?: EventApplicantListResponse;
  error: unknown;
  eventCategory: EventGroupLabelContext["eventCategory"];
  eventType: EventGroupLabelContext["eventType"];
  isError: boolean;
  isPending: boolean;
  onApplicantClick?: (applicantId: string) => void;
};

export const ApplicantsPanel = ({
  data,
  error,
  eventCategory,
  eventType,
  isError,
  isPending,
  onApplicantClick,
}: ApplicantsPanelProps): ReactElement => {
  if (isPending) {
    return (
      <AnnouncedPanelState role="status">
        신청자 명단을 불러오는 중이에요.
      </AnnouncedPanelState>
    );
  }

  if (isError || !data) {
    return (
      <AnnouncedPanelState role="alert">
        {getApiErrorMessage(error, "신청자 명단을 불러오지 못했어요.")}
      </AnnouncedPanelState>
    );
  }

  const { groups, summary } = data;
  const capacity = summary.capacity;
  const totalLimit = capacity?.mode === 'UNLIMITED' ? undefined : capacity?.total;
  const viLimit = capacity?.mode === 'BY_TYPE' ? capacity.vi : undefined;
  const guideLimit = capacity?.mode === 'BY_TYPE' ? capacity.guide : undefined;

  if (summary.totalCount === 0 || groups.length === 0) {
    return (
      <AnnouncedPanelState role="status">
        아직 신청자가 없어요.
      </AnnouncedPanelState>
    );
  }

  return (
    <ProtectedPanelSection>
      <SummaryCard>
        <HiddenText>{getSummaryDescription(summary)}</HiddenText>
        <SummaryHeader aria-hidden={true}>
          <Text color="text.primary" font="body-m-sb">
            신청인원
          </Text>
          <Text color="text.tertiary" font="body-m-m">
            총 {formatCount(summary.totalCount, totalLimit)}
          </Text>
        </SummaryHeader>
        <SummaryBreakdown aria-hidden={true}>
          <SummaryBreakdownItem>
            <SummaryType>
              <SummaryAvatar>
                <RunnerTypeAvatar size="s" type="VI" />
              </SummaryAvatar>
              <Text color="text.primary" font="body-m-m">시각장애러너</Text>
            </SummaryType>
            <Text color="text.primary" font="body-m-m">
              {formatCount(summary.viCount, viLimit)}
            </Text>
          </SummaryBreakdownItem>
          <SummaryBreakdownItem>
            <SummaryType>
              <SummaryAvatar>
                <RunnerTypeAvatar size="s" type="GUIDE" />
              </SummaryAvatar>
              <Text color="text.primary" font="body-m-m">가이드러너</Text>
            </SummaryType>
            <Text color="text.primary" font="body-m-m">
              {formatCount(summary.guideCount, guideLimit)}
            </Text>
          </SummaryBreakdownItem>
        </SummaryBreakdown>
      </SummaryCard>

      <GroupCard>
        {groups.map((group, index) => {
          const { applicants, totalCount } = group;
          const groupLabel = getEventGroupDisplayLabel(
            { eventCategory, eventType },
            group.runningGroup,
          );

          return (
            <GroupSection
              key={group.runningGroup}
              $hasDivider={index < groups.length - 1}
            >
              <GroupHeading>
                <GroupHeadingText role="text">
                  <Text as="span" color="text.primary" font="body-m-sb">
                    {groupLabel}
                  </Text>{" "}
                  <Text color="text.tertiary" font="body-m-m">
                    {totalCount}명
                  </Text>
                </GroupHeadingText>
              </GroupHeading>
              <PersonList>
                {applicants.map((applicant) => (
                  <ApplicantRow
                    key={applicant.userId}
                    applicant={applicant}
                    onApplicantClick={onApplicantClick}
                  />
                ))}
              </PersonList>
            </GroupSection>
          );
        })}
      </GroupCard>
    </ProtectedPanelSection>
  );
};

type ApplicantRowProps = {
  applicant: EventApplicant;
  onApplicantClick?: (applicantId: string) => void;
};

const ApplicantRow = ({
  applicant,
  onApplicantClick,
}: ApplicantRowProps): ReactElement => {
  const description = getApplicantDescription(
    applicant,
    Boolean(onApplicantClick),
  );
  const content = (
    <PersonRowContent aria-hidden={true}>
      <ProfileAvatar name={applicant.name} type={applicant.type} />
      {applicant.isFirstParticipation ? (
        <Badge size="s" tone="cyan">
          첫참여
        </Badge>
      ) : null}
    </PersonRowContent>
  );

  if (onApplicantClick) {
    return (
      <ClickablePersonRow
        aria-haspopup="dialog"
        type="button"
        onClick={() => {
          onApplicantClick(applicant.userId);
        }}
      >
        <HiddenText>{description}</HiddenText>
        {content}
        <Icon
          aria-hidden={true}
          color="icon.secondary"
          icon="chevron-right-lined"
          size={20}
        />
      </ClickablePersonRow>
    );
  }

  return (
    <PersonRow>
      <HiddenText>{description}</HiddenText>
      {content}
    </PersonRow>
  );
};

const formatCount = (count: number, limit?: number) =>
  limit === undefined ? `${count}명` : `${count}명 / ${limit}명`;

const describeCount = (count: number, limit?: number) =>
  limit === undefined ? `${count}명 신청` : `정원 ${limit}명 중 ${count}명 신청`;

const getSummaryDescription = (
  summary: EventApplicantListResponse["summary"],
) => {
  const capacity = summary.capacity;
  const types = capacity?.mode === 'BY_TYPE' ? capacity : undefined;
  const totalLimit = capacity?.mode === 'UNLIMITED' ? undefined : capacity?.total;
  return `신청인원 ${describeCount(summary.totalCount, totalLimit)}. 시각장애러너 ${describeCount(summary.viCount, types?.vi)}. 가이드러너 ${describeCount(summary.guideCount, types?.guide)}`;
};

const getApplicantDescription = (
  applicant: EventApplicant,
  hasApplicantDetail: boolean,
) => {
  const participationDescription = applicant.isFirstParticipation
    ? ", 첫참여"
    : "";
  const detailDescription = hasApplicantDetail ? ", 신청서 상세 보기" : "";

  return `${RUNNER_TYPE_LABELS[applicant.type]} ${applicant.name}${participationDescription}${detailDescription}`;
};

const ProtectedPanelSection = styled.section(({ theme }) => ({
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing.lg,
  width: "100%",
  padding: `${theme.spacing["3xl"]} ${theme.spacing["2xl"]} ${theme.spacing["4xl"]}`,
  boxSizing: "border-box",
}));

const SummaryCard = styled.div(({ theme }) => ({
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing.lg,
  padding: theme.spacing["2xl"],
  borderRadius: theme.pxToRem(20),
  backgroundColor: theme.color.bg.elevated,
  ...highContrastBoundary(theme),
}));

const SummaryHeader = styled.div(({ theme }) => ({
  display: "flex",
  justifyContent: "space-between",
  flexWrap: "wrap",
  alignItems: "center",
  gap: theme.spacing.md,
  minWidth: 0,
}));

const SummaryBreakdown = styled.div(({ theme }) => ({
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing.xs,
}));

const SummaryBreakdownItem = styled.div(({ theme }) => ({
  display: "flex",
  justifyContent: "space-between",
  flexWrap: "wrap",
  alignItems: "center",
  gap: theme.spacing.md,
  minWidth: 0,
}));

const SummaryType = styled.span(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: theme.spacing.md,
}));

const SummaryAvatar = styled.span({
  display: "inline-flex",
  flexShrink: 0,
});

const GroupCard = styled.article(({ theme }) => ({
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing["3xl"],
  padding: theme.spacing["2xl"],
  borderRadius: theme.radius.xl,
  backgroundColor: theme.color.bg.elevated,
  ...highContrastBoundary(theme),
}));

const GroupSection = styled.section<{ $hasDivider: boolean }>(
  ({ $hasDivider, theme }) => ({
    display: "flex",
    flexDirection: "column",
    gap: theme.spacing.lg,
    paddingBottom: $hasDivider ? theme.spacing["3xl"] : 0,
    borderBottom: $hasDivider ? `1px solid ${theme.color.border.subtle}` : 0,
  }),
);

const GroupHeading = styled.h2({
  margin: 0,
});

const GroupHeadingText = styled.span(({ theme }) => ({
  display: "flex",
  alignItems: "center",
  gap: theme.spacing.md,
}));

const PersonList = styled.div(({ theme }) => ({
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing.md,
}));

const PersonRowContent = styled.span(({ theme }) => ({
  display: "flex",
  alignItems: "center",
  flex: "1 1 0",
  gap: theme.spacing.md,
  minWidth: 0,
}));

const PersonRow = styled.div(({ theme }) => ({
  display: "flex",
  alignItems: "center",
  justifyContent: "flex-start",
  gap: theme.spacing.md,
  width: "100%",
  minWidth: 0,
  padding: theme.spacing.lg,
  borderRadius: theme.radius.md,
  boxSizing: "border-box",
  backgroundColor: theme.color.bg.subtle,
  ...highContrastBoundary(theme),
}));

const ClickablePersonRow = styled.button(({ theme }) => ({
  display: "flex",
  alignItems: "center",
  justifyContent: "flex-start",
  gap: theme.spacing.md,
  width: "100%",
  minWidth: 0,
  padding: theme.spacing.lg,
  border: 0,
  borderRadius: theme.radius.md,
  boxSizing: "border-box",
  backgroundColor: theme.color.bg.subtle,
  ...highContrastBoundary(theme),
  cursor: "pointer",
  textAlign: "left",
  touchAction: "manipulation",

  "&:focus-visible": {
    outline: `2px solid ${theme.color.border.focused}`,
    outlineOffset: theme.spacing.xs,
  },

  "@media (hover: hover)": {
    "&:hover": {
      backgroundColor: theme.color.bg.surface,
    },
  },

  "&:active": {
    backgroundColor: theme.color.bg.surface,
  },
}));
