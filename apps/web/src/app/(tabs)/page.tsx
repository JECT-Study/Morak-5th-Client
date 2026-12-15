import InviteCodeButton from "@/features/challenge/components/invite-code-button";
import MyChallengesSection from "@/features/challenge/components/my-challenges-section";
import NotificationBell from "@/features/notification/components/notification-bell";
import SignupPointNotice from "@/features/onboarding/components/signup-point-notice";
import AppHeader from "@/shared/layout/app-header";
import { Logo } from "@/shared/ui/logo";

export default function MyChallengesPage() {
  return (
    <>
      <SignupPointNotice />
      <AppHeader
        title={<Logo className="block" />}
        suffixAction={
          <div className="flex">
            <InviteCodeButton />
            <NotificationBell />
          </div>
        }
      />
      <main className="bg-background-primary flex flex-1 flex-col gap-3 pt-3 pb-5">
        <MyChallengesSection />
      </main>
    </>
  );
}
