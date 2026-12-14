"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/admin", label: "인증 검수" },
  { href: "/admin/challenges", label: "챌린지 관리" },
];

/** 어드민 상단 메뉴. 검수 상세(/admin/{id})도 "인증 검수"에 속한다. */
export default function AdminNav() {
  const pathname = usePathname();
  const onChallenges = pathname.startsWith("/admin/challenges");

  return (
    <nav aria-label="어드민 메뉴" className="ml-auto flex gap-4">
      {ITEMS.map(({ href, label }) => {
        const current = (href === "/admin/challenges") === onChallenges;
        return (
          <Link
            key={href}
            href={href}
            aria-current={current ? "page" : undefined}
            className={`text-body-md ${
              current ? "font-body-strong text-fg-primary" : "font-body-normal text-fg-tertiary"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
