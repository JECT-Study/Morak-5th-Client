import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import rehypeRaw from "rehype-raw";
import rehypeSanitize from "rehype-sanitize";
import remarkGfm from "remark-gfm";

import content from "@/features/auth/terms-content.json";
import DocumentViewer from "@/shared/ui/document-viewer";

const titles = {
  service: "이용약관",
  privacy: "개인정보 수집 및 이용",
  "privacy-policy": "개인정보 처리방침",
  photos: "인증 사진 수집 및 이용",
  marketing: "광고 목적 개인정보 동의",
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
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw, rehypeSanitize]}
        components={{
          h2: ({ children }) => <h2 className="text-title-2 font-title mt-6 mb-3">{children}</h2>,
          h3: ({ children }) => <h3 className="text-title-1 font-title mt-5 mb-2">{children}</h3>,
          p: ({ children }) => <p className="my-3 whitespace-pre-wrap">{children}</p>,
          ul: ({ children }) => <ul className="my-3 list-disc space-y-1 pl-5">{children}</ul>,
          ol: ({ children }) => <ol className="my-3 list-decimal space-y-1 pl-5">{children}</ol>,
          blockquote: ({ children }) => (
            <blockquote className="border-line-subtle my-3 border-l-2 pl-3">{children}</blockquote>
          ),
          table: ({ children }) => (
            <div className="my-4 max-w-full overflow-x-auto">
              <table className="border-line-subtle w-full min-w-[480px] border-collapse border text-left">
                {children}
              </table>
            </div>
          ),
          th: ({ children }) => <th className="border-line-subtle border p-2">{children}</th>,
          td: ({ children }) => (
            <td className="border-line-subtle border p-2 align-top">{children}</td>
          ),
          a: ({ href, children }) => (
            <a
              href={
                href?.startsWith("/p/42e62a893ac5809385ffc953faf83e55")
                  ? "/terms/privacy-policy"
                  : href
              }
              className="text-fg-brand underline"
            >
              {children}
            </a>
          ),
        }}
      >
        {content[key]}
      </ReactMarkdown>
    </DocumentViewer>
  );
}
