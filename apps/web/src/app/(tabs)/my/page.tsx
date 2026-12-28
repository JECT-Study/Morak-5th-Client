import Link from "next/link";

import AppHeader from "@/shared/layout/app-header";
import HeaderPoint from "@/features/point/components/header-point";
import MySummary from "@/features/point/components/my-summary";
import { IconButton } from "@/shared/ui/icon-button";
import { SettingIcon } from "@/shared/ui/icons";

export default function MyPage() {
  return (
    <>
      <AppHeader
        title="마이페이지"
        suffixAction={
          <>
            <HeaderPoint />
            <IconButton asChild aria-label="설정">
              <Link href="/settings">
                <SettingIcon aria-hidden />
              </Link>
            </IconButton>
          </>
        }
      />
      <div className="bg-background-primary flex flex-1 flex-col">
        <MySummary />
      </div>
    </>
  );
}
