"use client";

import { populationLabel, type CountrySummary } from "./countries/note-types";
import { useEffect, useRef, useState } from "react";
import type { GeoJSONSource, Map as GlobeMap, StyleSpecification } from "maplibre-gl";

import CountrySearch from "./country-search";
import targets from "./targets.json";
import countries from "./countries.json";
import { mapDisplayEnglish, mapDisplayName } from "./country-display-names";

const destinations: Record<string, number[]> = targets;
const countryNames: Record<string, string[]> = countries;
const detailUrl = "/data/ne-50m-admin-0-countries.geojson";
const detailZoom = 3;
const maxZoom = 6;

const globeStyle: StyleSpecification = {
  version: 8,
  projection: { type: "globe" },
  sources: {
    // The smallest destinations include every country missing at 1:110m.
    locations: {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        features: Object.entries(destinations)
          .filter(([, target]) => target[2] === maxZoom)
          .map(([code, [longitude, latitude]]) => ({
            type: "Feature",
            properties: { code },
            geometry: { type: "Point", coordinates: [longitude, latitude] },
          })),
      },
    },
    countries: {
      type: "geojson",
      data: "/data/ne-110m-admin-0-countries.geojson",
    },
  },
  layers: [
    {
      id: "ocean",
      type: "background",
      paint: { "background-color": "#65c6e4" },
    },
    {
      id: "land",
      source: "countries",
      type: "fill",
      paint: { "fill-color": "#fff5df", "fill-antialias": false },
    },
    {
      id: "selection",
      source: "countries",
      type: "fill",
      filter: ["==", ["get", "code"], ""],
      paint: { "fill-color": "#ed9852" },
    },
    {
      id: "boundaries",
      source: "countries",
      type: "line",
      paint: { "line-color": "#859d9e", "line-width": 0.55 },
    },
    {
      id: "small-country",
      source: "locations",
      type: "circle",
      filter: ["==", ["get", "code"], ""],
      paint: {
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 3, 5, 6, 2],
        "circle-color": "#ed9852",
        "circle-stroke-color": "#173b34",
        "circle-stroke-width": 1.5,
      },
    },
  ],
};

export default function Globe({ articles }: { articles: CountrySummary[] }) {
  const [destination, setDestination] = useState("");
  const [selected, setSelected] = useState("");
  const mapRef = useRef<GlobeMap | null>(null);
  const country = countryNames[selected];
  const article = articles.find(({ mapId }) => mapId === selected);
  const containerRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "unavailable">("loading");

  useEffect(() => {
    if (status === "ready") {
      for (const layer of ["selection", "small-country"]) {
        mapRef.current?.setFilter(layer, ["==", ["get", "code"], selected]);
      }
    }
  }, [selected, status]);

  useEffect(() => {
    const map = mapRef.current;
    if (!destination || status !== "ready" || !map) return;

    containerRef.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
    const [longitude, latitude, targetZoom] = destinations[destination];
    // Leave room for neighbors on narrow screens and keep detail opt-in.
    const regionalZoom = map.getContainer().clientWidth < 480 ? 2.4 : 2.8;
    const zoom = Math.min(targetZoom, regionalZoom);
    const center: [number, number] = [longitude, latitude];
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      map.jumpTo({ center, zoom });
    } else {
      map.easeTo({ center, zoom, duration: 450 });
    }
    setDestination("");
  }, [destination, status]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const detailRequest = new AbortController();
    let disposed = false;
    let map: GlobeMap | undefined;

    import("maplibre-gl")
      .then(({ Map, NavigationControl }) => {
        if (disposed) return;

        const initialZoom = Math.log2(Math.min(container.clientWidth, 430) / 200);
        map = new Map({
          container,
          style: globeStyle,
          center: [100, 25],
          zoom: initialZoom,
          minZoom: 0,
          maxZoom,
          cooperativeGestures: true,
          dragRotate: false,
          pitchWithRotate: false,
          touchPitch: false,
          attributionControl: false,
          locale: {
            "Map.Title": "世界地図の地球儀",
            "NavigationControl.ZoomIn": "拡大",
            "NavigationControl.ZoomOut": "縮小",
            "CooperativeGesturesHandler.WindowsHelpText": "Ctrl キーを押しながらスクロールすると拡大・縮小できます。",
            "CooperativeGesturesHandler.MacHelpText": "⌘ キーを押しながらスクロールすると拡大・縮小できます。",
            "CooperativeGesturesHandler.MobileHelpText": "2 本指で地球儀を動かせます。",
          },
        });
        const loadDetail = async () => {
          if (!map || map.getZoom() < detailZoom) return;
          map.off("zoomend", loadDetail);

          try {
            const response = await fetch(detailUrl, { signal: detailRequest.signal });
            if (!response.ok) return;

            const detail = await response.json();
            if (!detailRequest.signal.aborted) {
              map?.getSource<GeoJSONSource>("countries")?.setData(detail);
            }
          } catch {
            // The coarse boundaries remain available if the optional download fails.
          }
        };

        mapRef.current = map;
        map.on("click", "land", ({ features }) => {
          const code = features?.[0]?.properties.code;
          if (Object.hasOwn(countryNames, code)) {
            setDestination("");
            setSelected(code);
          }
        });
        map.on("zoomend", loadDetail);
        map.touchZoomRotate.disableRotation();
        map.addControl(new NavigationControl({ showCompass: false }), "bottom-right");
        map.once("load", () => setStatus("ready"));
        map.once("error", () => {
          map?.remove();
          map = undefined;
          setStatus("unavailable");
        });
      })
      .catch(() => {
        if (disposed) return;
        map?.remove();
        map = undefined;
        container.replaceChildren();
        setStatus("unavailable");
      });

    return () => {
      disposed = true;
      mapRef.current = null;
      detailRequest.abort();
      map?.remove();
    };
  }, []);

  return (
    <>
      <figure className="globe">
        <div className="globe-stage">
          <div
            className="globe-map"
            ref={containerRef}
            aria-hidden={status !== "ready"}
          />
          {status !== "ready" && (
            <p className="globe-status" role="status">
              {status === "loading"
                ? "地球儀を読み込んでいます。"
                : "地球儀を表示できません。WebGL が有効なブラウザーでお試しください。"}
            </p>
          )}
        </div>
        <figcaption className="globe-caption">
          <p>タップで選択。ドラッグまたは 2 本指で移動。ピンチや ＋／− で拡大・縮小。</p>
          <small>地図データ <span lang="en">Natural Earth</span></small>
        </figcaption>
      </figure>
      <section className="country-panel" aria-label="国と地域">
        <CountrySearch
          onConfirm={(code) => {
            setSelected(code);
            setDestination(code);
          }}
        />
        <div aria-live="polite" aria-atomic="true">
          {country && (
            <article className="country-card">
              <h2>{mapDisplayName(selected, country[0])} <span lang="en">{mapDisplayEnglish(selected, country[1])}</span></h2>
              {article && (
                <>
                  {(article.capital || article.population) && (
                    <dl>
                      {article.capital && <><dt>首都</dt><dd>{article.capital}</dd></>}
                      {article.population && (
                        <><dt>人口（{article.population.year}年）</dt><dd>{populationLabel(article.population.value)}</dd></>
                      )}
                    </dl>
                  )}
                  <a className="country-article-link" href={`/countries/${article.slug}/`}>{article.name}の記事を読む →</a>
                </>
              )}
              <button type="button" onClick={() => {
                setDestination("");
                setSelected("");
              }}>選択解除</button>
            </article>
          )}
        </div>
      </section>
    </>
  );
}
