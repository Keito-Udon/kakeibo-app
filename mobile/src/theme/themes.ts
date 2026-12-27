// 選べる色（022 FR-001）。白い文字を載せても、背景に文字として置いても読める濃さ（FR-003）
export const THEMES = [
  { id: "green", label: "緑", color: "#0f766e" },
  { id: "blue", label: "青", color: "#1d4ed8" },
  { id: "purple", label: "紫", color: "#6d28d9" },
  { id: "pink", label: "ピンク", color: "#be185d" },
  { id: "orange", label: "オレンジ", color: "#c2410c" },
  { id: "gray", label: "グレー", color: "#374151" },
] as const;

export type Theme = (typeof THEMES)[number];
export type ThemeId = Theme["id"];
