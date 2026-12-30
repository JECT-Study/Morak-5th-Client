import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import TermsDocument, { generateStaticParams } from "@/app/terms/[document]/page";
import { isProtectedPath } from "@/shared/navigation/protected-paths";

import TermsSheet from "../components/terms-sheet";
import { NONE_AGREED, saveTermsDraft, takeTermsDraft } from "../terms-draft";

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
  useRouter: () => ({ back: vi.fn(), replace: vi.fn(), push: vi.fn() }),
}));
vi.mock("@/shared/ui/bottom-sheet", () => ({
  default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock("../use-agree-terms", () => ({
  useAgreeTerms: () => ({ agree: vi.fn(), isPending: false, errorMessage: null }),
}));
vi.mock("@/features/settings/use-account", () => ({
  useLogout: () => ({ logout: vi.fn(), isPending: false }),
}));

const memoryStorage = () => {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
  };
};

const checkedLabels = (html: string) =>
  [...html.matchAll(/aria-checked="true"[^>]*>.*?<span[^>]*>([^<]+)<\/span>/g)].map((m) => m[1]);

describe("약관 보기 후 동의 유지", () => {
  beforeEach(() => {
    vi.stubGlobal("window", {});
    vi.stubGlobal("sessionStorage", memoryStorage());
  });
  afterEach(() => vi.unstubAllGlobals());

  it("보기 링크는 네 문서로 앱 안 이동한다", () => {
    const html = renderToStaticMarkup(<TermsSheet />);
    const links = [...html.matchAll(/<a[^>]*href="([^"]+)"[^>]*>보기<\/a>/g)].map((m) => m[1]);
    expect(links).toEqual([
      "/terms/service",
      "/terms/privacy",
      "/terms/photos",
      "/terms/marketing-privacy",
    ]);
  });

  it("원문으로 가기 전 저장한 선택으로 시트를 다시 그린다", () => {
    saveTermsDraft({ ...NONE_AGREED, age14OrOlder: true, marketingAgreed: true });
    const html = renderToStaticMarkup(<TermsSheet />);
    expect(checkedLabels(html)).toEqual([
      "[필수] 만 14세 이상이에요",
      "[선택] 광고 목적 개인정보 수집 및 동의",
    ]);
    // 한 번 되살리면 지워져 다음 방문은 처음부터 시작한다.
    expect(checkedLabels(renderToStaticMarkup(<TermsSheet />))).toEqual([]);
  });

  it("필수 동의가 모두 없으면 선택완료를 누를 수 없다", () => {
    saveTermsDraft({ ...NONE_AGREED, age14OrOlder: true, serviceTermsAgreed: true });
    expect(renderToStaticMarkup(<TermsSheet />)).toMatch(/<button[^>]*disabled=""[^>]*>선택완료/);
  });

  it("형식이 맞지 않는 저장값은 버리고 약관 키만 되살린다", () => {
    sessionStorage.setItem("morak:terms-view-draft", "{");
    expect(takeTermsDraft()).toBeNull();
    sessionStorage.setItem("morak:terms-view-draft", JSON.stringify({ age14OrOlder: true }));
    expect(takeTermsDraft()).toBeNull();
    saveTermsDraft({ ...NONE_AGREED, extra: true } as typeof NONE_AGREED);
    expect(takeTermsDraft()).toEqual(NONE_AGREED);
  });
});

describe("약관 원문 화면", () => {
  const render = async (document: string) =>
    renderToStaticMarkup(
      await TermsDocument({
        params: Promise.resolve({ document }),
        searchParams: Promise.resolve({}),
      }),
    );

  it("시트·원문 링크·설정으로 들어가는 여덟 문서만 만든다", () => {
    expect(generateStaticParams().map(({ document }) => document)).toEqual([
      "service",
      "privacy",
      "privacy-policy",
      "photos",
      "profile-intro",
      "profile-photo",
      "marketing-push",
      "marketing-privacy",
    ]);
  });

  it("로그인 없이 열 수 있다", () => {
    for (const { document } of generateStaticParams()) {
      expect(isProtectedPath(`/terms/${document}`)).toBe(false);
    }
  });

  it("개인정보 안내의 처리방침 링크를 앱 안 경로로 바꾼다", async () => {
    expect(await render("privacy")).toMatch(/href="\/terms\/privacy-policy"/);
  });

  it("광고 목적 개인정보 동의 글의 이메일을 링크로 만든다", async () => {
    expect(await render("marketing-privacy")).toMatch(/href="mailto:pck751119@gmail\.com"/);
  });

  it("없는 문서는 404다", async () => {
    await expect(render("marketing")).rejects.toThrow("NOT_FOUND");
    await expect(render("unknown")).rejects.toThrow("NOT_FOUND");
  });
});
