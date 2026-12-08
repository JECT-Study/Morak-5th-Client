/** 조합 중 끝 글자가 낱자모라면 완성될 때까지 검색을 미룬다. */
export const shouldDelayChatSearch = (input: string, isComposing: boolean) =>
  isComposing && /[\u1100-\u11ff\u3130-\u318f\ua960-\ua97f\ud7b0-\ud7ff]$/u.test(input);
