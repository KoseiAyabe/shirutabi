// Display labels are independent of map IDs, URLs, and the article's formal name.
const labels: Readonly<Record<string, { name: string; iso2: string; english?: string }>> = {
  USA: { name: "アメリカ", iso2: "us" },
  TWN: { name: "台湾", iso2: "tw" },
  THA: { name: "タイ", iso2: "th" },
  KOR: { name: "韓国", iso2: "kr" },
  PRK: { name: "北朝鮮", iso2: "kp" },
  CHN: { name: "中国", iso2: "cn", english: "China" },
  KOS: { name: "コソボ", iso2: "xk" },
  VAT: { name: "バチカン市国", iso2: "va" },
  CZE: { name: "チェコ", iso2: "cz", english: "Czech Republic" },
  TUR: { name: "トルコ", iso2: "tr", english: "Turkey" },
};

export function mapDisplayName(mapId: string, original: string) {
  return labels[mapId]?.name ?? original;
}

export function mapDisplayEnglish(mapId: string, original: string) {
  return labels[mapId]?.english ?? original;
}

export function articleDisplayName(slug: string, original: string, title: string) {
  const label = Object.values(labels).find(({ iso2 }) => iso2 === slug);
  if (!label) return { name: original, title };
  const separator = title.indexOf("｜");
  const english = label.english ?? (separator < 0 ? "" : title.slice(separator + 1));
  return { name: label.name, title: english ? label.name + "｜" + english : label.name };
}


// These are search conveniences, not changes to official country names or IDs.
const searchAliases: Readonly<Record<string, { words?: string[]; exact?: string[] }>> = {
  USA: { words: ["米国", "America", "United States"], exact: ["US", "USA"] },
  GBR: { words: ["英国"], exact: ["UK", "GBR"] },
  AUS: { exact: ["AU", "AUS"] },
  NZL: { exact: ["NZ", "NZL"] },
  ARE: { exact: ["UAE"] },
  CZE: { words: ["Czechia"] },
  TUR: { words: ["Türkiye", "Turkiye"] },
};

function normalize(text: string) {
  const value = text.normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " ");
  // Dotted/spaced initials such as U.S.A. match the same short alias.
  return /^(?:[a-z][. ]){1,3}[a-z]\.?$/.test(value) ? value.replace(/[. ]/g, "") : value;
}

export function buildCountrySearch(countries: Readonly<Record<string, readonly string[]>>) {
  const entries = Object.entries(countries).map(([code, [original, english]]) => {
    const name = mapDisplayName(code, original);
    const displayEnglish = mapDisplayEnglish(code, english);
    const alias = searchAliases[code];
    return {
      entry: { code, name, english: displayEnglish },
      names: [name, original, displayEnglish, english, ...(alias?.words ?? [])].map(normalize),
      exact: (alias?.exact ?? []).map(normalize),
    };
  });
  return (query: string) => {
    const term = normalize(query);
    if (!term) return [];
    return entries.flatMap(({ entry, names, exact }) => {
      const rank = exact.includes(term) || names.includes(term) ? 3
        : names.some((name) => name.startsWith(term)) ? 2
          : names.some((name) => name.includes(term)) ? 1 : 0;
      return rank ? [{ entry, rank }] : [];
    }).sort((a, b) => b.rank - a.rank).map(({ entry }) => entry);
  };
}
