type SheetOptionListProps<T extends string | number> = {
  /** 목록 묶음 이름. 스크린리더가 읽는다. */
  label: string;
  options: readonly { value: T; label: string }[];
  selected: T | undefined;
  onSelect: (value: T) => void;
};

/**
 * 바텀시트 안의 한 줄 선택 목록(Figma "List/state", 좌우 16·높이 48, 본문 16).
 * 고른 항목은 브랜드 색 굵은 글씨로 표시한다. 시트 좌우 여백(16)을 넘어 전체 폭으로 그린다.
 */
export function SheetOptionList<T extends string | number>({
  label,
  options,
  selected,
  onSelect,
}: SheetOptionListProps<T>) {
  return (
    <div role="group" aria-label={label} className="-mx-4 flex flex-col">
      {options.map(({ value, label: optionLabel }) => (
        <button
          key={value}
          type="button"
          aria-pressed={selected === value}
          onClick={() => onSelect(value)}
          className="text-body-lg text-fg-neutral aria-pressed:text-fg-brand aria-pressed:font-title focus-visible:ring-line-focus flex h-12 items-center px-4 text-left focus-visible:ring-2 focus-visible:ring-inset"
        >
          {optionLabel}
        </button>
      ))}
    </div>
  );
}
