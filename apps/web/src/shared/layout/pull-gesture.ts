import type { Query } from "@tanstack/react-query";

/** 표시가 이만큼(px) 내려온 뒤 놓으면 새로고침한다. 받는 동안 표시도 이 자리에 머문다. */
export const PULL_THRESHOLD = 64;
const MAX_DISTANCE = 96;
/** 손가락이 움직인 거리보다 덜 내려와 당기는 느낌을 준다. */
const RESISTANCE = 0.5;
/** 이보다 적게 움직였으면 아직 방향을 정하지 않는다. */
const SLOP = 4;

/**
 * 당겨서 새로고침을 쓰는 목록·조회 화면. 여기 없는 화면(만들기·채팅방·인증 올리기·로그인·온보딩·설정·/admin 등)은
 * 동작하지 않는다. 입력 화면이 실수로 들어가지 않게 허용할 화면만 적는다.
 */
const REFRESHABLE_PATHS = [
  /^\/$/,
  /^\/challenges$/,
  /^\/chats$/,
  /^\/my$/,
  /^\/my\/(challenges|medals|points)$/,
  /^\/notifications$/,
  /^\/challenges\/(?!new$)[^/]+$/,
  /^\/challenges\/(?!new\/)[^/]+\/(records|results|manage\/certifications|manage\/requests)$/,
  /^\/challenges\/(?!new\/)[^/]+\/records\/[^/]+$/,
  /^\/challenges\/(?!new\/)[^/]+\/certifications\/(?!new$)[^/]+$/,
];

export const canPullToRefresh = (pathname: string) =>
  REFRESHABLE_PATHS.some((path) => path.test(pathname));

/** 처음 움직인 방향으로 당기기인지 정한다. 가로 스와이프와 위로 미는 스크롤은 건드리지 않는다. */
export const judgePull = (dx: number, dy: number): "undecided" | "pull" | "ignore" => {
  if (Math.abs(dx) < SLOP && Math.abs(dy) < SLOP) return "undecided";
  return dy > Math.abs(dx) ? "pull" : "ignore";
};

/** 손가락이 내려온 거리(px)를 표시가 내려올 거리로 바꾼다. */
export const pullDistance = (dy: number) => Math.min(MAX_DISTANCE, Math.max(0, dy * RESISTANCE));

/**
 * 다시 받을 쿼리인지. 계정 확인(useChatIdentity)은 화면 데이터가 아니고, 다시 확인하는 동안 채팅 목록이
 * 스켈레톤으로 바뀌며 목록 요청도 취소되므로 뺀다. 계정 확인에 실패한 상태면 다시 시도한다.
 */
export const isRefreshTarget = ({ queryKey, state }: Pick<Query, "queryKey" | "state">) =>
  !(queryKey[0] === "chat" && queryKey[1] === "identity" && state.status === "success");
