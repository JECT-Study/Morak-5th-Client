/** 마지막 글자에 받침이 있는지. 한글이 아니면 없는 것으로 본다. */
const hasBatchim = (word: string) => {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  return code >= 0 && code <= 11171 && code % 28 !== 0;
};

export const withObject = (word: string) => `${word}${hasBatchim(word) ? "을" : "를"}`;
export const withSubject = (word: string) => `${word}${hasBatchim(word) ? "이" : "가"}`;
