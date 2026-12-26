import { useEffect, useRef, type ReactElement } from "react";

import { ANALYTICS_EVENT, trackEvent } from "@/api/core";
import {
  PageLayout,
  Tabs,
  TopNavigation,
  type TopNavigationIconButtonProps,
} from "@/components";

import { ApplicantFormSheet } from "./components/ApplicantFormSheet";
import { ApplicantsPanel } from "./components/ApplicantsPanel";
import { DetailPanel } from "./components/DetailPanel";
import { EventDetailCta } from "./components/EventDetailCta";
import { EventHero } from "./components/EventHero";
import { ManagementMenuSheet } from "./components/ManagementMenuSheet";
import { MatchingPanel } from "./components/MatchingPanel";
import { OrganizerGroupSheet } from "./components/OrganizerGroupSheet";
import { PageState } from "./components/PanelState";
import { RestrictedAccessSheet } from "./components/RestrictedAccessSheet";
import { TrainingSafetyPermissionSheet } from "./components/TrainingSafetyPermissionSheet";
import { EVENT_DETAIL_TABS } from "./constants";
import { useEventApplicants } from "./hooks/useEventApplicants";
import { useEventDetailPage } from "./hooks/useEventDetailPage";
import { useEventMatchingStatus } from "./hooks/useEventMatchingStatus";
import { useNavigate } from "react-router-dom";

export const EventDetailPage = (): ReactElement => {
  const navigate = useNavigate();
  const {
    activeTab,
    canAccessProtectedTabs,
    canExtractAttendanceList,
    canViewApplicantForm,
    permissions,
    canOpenManagementSheet,
    closeManagementSheet,
    closeOrganizerGroupSheet,
    closeRestrictedSheet,
    closeTrainingSafetySheet,
    event,
    eventId,
    handleApply,
    handleBack,
    handleCopyLink,
    handleKakaoShare,
    handleLogin,
    handleTabSelectionChange,
    handleTrainingSafetyAgreement,
    isApprovalPending,
    isApplyPermissionChecking,
    isAuthenticated,
    isOrganizer,
    isManagementSheetOpen,
    isOrganizerGroupSheetOpen,
    isRestrictedSheetOpen,
    isTrainingSafetyAgreementPending,
    isTrainingSafetySheetOpen,
    isValidEventId,
    openManagementSheet,
    openRestrictedSheet,
    organizerApplyGroup,
    organizerGroupAction,
    showOperationsInMenu,
    viewerUserType,
  } = useEventDetailPage();
  const trackedEventDetailIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isValidEventId || trackedEventDetailIdRef.current === eventId) {
      return;
    }

    trackedEventDetailIdRef.current = eventId;
    trackEvent(ANALYTICS_EVENT.EVENT_DETAIL_VIEWED, {
      eventCategory: event.eventCategory,
      eventId,
      eventType: event.eventType,
      isPrivate: event.isPrivate,
      recruitStatus: event.recruitStatus,
      viewerRelation:
        event.viewer === null
          ? "guest"
          : event.viewer.isOrganizer
            ? "organizer"
            : event.viewer.isApplied
              ? "applicant"
              : "member",
    });
  }, [event, eventId, isValidEventId]);

  const matchingStatus = useEventMatchingStatus({
    eventId,
    enabled:
      isValidEventId && canAccessProtectedTabs && activeTab === "matching",
  });
  const {
    applicantFormQuery,
    applicantsQuery,
    closeApplicantForm,
    openApplicantForm,
    selectedApplicantId,
  } = useEventApplicants({
    activeTab,
    canViewApplicantForm,
    canViewApplicants: canAccessProtectedTabs,
    eventId,
  });
  const handleApplicantClick = (applicantId: string) => {
    trackEvent(ANALYTICS_EVENT.APPLICANT_ROW_CLICKED, { eventId, applicantId });
    openApplicantForm(applicantId);
  };
  const navigationLeftAction: TopNavigationIconButtonProps = {
    icon: "chevron-left-lined",
    ariaLabel: "뒤로가기",
    onClick: handleBack,
  };
  const navigationRightActions: TopNavigationIconButtonProps[] = [
    {
      icon: "home-lined",
      ariaLabel: "홈으로 이동",
      onClick: () => navigate("/"),
    },
    {
      icon: "share-lined",
      ariaLabel: "카카오톡 공유하기 새창 열림",
      onClick: handleKakaoShare,
    },
    ...(canOpenManagementSheet
      ? [
          {
            icon: "more-vertical-lined",
            ariaLabel: "이벤트 관리 메뉴",
            "aria-haspopup": "dialog",
            onClick: openManagementSheet,
          } satisfies TopNavigationIconButtonProps,
        ]
      : []),
  ];

  if (!isValidEventId) {
    return (
      <PageLayout
        background="bg.brand-event"
        gradient="gradient.bg.brand-event"
      >
        <TopNavigation
          aria-label="이벤트 상세 상단 메뉴"
          left={navigationLeftAction}
          right={navigationRightActions}
        />
        <PageState>이벤트 주소가 올바르지 않습니다.</PageState>
      </PageLayout>
    );
  }

  return (
    <PageLayout background="bg.brand-event" gradient="gradient.bg.brand-event">
      <TopNavigation
        aria-label="이벤트 상세 상단 메뉴"
        left={navigationLeftAction}
        right={navigationRightActions}
      />
      <EventHero event={event} />

      <Tabs
        selectedKey={activeTab}
        onSelectionChange={handleTabSelectionChange}
      >
        <Tabs.List aria-label="이벤트 상세 정보">
          {EVENT_DETAIL_TABS.map((tab) => (
            <Tabs.Tab key={tab.id} id={tab.id}>
              {tab.label}
            </Tabs.Tab>
          ))}
        </Tabs.List>
        <Tabs.Panels>
          <Tabs.Panel id="detail">
            <DetailPanel
              canShowComments={canAccessProtectedTabs}
              event={event}
              onCopyLink={handleCopyLink}
              onKakaoShare={handleKakaoShare}
            />
          </Tabs.Panel>
          <Tabs.Panel id="applicants">
            <ApplicantsPanel
              data={applicantsQuery.data}
              error={applicantsQuery.error}
              eventCategory={event.eventCategory}
              eventType={event.eventType}
              isError={applicantsQuery.isError}
              isPending={applicantsQuery.isPending}
              onApplicantClick={
                canViewApplicantForm ? handleApplicantClick : undefined
              }
            />
          </Tabs.Panel>
          <Tabs.Panel id="matching">
            <MatchingPanel
              data={matchingStatus.data}
              error={matchingStatus.error}
              eventCategory={event.eventCategory}
              eventType={event.eventType}
              isError={matchingStatus.isError}
              isPending={matchingStatus.isPending}
              showMyPartnerSummary={event.viewer?.isApplied === true}
            />
          </Tabs.Panel>
        </Tabs.Panels>
      </Tabs>

      <EventDetailCta
        canAccessProtectedTabs={canAccessProtectedTabs}
        event={event}
        isApplyPermissionChecking={isApplyPermissionChecking}
        isEventOrganizer={isOrganizer}
        onApply={handleApply}
        onRestrictedAccess={openRestrictedSheet}
      />

      <RestrictedAccessSheet
        isApprovalPending={isApprovalPending}
        isAuthenticated={isAuthenticated}
        open={isRestrictedSheetOpen}
        onClose={closeRestrictedSheet}
        onLogin={handleLogin}
      />
      <ManagementMenuSheet
        canExtractAttendanceList={canExtractAttendanceList}
        permissions={permissions}
        eventDate={event.schedule.date}
        eventId={eventId}
        eventName={event.name}
        open={canOpenManagementSheet && isManagementSheetOpen}
        organizerGroupAction={organizerGroupAction}
        recruitStatus={event.recruitStatus}
        showOperationActions={showOperationsInMenu}
        onClose={closeManagementSheet}
      />
      {organizerGroupAction && viewerUserType ? (
        <OrganizerGroupSheet
          currentGroup={organizerApplyGroup}
          eventCategory={event.eventCategory}
          eventId={eventId}
          eventType={event.eventType}
          open={isOrganizerGroupSheetOpen}
          userType={viewerUserType}
          onClose={closeOrganizerGroupSheet}
        />
      ) : null}
      <TrainingSafetyPermissionSheet
        isSubmitting={isTrainingSafetyAgreementPending}
        open={isTrainingSafetySheetOpen}
        onAgree={handleTrainingSafetyAgreement}
        onClose={closeTrainingSafetySheet}
      />
      <ApplicantFormSheet
        data={applicantFormQuery.data}
        error={applicantFormQuery.error}
        eventCategory={event.eventCategory}
        eventType={event.eventType}
        isError={applicantFormQuery.isError}
        isPending={applicantFormQuery.isPending || applicantFormQuery.isFetching}
        open={selectedApplicantId !== null}
        onClose={closeApplicantForm}
      />
    </PageLayout>
  );
};
