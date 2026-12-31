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
            {/* 시안의 헤더 오른쪽 여백 4. 좁은 화면에서는 제목이 잘리지 않게 없앤다. */}
            <IconButton asChild aria-label="설정" className="mr-1 max-[350px]:mr-0">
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
