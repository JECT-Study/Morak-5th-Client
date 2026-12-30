import { notFound } from "next/navigation";

import content from "@/features/auth/terms-content.json";
import DocumentViewer from "@/shared/ui/document-viewer";
import MarkdownDocument from "@/shared/ui/markdown-document";

const titles = {
  service: "이용약관",
  privacy: "개인정보 수집 및 이용",
  "privacy-policy": "개인정보처리방침",
  photos: "인증 사진 수집 및 이용",
  "profile-intro": "한 줄 소개 및 관련 링크 정보 처리 안내",
  "profile-photo": "프로필 사진 처리 안내",
  "marketing-push": "이벤트 및 혜택 광고 알림 받기",
  "marketing-privacy": "광고 목적 개인정보 수집 및 이용 동의",
} as const;

export function generateStaticParams() {
  return Object.keys(titles).map((document) => ({ document }));
}

export default async function TermsDocument({ params }: PageProps<"/terms/[document]">) {
  const { document } = await params;
  if (!Object.hasOwn(titles, document)) notFound();
  const key = document as keyof typeof titles;
  return (
    <DocumentViewer title={titles[key]}>
      <MarkdownDocument>{content[key]}</MarkdownDocument>
    </DocumentViewer>
  );
}
