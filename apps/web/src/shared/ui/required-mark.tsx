/**
 * 라벨 뒤 보조 문구(예: 복수 선택). 필수 표시(*) 뒤에 옅게 붙고, 안내라 스크린리더도 읽는다.
 * 필요한 경우 선택 입력 안내에도 쓴다.
 */
export function LabelOption({ children }: { children: string }) {
  return <span className="text-body-sm font-body-normal text-fg-tertiary ml-1">{children}</span>;
}
