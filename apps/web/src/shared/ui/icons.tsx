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

export function LogoutIcon(props: IconProps) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" {...props}>
      <path
        d="M8.8999 7.55999C9.2099 3.95999 11.0599 2.48999 15.1099 2.48999H15.2399C19.7099 2.48999 21.4999 4.27999 21.4999 8.74999V15.27C21.4999 19.74 19.7099 21.53 15.2399 21.53H15.1099C11.0899 21.53 9.2399 20.08 8.9099 16.54"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15.0001 12H3.62012"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M5.85 8.65002L2.5 12L5.85 15.35"
        stroke="currentColor"
        strokeWidth="1.5"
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
