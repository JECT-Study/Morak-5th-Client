import { describe, expect, it } from "vitest";

import { normalizeInviteCode } from "../invite-code";
import { buildChallengeLink, buildInviteLink, buildShareContent } from "../share-link";

const origin = "https://app.morak.test";
const oneLinkUrl = "https://morak.onelink.me/AbCd";

describe("buildInviteLink", () => {
  it("OneLink가 없으면 웹 초대 주소를 준다", () => {
    expect(buildInviteLink("AB12CD", { origin })).toBe(`${origin}/invite/AB12CD`);
  });

  it("OneLink가 있으면 딥링크 값과 웹 대체 주소를 붙인다", () => {
    const url = new URL(buildInviteLink("AB12CD", { origin, oneLinkUrl }));
    expect(url.origin + url.pathname).toBe(oneLinkUrl);
    expect(url.searchParams.get("deep_link_value")).toBe("invite");
    expect(url.searchParams.get("deep_link_sub1")).toBe("AB12CD");
    expect(url.searchParams.get("af_web_dp")).toBe(`${origin}/invite/AB12CD`);
  });
});

describe("buildChallengeLink", () => {
  it("OneLink가 있으면 챌린지 ID를 딥링크 값으로 붙인다", () => {
    const url = new URL(buildChallengeLink(12, { origin, oneLinkUrl }));
    expect(url.searchParams.get("deep_link_value")).toBe("challenge");
    expect(url.searchParams.get("deep_link_sub1")).toBe("12");
    expect(url.searchParams.get("af_web_dp")).toBe(`${origin}/challenges/12`);
  });
});

describe("buildShareContent", () => {
  const publicChallenge = { id: 7, title: "아침 러닝", visibility: "PUBLIC" };
  const privateChallenge = { id: 8, title: "비밀 스터디", visibility: "PRIVATE" };

  it("코드를 알면 초대 링크와 코드를 함께 준다", () => {
    const content = buildShareContent(privateChallenge, "AB12CD", { origin });
    expect(content?.url).toBe(`${origin}/invite/AB12CD`);
    expect(content?.title).toContain("AB12CD");
  });

  it("코드를 모르는 공개 챌린지는 상세 링크를 준다", () => {
    expect(buildShareContent(publicChallenge, undefined, { origin })?.url).toBe(
      `${origin}/challenges/7`,
    );
  });

  it("코드를 모르는 비공개 챌린지는 공유할 수 없다", () => {
    expect(buildShareContent(privateChallenge, undefined, { origin })).toBeNull();
  });
});

describe("normalizeInviteCode", () => {
  it("공백을 없애고 대문자로 맞춘다", () => {
    expect(normalizeInviteCode(" ab12cd ")).toBe("AB12CD");
  });
});
