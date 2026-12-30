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
    ["/terms/service", "이용약관"],
    ["/terms/privacy-policy", "개인정보처리방침"],
    ["/settings/withdrawal", "회원 탈퇴"],
  ]);
});
