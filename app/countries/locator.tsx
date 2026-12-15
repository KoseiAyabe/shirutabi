import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { FeatureCollection, MultiPolygon, Polygon } from "geojson";

let world: { id: string; path: string }[] | undefined;

function readWorld() {
  if (world) return world;
  const filename = join(process.cwd(), "public/data/ne-110m-admin-0-countries.geojson");
  const { features } = JSON.parse(readFileSync(filename, "utf8")) as
    FeatureCollection<Polygon | MultiPolygon, { code: string }>;
  world = features.map(({ geometry, properties }) => {
    const polygons = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
    const rings = polygons.flatMap((polygon) => polygon.map((ring) => {
      const points = ring.map(([x, y]) => Math.round(x + 180) + " " + Math.round(82 - y))
        .filter((point, i, list) => i === 0 || point !== list[i - 1]);
      return new Set(points).size > 2 ? "M" + points.join("L") + "Z" : "";
    }));
    return { id: properties.code, path: rings.join("") };
  });
  return world;
}

export default function Locator({ mapId, name }: { mapId: string; name: string }) {
  const paths = readWorld();
  const selected = paths.find(({ id }) => id === mapId);
  if (!selected?.path) return null;

  return (
    <figure className="article-locator">
      <svg viewBox="0 -4 360 152" role="img" aria-label={`世界地図上の${name}`}>
        <path fill="#dfeeed" d="M0 -4h360v152H0z" />
        <path fill="#faf6e9" fillRule="evenodd" d={paths.filter(({ id }) => id !== mapId).map(({ path }) => path).join("")} />
        <path fill="#d47237" fillRule="evenodd" d={selected.path} />
      </svg>
      <figcaption>{name}の位置 · Natural Earth</figcaption>
    </figure>
  );
}
