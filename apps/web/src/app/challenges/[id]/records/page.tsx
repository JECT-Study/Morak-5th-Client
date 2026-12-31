import AppHeader from "@/shared/layout/app-header";
import MyCertificationRecordScreen from "@/features/certification/components/my-certification-record";

export default function ChallengeRecordsPage() {
  return (
    <>
      <AppHeader nested borderless title="내 인증 기록" />
      <MyCertificationRecordScreen />
    </>
  );
}
