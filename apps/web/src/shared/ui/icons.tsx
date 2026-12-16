import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

// Vuesax Icons (MIT), iconsax-react의 bold 경로.
export function PersonBoldIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM12 14.5c-5.01 0-9.09 3.36-9.09 7.5 0 .28.22.5.5.5h17.18c.28 0 .5-.22.5-.5 0-4.14-4.08-7.5-9.09-7.5Z" />
    </svg>
  );
}

export function ClockBoldIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M12 2C6.49 2 2 6.49 2 12s4.49 10 10 10 10-4.49 10-10S17.51 2 12 2Zm4.35 13.57a.746.746 0 0 1-1.03.26l-3.1-1.85c-.77-.46-1.34-1.47-1.34-2.36v-4.1c0-.41.34-.75.75-.75s.75.34.75.75v4.1c0 .36.3.89.61 1.07l3.1 1.85c.36.21.48.67.26 1.03Z" />
    </svg>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" {...props}>
      <path
        d="M8 17L17 8"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M8 8L17 17"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Figma icon/arrow-right(vuesax linear) 24px. 색은 currentColor로 받는다. */
export function ArrowRightIcon(props: IconProps) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" {...props}>
      <path
        d="M8.91 19.92L15.43 13.4C16.2 12.63 16.2 11.37 15.43 10.6L8.91 4.08"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeMiterlimit="10"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Figma icon/arrow-down(vuesax linear) 16px. 색은 currentColor로 받는다. */
export function ArrowDownIcon(props: IconProps) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" {...props}>
      <path
        d="M13.28 5.96667L8.93333 10.3133C8.42 10.8267 7.58 10.8267 7.06667 10.3133L2.72 5.96667"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeMiterlimit="10"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ImagePlaceholderIcon(props: IconProps) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" {...props}>
      <path
        d="M14.68 11.2133L12.5933 6.33333C12.2133 5.44 11.6467 4.93333 11 4.9C10.36 4.86667 9.74 5.31333 9.26667 6.16667L8 8.44C7.73333 8.92 7.35333 9.20667 6.94 9.24C6.52 9.28 6.1 9.06 5.76 8.62667L5.61333 8.44C5.14 7.84667 4.55333 7.56 3.95333 7.62C3.35333 7.68 2.84 8.09333 2.5 8.76667L1.34667 11.0667C0.933333 11.9 0.973333 12.8667 1.46 13.6533C1.94667 14.44 2.79333 14.9133 3.72 14.9133H12.2267C13.12 14.9133 13.9533 14.4667 14.4467 13.72C14.9533 12.9733 15.0333 12.0333 14.68 11.2133Z"
        fill="currentColor"
      />
      <path
        d="M4.64667 5.58667C5.89115 5.58667 6.9 4.57781 6.9 3.33333C6.9 2.08885 5.89115 1.08 4.64667 1.08C3.40218 1.08 2.39333 2.08885 2.39333 3.33333C2.39333 4.57781 3.40218 5.58667 4.64667 5.58667Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** Figma icon/lock(vuesax linear, 열쇠구멍 없음) 14px. 색은 currentColor로 받는다. */
export function LockIcon(props: IconProps) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" {...props}>
      <path
        d="M3.5 5.83329V4.66663C3.5 2.73579 4.08333 1.16663 7 1.16663C9.91667 1.16663 10.5 2.73579 10.5 4.66663V5.83329"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9.9165 12.8334H4.08317C1.74984 12.8334 1.1665 12.25 1.1665 9.91671V8.75004C1.1665 6.41671 1.74984 5.83337 4.08317 5.83337H9.9165C12.2498 5.83337 12.8332 6.41671 12.8332 8.75004V9.91671C12.8332 12.25 12.2498 12.8334 9.9165 12.8334Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Figma icon/unlock(vuesax linear, 고리 오른쪽이 열린 자물쇠) 14px. 색은 currentColor로 받는다. */
export function UnlockIcon(props: IconProps) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" {...props}>
      <path
        d="M9.9165 12.8334H4.08317C1.74984 12.8334 1.1665 12.25 1.1665 9.91671V8.75004C1.1665 6.41671 1.74984 5.83337 4.08317 5.83337H9.9165C12.2498 5.83337 12.8332 6.41671 12.8332 8.75004V9.91671C12.8332 12.25 12.2498 12.8334 9.9165 12.8334Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M3.5 5.83329V4.66663C3.5 2.73579 4.08333 1.16663 7 1.16663C9.625 1.16663 10.5 2.33329 10.5 4.08329"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Figma icon/add(vuesax linear) 24px. 색은 currentColor로 받는다. */
export function AddIcon(props: IconProps) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" {...props}>
      <path
        d="M6 12H18M12 18V6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Figma icon/calendar(vuesax linear) 18px. 색은 currentColor로 받는다. */
export function CalendarIcon(props: IconProps) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" {...props}>
      <path
        d="M6 1.5V3.75M12 1.5V3.75M2.625 6.8175H15.375M15.75 6.375V12.75C15.75 15 14.625 16.5 12 16.5H6C3.375 16.5 2.25 15 2.25 12.75V6.375C2.25 4.125 3.375 2.625 6 2.625H12C14.625 2.625 15.75 4.125 15.75 6.375Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeMiterlimit="10"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M11.771 10.275H11.7778M11.771 12.525H11.7778M8.99661 10.275H9.00335M8.99661 12.525H9.00335M6.22073 10.275H6.22747M6.22073 12.525H6.22747"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Figma icon/copy(vuesax linear) 24px. 색은 currentColor로 받는다. */
export function CopyIcon(props: IconProps) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" {...props}>
      <path
        d="M16 12.9V17.1C16 20.6 14.6 22 11.1 22H6.9C3.4 22 2 20.6 2 17.1V12.9C2 9.4 3.4 8 6.9 8H11.1C14.6 8 16 9.4 16 12.9Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M22 6.9V11.1C22 14.6 20.6 16 17.1 16H16V12.9C16 9.4 14.6 8 11.1 8H8V6.9C8 3.4 9.4 2 12.9 2H17.1C20.6 2 22 3.4 22 6.9Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Figma icon/ticket(vuesax linear) 24px. 홈 헤더 초대 코드 진입. 색은 currentColor로 받는다. */
export function TicketIcon(props: IconProps) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" {...props}>
      <path
        d="M19.5 12.5C19.5 11.12 20.62 10 22 10V9C22 5 21 4 17 4H7C3 4 2 5 2 9V9.5C3.38 9.5 4.5 10.62 4.5 12C4.5 13.38 3.38 14.5 2 14.5V15C2 19 3 20 7 20H17C21 20 22 19 22 15C20.62 15 19.5 13.88 19.5 12.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M10 4L10 6M10 20L10 18M10 10L10 14"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
