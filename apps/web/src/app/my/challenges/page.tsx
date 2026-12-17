import ArchivedChallenges from "@/features/challenge/components/archived-challenges";
import AppHeader from "@/shared/layout/app-header";

export default function ArchivedChallengesPage() {
  return (
    <>
      <AppHeader nested title="챌린지 기록" backHref="/my" />
      <ArchivedChallenges />
    </>
  );
}
