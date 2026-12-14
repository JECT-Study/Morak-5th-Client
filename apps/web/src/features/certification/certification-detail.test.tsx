import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { fetchCertificationDetail } from "./certification-detail-api";
import { CertificationDetailScreen } from "./components/certification-detail";
import type { CertificationDetail } from "./types";

const mocks = vi.hoisted(() => ({ detail: vi.fn(), record: vi.fn() }));
vi.mock("@/features/records/components/account-gate", () => ({
  AccountGate: ({ children }: { children: (id: number) => React.ReactNode }) => children(7),
}));
vi.mock("@/shared/layout/app-header", () => ({
  default: ({ title }: { title: string }) => <h1>{title}</h1>,
}));
vi.mock("./use-certification-detail", () => ({ useCertificationDetail: mocks.detail }));
vi.mock("./use-my-certification-record", () => ({ useMyCertificationRecord: mocks.record }));

const detail: CertificationDetail = {
  certificationId: 42,
  userId: 7,
  nickname: null,
  profileImageUrl: null,
  role: "MEMBER",
  certDate: "2026-10-26",
  status: "PENDING",
  submittedAt: "2026-10-25T20:58:00Z",
  imageUrl: null,
  mine: true,
  judgedAt: null,
  judge: null,
  rejectReason: null,
};
const renderDetail = (data: CertificationDetail) => {
  mocks.detail.mockReturnValue({ data, isPending: false, isError: false });
  return renderToStaticMarkup(<CertificationDetailScreen challengeId="12" certificationId="42" />);
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("인증 상세 계약", () => {
  it("계정과 인코딩한 ID를 BFF로 전달하고 403과 404를 보존한다", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ success: true, data: detail })))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: false, error: { code: "FORBIDDEN", message: "권한 없음" } }),
          { status: 403 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: false,
            error: { code: "CERTIFICATION_NOT_FOUND", message: "없음" },
          }),
          { status: 404 },
        ),
      );
    vi.stubGlobal("fetch", fetchMock);
    await fetchCertificationDetail(7, "12/3", "42");
    expect(fetchMock.mock.calls[0][0]).toBe("/api/challenges/12%2F3/certifications/42");
    expect(fetchMock.mock.calls[0][1].headers).toEqual({ "x-morak-user-id": "7" });
    await expect(fetchCertificationDetail(7, "12", "42")).rejects.toMatchObject({ status: 403 });
    await expect(fetchCertificationDetail(7, "12", "42")).rejects.toMatchObject({ status: 404 });
  });

  it("검수 중과 자동 승인을 null 판정자와 함께 표시한다", () => {
    const pending = renderDetail(detail);
    expect(pending).toContain("검수 중");
    expect(pending).toContain("내일 판정 예정이에요.");
    const html = renderDetail({
      ...detail,
      status: "AUTO_APPROVED",
      judgedAt: "2026-10-27T03:00:00Z",
    });
    expect(html).toContain("성공");
    expect(html).not.toContain("운영진");
    expect(html).not.toContain("내일 판정 예정이에요.");
  });

  it("운영진의 닉네임을 노출하지 않고 거절 사유를 표시한다", () => {
    const html = renderDetail({
      ...detail,
      status: "REJECTED",
      judgedAt: "2026-10-27T03:00:00Z",
      judge: { role: "ADMIN", userId: 10, nickname: "비공개 닉네임" },
      rejectReason: "사진이 달라요",
    });
    expect(html).toContain("운영진");
    expect(html).not.toContain("비공개 닉네임");
    expect(html).toContain("사진이 달라요");
    expect(html).toContain("text-center");
    expect(html).not.toContain("내일 판정 예정이에요.");
  });

  it("미제출 날짜는 ID 없이 기록에서 확인하고 상세 조회를 호출하지 않는다", () => {
    mocks.record.mockReturnValue({
      isPending: false,
      isError: false,
      data: { days: [{ certDate: "2026-10-25", status: "NOT_SUBMITTED", certificationId: null }] },
    });
    const html = renderToStaticMarkup(
      <CertificationDetailScreen challengeId="12" date="2026-10-25" />,
    );
    expect(html).toContain("실패 · 미제출");
    expect(html).not.toContain("내일 판정 예정이에요.");
    expect(html).not.toContain("제출 10/");
    expect(html).not.toContain("<img");
    expect(mocks.detail).not.toHaveBeenCalled();
  });
});
