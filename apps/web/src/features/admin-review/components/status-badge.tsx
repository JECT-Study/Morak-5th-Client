import { Badge } from "@/shared/ui/badge";
import { cn } from "@/shared/lib/utils";

import type { ReviewStatus } from "../types";
import { statusLabel } from "../utils";

/** 검수 상태별 색. 검수 중은 노랑(할 일), 승인은 초록, 거절은 빨강. */
const STATUS_STYLE: Record<ReviewStatus, string> = {
  PENDING: "bg-yellow-50 text-yellow-700",
  APPROVED: "bg-green-50 text-green-700",
  AUTO_APPROVED: "bg-green-50 text-green-700",
  REJECTED: "bg-red-50 text-red-700",
};

/** 검수 상태 표시(목록·상세·처리 이력 공통). */
export default function StatusBadge({ status }: { status: ReviewStatus }) {
  return (
    <Badge variant="neutral" className={cn(STATUS_STYLE[status])}>
      {statusLabel(status)}
    </Badge>
  );
}
