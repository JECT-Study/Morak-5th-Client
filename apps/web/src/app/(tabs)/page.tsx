import Link from "next/link";

import MyChallengesSection from "@/features/challenge/components/my-challenges-section";
import NotificationBell from "@/features/notification/components/notification-bell";
import SignupPointNotice from "@/features/onboarding/components/signup-point-notice";
import AppHeader from "@/shared/layout/app-header";
import { IconButton } from "@/shared/ui/icon-button";
import { TicketIcon } from "@/shared/ui/icons";
import { Logo } from "@/shared/ui/logo";

export default function MyChallengesPage() {
  return (
    <>
      <SignupPointNotice />
      <AppHeader
        title={<Logo className="block" />}
        suffixAction={
          <div className="flex">
            <IconButton asChild aria-label="초대 코드 입력">
              <Link href="/invite">
                <TicketIcon aria-hidden />
              </Link>
            </IconButton>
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
