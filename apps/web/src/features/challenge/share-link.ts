/**
 * 챌린지 공유 링크(위키 D-50: AppsFlyer OneLink).
 * 받은 사람이 링크를 누르면 앱이 있으면 앱의 초대 화면(/invite/{코드})으로, 없으면 스토어로,
 * PC 등에서는 af_web_dp(웹 주소)로 간다. 파라미터 규약은 앱의 deeplink.ts와 같아야 한다.
 * - deep_link_value=invite,    deep_link_sub1={초대 코드}
 * - deep_link_value=challenge, deep_link_sub1={챌린지 ID}
 * NEXT_PUBLIC_ONELINK_URL(템플릿 ID까지, 예: https://morak.onelink.me/AbCd)이 없으면 웹 주소로 공유한다.
 */
const ONELINK_URL = process.env.NEXT_PUBLIC_ONELINK_URL || undefined;

type LinkOptions = {
  /** 웹 주소의 origin. 기본은 지금 열린 주소다. */
  origin?: string;
  /** OneLink 기본 주소. 기본은 환경변수다. */
  oneLinkUrl?: string;
};

const resolve = ({ origin, oneLinkUrl }: LinkOptions = {}) => ({
  origin: origin ?? window.location.origin,
  oneLinkUrl: oneLinkUrl ?? ONELINK_URL,
});

const toOneLink = (base: string | undefined, params: Record<string, string>, webUrl: string) => {
  if (!base) return webUrl;
  const url = new URL(base);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  // 앱을 쓸 수 없는 환경(PC 등)에서 열릴 웹 주소
  url.searchParams.set("af_web_dp", webUrl);
  return url.toString();
};

/** 초대 링크. 누르면 앱의 /invite/{코드}로 이어진다. */
export const buildInviteLink = (code: string, options?: LinkOptions) => {
  const { origin, oneLinkUrl } = resolve(options);
  return toOneLink(
    oneLinkUrl,
    { deep_link_value: "invite", deep_link_sub1: code },
    `${origin}/invite/${encodeURIComponent(code)}`,
  );
};

/** 챌린지 상세 링크(공개 챌린지용). 누르면 앱의 /challenges/{id}로 이어진다. */
export const buildChallengeLink = (id: number | string, options?: LinkOptions) => {
  const { origin, oneLinkUrl } = resolve(options);
  return toOneLink(
    oneLinkUrl,
    { deep_link_value: "challenge", deep_link_sub1: String(id) },
    `${origin}/challenges/${id}`,
  );
};

type ShareTarget = { id: number | string; title: string; visibility: string };

/**
 * 공유 창에 넘길 링크와 문구. 초대 코드를 알면 초대 링크와 코드를 함께 보낸다(코드만 입력해도 들어올 수 있게).
 * 코드를 모르는 비공개 챌린지는 링크로 들어올 방법이 없어서 null이다(공유하기를 막는다).
 * TODO: 방장이 코드를 다시 읽는 방법이 BE와 정해지면, 코드를 모르는 방장도 공유할 수 있게 한다.
 */
export const buildShareContent = (
  challenge: ShareTarget,
  code: string | undefined,
  options?: LinkOptions,
): { url: string; title: string } | null => {
  if (code) {
    return {
      url: buildInviteLink(code, options),
      title: `'${challenge.title}' 챌린지에 초대해요. 초대 코드: ${code}`,
    };
  }
  if (challenge.visibility === "PRIVATE") return null;
  return {
    url: buildChallengeLink(challenge.id, options),
    title: `'${challenge.title}' 챌린지에 함께해요`,
  };
};
