import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { watchKeyboardDismiss } from "../keyboard-dismiss";

const field = { matches: () => true, blur: vi.fn() };
const background = { closest: () => null };
const control = { closest: () => ({}) };

let doc: EventTarget & { activeElement: unknown };
let stop: () => void;

const touch = (type: string, target: object, points: [number, number][]) => {
  const event = Object.assign(new Event(type), {
    touches: points.map(([clientX, clientY]) => ({ clientX, clientY })),
  });
  Object.defineProperty(event, "target", { value: target });
  doc.dispatchEvent(event);
};

describe("watchKeyboardDismiss", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    field.blur.mockClear();
    doc = Object.assign(new EventTarget(), { activeElement: field as unknown });
    stop = watchKeyboardDismiss(doc as unknown as Document);
  });
  afterEach(() => {
    stop();
    vi.useRealTimers();
  });

  it("바탕을 누르면 click이 처리된 뒤에 포커스를 푼다", () => {
    touch("touchstart", background, [[10, 10]]);
    touch("touchmove", background, [[13, 14]]);
    touch("touchend", background, []);
    expect(field.blur).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(field.blur).toHaveBeenCalledOnce();
  });

  it("스크롤하면 처음 자리로 돌아와 떼도 포커스를 남긴다", () => {
    touch("touchstart", background, [[10, 100]]);
    touch("touchmove", background, [[10, 60]]);
    touch("touchmove", background, [[10, 100]]);
    touch("touchend", background, []);
    vi.runAllTimers();
    expect(field.blur).not.toHaveBeenCalled();
  });

  it("브라우저가 스크롤을 시작해 터치를 취소하면 포커스를 남긴다", () => {
    touch("touchstart", background, [[10, 100]]);
    touch("touchcancel", background, []);
    touch("touchend", background, []);
    vi.runAllTimers();
    expect(field.blur).not.toHaveBeenCalled();
  });

  it("버튼·입력창·키보드를 남길 영역을 누르면 건드리지 않는다", () => {
    touch("touchstart", control, [[10, 10]]);
    touch("touchend", control, []);
    vi.runAllTimers();
    expect(field.blur).not.toHaveBeenCalled();
  });

  it("두 손가락 터치는 누르기로 보지 않는다", () => {
    touch("touchstart", background, [[10, 10]]);
    touch("touchstart", background, [
      [10, 10],
      [50, 50],
    ]);
    touch("touchend", background, []);
    vi.runAllTimers();
    expect(field.blur).not.toHaveBeenCalled();
  });

  it("그사이 다른 입력창으로 옮겨 갔으면 그대로 둔다", () => {
    touch("touchstart", background, [[10, 10]]);
    touch("touchend", background, []);
    doc.activeElement = { matches: () => true, blur: vi.fn() };
    vi.runAllTimers();
    expect(field.blur).not.toHaveBeenCalled();
  });
});
