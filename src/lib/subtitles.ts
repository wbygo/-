import type { SubtitleCue } from "../types/index.js";

export function splitSentences(text: string): string[] {
  return text
    .replace(/\r\n/g, "\n")
    .split(/(?<=[。！？!?])\s*|\n+/u)
    .map((line) => line.trim())
    .filter(Boolean);
}

export function splitSubtitleSegments(text: string, maxChars = 28): string[] {
  return splitSentences(text).flatMap((sentence) => splitLongSentence(sentence, maxChars));
}

export function estimateSubtitles(text: string, totalSeconds?: number): SubtitleCue[] {
  const sentences = splitSentences(text);
  const weights = sentences.map((sentence) => Math.max(1, countReadableChars(sentence)));
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  const estimatedTotal = totalSeconds ?? Math.max(12, totalWeight / 4.2);

  let cursor = 0;
  return sentences.map((sentence, index) => {
    const duration = Math.max(1.8, (weights[index] / totalWeight) * estimatedTotal);
    const cue = {
      index: index + 1,
      startSeconds: cursor,
      endSeconds: cursor + duration,
      text: sentence
    };
    cursor += duration;
    return cue;
  });
}

export function toSrt(cues: SubtitleCue[]): string {
  return cues
    .map((cue) => [
      cue.index,
      `${formatSrtTime(cue.startSeconds)} --> ${formatSrtTime(cue.endSeconds)}`,
      cue.text
    ].join("\n"))
    .join("\n\n") + "\n";
}

function countReadableChars(text: string): number {
  return Array.from(text.replace(/\s+/g, "")).length;
}

function splitLongSentence(sentence: string, maxChars: number): string[] {
  const chars = Array.from(sentence.trim());
  if (chars.length <= maxChars) {
    return [sentence.trim()];
  }

  const segments: string[] = [];
  let current = "";

  for (const char of chars) {
    current += char;
    const currentLength = Array.from(current.replace(/\s+/g, "")).length;
    const canBreak = /[，,；;：:、]/u.test(char);

    if (currentLength >= maxChars || (canBreak && currentLength >= Math.floor(maxChars * 0.55))) {
      segments.push(current.trim());
      current = "";
    }
  }

  if (current.trim()) {
    segments.push(current.trim());
  }

  return segments.filter(Boolean);
}

function formatSrtTime(seconds: number): string {
  const safeSeconds = Math.max(0, seconds);
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const wholeSeconds = Math.floor(safeSeconds % 60);
  const milliseconds = Math.round((safeSeconds - Math.floor(safeSeconds)) * 1000);

  return [
    String(hours).padStart(2, "0"),
    String(minutes).padStart(2, "0"),
    String(wholeSeconds).padStart(2, "0")
  ].join(":") + `,${String(milliseconds).padStart(3, "0")}`;
}
