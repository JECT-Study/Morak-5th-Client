import {
  PendingPointAmount,
  PointAmount,
  WoodAmount,
} from "@/features/settings/components/withdrawal-amount";
import WithdrawalForm from "@/features/settings/components/withdrawal-form";
import notice from "@/features/settings/withdrawal-notice.json";
import DocumentViewer from "@/shared/ui/document-viewer";
import MarkdownDocument from "@/shared/ui/markdown-document";

/** 안내 글의 자리표시와 실제 값. 글에서는 셋 다 굵은 글씨다. */
const AMOUNTS = new Map([
  ["{잔액}P", <PointAmount key="point" />],
  ["{사용 중 포인트}P", <PendingPointAmount key="pending" />],
  ["{장작 잔액}장작", <WoodAmount key="wood" />],
]);

export default function WithdrawalPage() {
  return (
    <DocumentViewer title="회원 탈퇴 안내">
      {/* 두 칸짜리 소멸 예정 표는 밀지 않아도 값이 보이게 최소 너비를 없앤다. */}
      <div className="[&_table:not(:has(th:nth-child(3)))]:min-w-0">
        <MarkdownDocument
          components={{
            strong: ({ children }) => AMOUNTS.get(String(children)) ?? <strong>{children}</strong>,
          }}
        >
          {notice.content}
        </MarkdownDocument>
      </div>
      <WithdrawalForm />
    </DocumentViewer>
  );
}
