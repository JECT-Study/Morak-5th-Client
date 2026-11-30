import { Badge } from "@/shared/ui/badge";

/** 검수 마감이 지난 미검수 인증에 붙이는 표시. 자동 승인되지 않으므로 운영진이 처리해야 한다. */
export default function OverdueBadge() {
  return (
    <Badge variant="neutral" size="sm" className="bg-surface-danger-subtle text-danger ml-2">
      마감 지남
    </Badge>
  );
}
