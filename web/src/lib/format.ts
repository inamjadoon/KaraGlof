// Colours and labels shared by the pages. Risk uses a colour-blind-safe
// sequential scale (viridis) and ALWAYS comes with a text label (NFR-6).
// Alert colours (green / amber / red) are used only for Tier 2 levels.

export const RISK_BUCKETS = [
  { maxRank: 10, label: "Top 10", color: "#440154" },
  { maxRank: 50, label: "Rank 11–50", color: "#31688e" },
  { maxRank: 150, label: "Rank 51–150", color: "#35b779" },
  { maxRank: Infinity, label: "Rank 151+", color: "#fde725" },
] as const;

export function riskBucket(rank: number | null) {
  if (rank === null) return { label: "No score", color: "#9ca3af" };
  return RISK_BUCKETS.find((b) => rank <= b.maxRank)!;
}

export const LEVEL_STYLE = {
  green: { color: "#2ca02c", label: "Green: no warning sign" },
  amber: { color: "#ff9f1c", label: "Amber: warning sign" },
  red: { color: "#d62728", label: "Red: strong warning sign" },
  no_data: { color: "#c7c7c7", label: "No data: cloudy week" },
} as const;

export const lakeName = (name: string | null, id: string) => name || `Unnamed lake ${id}`;

export const pct = (x: number) => `${(x * 100).toFixed(0)}%`;
export const num = (x: number | null | undefined, digits = 3) => (x === null || x === undefined ? "–" : x.toFixed(digits));
export const ci = (c: [number, number], digits = 3) => `[${c[0].toFixed(digits)}, ${c[1].toFixed(digits)}]`;

export const GITHUB_URL = "https://github.com/inamjadoon/KaraGlof";
export const YEARS = [2020, 2021, 2022, 2023, 2024, 2025];
