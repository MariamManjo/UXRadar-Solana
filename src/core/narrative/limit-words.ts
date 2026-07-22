export function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export function limitWords(text: string, maxWords: number): string {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length <= maxWords) return text.trim();
  return `${words.slice(0, maxWords).join(" ")}…`;
}

export function truncateToSentence(text: string, maxWords = 60): string {
  const trimmed = text.trim();
  const sentence = trimmed.split(/(?<=[.!?])\s+/)[0]?.trim() ?? trimmed;
  return limitWords(sentence, maxWords);
}
