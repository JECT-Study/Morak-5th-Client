import Link from "next/link";
import ReactMarkdown, { type Components } from "react-markdown";
import rehypeRaw from "rehype-raw";
import rehypeSanitize from "rehype-sanitize";
import remarkGfm from "remark-gfm";

/** 약관·안내 글 본문. 표는 안에서만 옆으로 밀린다. components로 일부 요소의 모양을 바꿀 수 있다. */
export default function MarkdownDocument({
  children,
  components,
}: {
  children: string;
  components?: Components;
}) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      rehypePlugins={[rehypeRaw, rehypeSanitize]}
      components={{
        // 화면 제목(h1)은 헤더가 맡으므로 글의 제목은 h2로 둔다.
        h1: ({ children }) => <h2 className="text-title-3 font-title mb-3">{children}</h2>,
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
        a: ({ href, children }) =>
          // 원문 안의 Notion 처리방침 링크는 앱 안 이동으로 열어 헤더 뒤로가기가 원문으로 돌아오게 한다.
          href?.startsWith("/p/42e62a893ac5809385ffc953faf83e55") ? (
            <Link href="/terms/privacy-policy" className="text-fg-brand underline">
              {children}
            </Link>
          ) : (
            <a href={href} className="text-fg-brand underline">
              {children}
            </a>
          ),
        ...components,
      }}
    >
      {children}
    </ReactMarkdown>
  );
}
