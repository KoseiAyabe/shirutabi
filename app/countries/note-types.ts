export type Fact = {
  value: number;
  year?: number;
  rank?: number;
  basis: string;
  source: string;
  rankSource?: string;
  note?: string;
};

export type Sight = {
  name: string;
  description: string;
  url?: string;
  photo?: { alt: string; source: string; src: string };
};

export type Travel = {
  difficulty?: number;
  context?: string;
  reasons: { label: string; text: string; source?: string }[];
};

export type CountrySummary = {
  slug: string;
  name: string;
  mapId?: string;
  capital?: string;
  population?: Pick<Fact, "value" | "year">;
};

export function populationLabel(value: number) {
  return value >= 100_000
    ? "約" + Math.round(value / 10_000).toLocaleString("ja-JP") + "万人"
    : value.toLocaleString("ja-JP") + "人";
}
