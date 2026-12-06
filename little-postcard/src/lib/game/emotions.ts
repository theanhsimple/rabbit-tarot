/** Emotion check-in vocabulary. Colours never encode "good" or "bad". */

export const MOOD_LABELS = [
  { id: "vui", label: "Vui" },
  { id: "binh-yen", label: "Bình yên" },
  { id: "biet-on", label: "Biết ơn" },
  { id: "hy-vong", label: "Hy vọng" },
  { id: "to-mo", label: "Tò mò" },
  { id: "met-moi", label: "Mệt mỏi" },
  { id: "lo-lang", label: "Lo lắng" },
  { id: "buon", label: "Buồn" },
  { id: "co-don", label: "Cô đơn" },
  { id: "boi-roi", label: "Bối rối" },
  { id: "khac", label: "Khác" },
] as const;

export type MoodLabelId = (typeof MOOD_LABELS)[number]["id"];

export const MAX_MOOD_LABELS = 2;

export const MOOD_SCORES = [
  { value: 1, label: "Rất nặng nề" },
  { value: 2, label: "Hơi chùng xuống" },
  { value: 3, label: "Bình thường" },
  { value: 4, label: "Khá ổn" },
  { value: 5, label: "Vui vẻ và nhẹ nhõm" },
] as const;

export const ENERGY_SCORES = [
  { value: 1, label: "Cạn năng lượng" },
  { value: 2, label: "Khá mệt" },
  { value: 3, label: "Vừa đủ" },
  { value: 4, label: "Khá nhiều năng lượng" },
  { value: 5, label: "Tràn đầy năng lượng" },
] as const;

export function moodLabel(id: string): string {
  return MOOD_LABELS.find((m) => m.id === id)?.label ?? id;
}

export function moodScoreLabel(value: number): string {
  return MOOD_SCORES.find((s) => s.value === value)?.label ?? String(value);
}

export function energyScoreLabel(value: number): string {
  return ENERGY_SCORES.find((s) => s.value === value)?.label ?? String(value);
}
