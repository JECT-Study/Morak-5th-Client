import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";

import SettingsMenu from "../components/settings-menu";

vi.mock("@/features/auth/use-my-info", () => ({
  useMyInfo: () => ({ data: { marketingAgreed: true }, isPending: false }),
}));
vi.mock("../use-account", () => ({
  useLogout: () => ({ logout: vi.fn(), isPending: false, errorMessage: null }),
  useMarketingAgreement: () => ({ update: vi.fn(), isPending: false, errorMessage: null }),
}));

it("설정 메뉴를 시안 순서로 연결하고 지원하지 않는 메뉴는 넣지 않는다", () => {
  const html = renderToStaticMarkup(<SettingsMenu />);
  const links = [...html.matchAll(/<a[^>]*href="([^"]+)"[^>]*>([^<]+)/g)].map((m) => [m[1], m[2]]);
  expect(links).toEqual([
    ["/terms/marketing-push", "보기"],
    ["/terms/service", "이용약관"],
    ["/terms/privacy-policy", "개인정보처리방침"],
    ["/terms/profile-intro", "한 줄 소개 및 관련 링크 정보 처리 안내"],
    ["/terms/profile-photo", "프로필 사진 처리 안내"],
    ["/settings/withdrawal", "회원 탈퇴"],
  ]);
  // "보기"가 label 안에 있으면 눌렀을 때 스위치까지 바뀐다.
  expect(html).toMatch(
    /<label[^>]*>이벤트·혜택 알림 받기<\/label><a[^>]*aria-label="이벤트·혜택 알림 받기 보기"/,
  );
});
