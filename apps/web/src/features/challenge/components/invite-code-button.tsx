"use client";

import { useState } from "react";

import { IconButton } from "@/shared/ui/icon-button";
import { TicketIcon } from "@/shared/ui/icons";

import InviteCodeDialog from "./invite-code-dialog";

/** 홈 우상단 티켓 아이콘. 누르면 초대 코드 입력 모달을 띄운다(Figma 7057:27652). */
export default function InviteCodeButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <IconButton aria-label="초대 코드 입력" onClick={() => setOpen(true)}>
        <TicketIcon aria-hidden />
      </IconButton>
      <InviteCodeDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
