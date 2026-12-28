// 端末の文字の大きさに合わせた並べ方（029）。画面の部品は使わない

export const GRID_MAX_SCALE = 1.3; // カレンダーのように、場所が決まっている小さな文字
export const LABEL_MAX_SCALE = 1.2; // 色の名前のように、幅がとても狭い文字
export const HEADLINE_MAX_SCALE = 1.6; // もともと大きい文字と、長い案内の文

// iPhoneの通常の設定は最大で約1.35倍。それに近い場合は、横並びをやめる
export const isLargeText = (fontScale: number) => fontScale >= 1.3;

const clamp = (value: number, max: number) => Math.min(Math.max(value, 1), max);

export const menuWidth = (fontScale: number, screenWidth: number) =>
  Math.min(Math.round(208 * clamp(fontScale, HEADLINE_MAX_SCALE)), screenWidth - 24);

export const dayCircleSize = (fontScale: number) =>
  Math.round(26 * clamp(fontScale, GRID_MAX_SCALE));
