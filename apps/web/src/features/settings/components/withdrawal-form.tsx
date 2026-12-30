"use client";

import { useState } from "react";

import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";

import { useWithdraw } from "../use-account";

/**
 * 회원 탈퇴 최종 확인(위키 6.10). 안내 글(withdrawal-notice.json) 끝에 둔다.
 * 안내를 확인했다는 체크를 해야 탈퇴 버튼이 켜진다.
 */
export default function WithdrawalForm() {
  const [confirmed, setConfirmed] = useState(false);
  const { withdraw, isPending, errorMessage } = useWithdraw();

  return (
    <div className="mt-8 flex flex-col gap-3">
      <div className="flex">
        <Checkbox
          label="안내를 모두 확인했어요"
          checked={confirmed}
          onCheckedChange={(checked) => setConfirmed(checked === true)}
        />
      </div>
      {errorMessage && (
        <p role="alert" className="text-label-sm text-danger">
          {errorMessage}
        </p>
      )}
      <Button fullWidth disabled={!confirmed || isPending} onClick={withdraw}>
        탈퇴하기
      </Button>
    </div>
  );
}
