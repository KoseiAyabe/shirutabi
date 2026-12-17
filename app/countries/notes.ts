import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import mapCountries from "../countries.json";
import { articleDisplayName } from "../country-display-names";
import type { CountrySummary, Fact, Sight, Travel } from "./note-types";

const directory = join(process.cwd(), "content", "countries");
type Note = CountrySummary & {
  title: string;
  iso3?: string;
  created: string;
  region?: string;
  population?: Fact;
  area?: Fact;
  travel?: Travel;
  sights: Sight[];
  markdown: string;
};

function readNote(filename: string): Note {
  const fail = (key: string): never => {
    throw new Error(`content/countries/${filename}: check ${key}`);
  };
  function object(value: unknown, key: string) {
    if (typeof value !== "object" || value === null || Array.isArray(value)) return fail(key);
    return value as Record<string, unknown>;
  }
  function string(value: unknown, key: string): string {
    if (typeof value !== "string" || !value.trim()) return fail(key);
    return value.trim();
  }
  function optional(value: unknown, key: string) {
    return value === undefined ? undefined : string(value, key);
  }
  function integer(value: unknown, key: string, min = 1, max = Number.MAX_SAFE_INTEGER) {
    if (typeof value !== "number" || !Number.isSafeInteger(value) || value < min || value > max) return fail(key);
    return value;
  }
  function list(value: unknown, key: string): unknown[] {
    if (!Array.isArray(value)) return fail(key);
    return value;
  }
  function url(value: unknown, key: string, hosts?: readonly string[]) {
    const raw = string(value, key);
    try {
      const parsed = new URL(raw);
      if (parsed.protocol !== "https:" || parsed.username || parsed.password ||
        (hosts && !hosts.includes(parsed.host))) return fail(key);
    } catch {
      return fail(key);
    }
    return raw;
  }

  function fact(value: unknown, key: "population" | "area"): Fact | undefined {
    if (value === undefined) return undefined;
    const item = object(value, key);
    return {
      value: integer(item.value, key + ".value"),
      year: key === "population" || item.year !== undefined ? integer(item.year, key + ".year", 1000, 9999) : undefined,
      rank: item.rank === undefined ? undefined : integer(item.rank, key + ".rank"),
      basis: string(item.basis, key + ".basis"),
      source: url(item.source, key + ".source"),
      rankSource: item.rankSource === undefined ? undefined : url(item.rankSource, key + ".rankSource"),
      note: optional(item.note, key + ".note"),
    };
  }

  const source = readFileSync(join(directory, filename), "utf8");
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n\s*# ([^\r\n]+)\r?\n([\s\S]*)$/);
  if (!match) return fail("YAML front matter and first Markdown H1");
  const [, yaml, title, markdown] = match;
  const data = object(parse(yaml, { maxAliasCount: 0 }), "YAML object");
  const slug = filename.slice(0, -3);
  if (!/^[a-z]{2}$/.test(slug) || data.iso2 !== slug.toUpperCase()) return fail("iso2 must match the lowercase filename");
  const iso3 = optional(data.iso3, "iso3");
  if (iso3 && !/^[A-Z]{3}$/.test(iso3)) return fail("iso3");
  const override = optional(data.mapId, "mapId");
  if (override && !Object.hasOwn(mapCountries, override)) return fail("mapId (use a key from app/countries.json)");
  const mapId = override ?? (iso3 && Object.hasOwn(mapCountries, iso3) ? iso3 : undefined);
  const created = string(data.created, "created");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(created) || Number.isNaN(Date.parse(created)) ||
    new Date(created).toISOString().slice(0, 10) !== created) return fail("created (YYYY-MM-DD)");

  let travel: Travel | undefined;
  if (data.travel !== undefined) {
    const item = object(data.travel, "travel");
    travel = {
      difficulty: item.difficulty === undefined ? undefined : integer(item.difficulty, "travel.difficulty", 1, 5),
      context: optional(item.context, "travel.context"),
      reasons: list(item.reasons ?? [], "travel.reasons").map((value, i) => {
        const key = `travel.reasons[${i}]`;
        const reason = object(value, key);
        return {
          label: string(reason.label, key + ".label"),
          text: string(reason.text, key + ".text"),
          source: reason.source === undefined ? undefined : url(reason.source, key + ".source"),
        };
      }),
    };
  }
  const sights: Sight[] = list(data.sights ?? [], "sights").map((value, i) => {
    const key = `sights[${i}]`;
    const item = object(value, key);
    const photo = item.photo === undefined ? undefined : object(item.photo, key + ".photo");
    return {
      name: string(item.name, key + ".name"),
      description: string(item.description, key + ".description"),
      url: item.url === undefined ? undefined : url(item.url, key + ".url"),
      photo: photo && {
        alt: string(photo.alt, key + ".photo.alt"),
        src: url(photo.src, key + ".photo.src", ["images.unsplash.com", "upload.wikimedia.org"]),
        source: url(photo.source, key + ".photo.source", ["unsplash.com", "commons.wikimedia.org"]),
      },
    };
  });
  if (new Set(sights.map(({ name }) => name)).size !== sights.length) return fail("sights names must be unique");
  if (sights.filter(({ photo }) => photo).length > 4) return fail("sights (at most four photos)");

  return {
    slug, iso3, mapId, created, travel, sights, markdown,
    ...articleDisplayName(slug, string(data.name, "name"), title),
    region: optional(data.region, "region"),
    capital: optional(data.capital, "capital"),
    population: fact(data.population, "population"),
    area: fact(data.area, "area"),
  };
}

export function readNotes() {
  let files: string[];
  try {
    files = readdirSync(directory);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
  const ids = new Map<string, string>();
  return files.filter((file) => file.endsWith(".md")).sort().map((file) => {
    const note = readNote(file);
    for (const id of [note.iso3 && "iso3:" + note.iso3, note.mapId && "map:" + note.mapId]) {
      if (!id) continue;
      const previous = ids.get(id);
      if (previous) throw new Error(`content/countries/${file}: duplicate ${id} also used by ${previous}`);
      ids.set(id, file);
    }
    return note;
  });
}
