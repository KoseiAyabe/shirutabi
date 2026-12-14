"use client";

import { useEffect, useRef, useState } from "react";
import type { GeoJSONSource, Map as GlobeMap, StyleSpecification } from "maplibre-gl";

const detailUrl = "/data/ne-50m-admin-0-countries.geojson";
const detailZoom = 3;

const globeStyle: StyleSpecification = {
  version: 8,
  projection: { type: "globe" },
  sources: {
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
      id: "boundaries",
      source: "countries",
      type: "line",
      paint: { "line-color": "#859d9e", "line-width": 0.55 },
    },
  ],
};

export default function Globe() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "unavailable">("loading");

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
          maxZoom: 6,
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
      detailRequest.abort();
      map?.remove();
    };
  }, []);

  return (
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
        <p>ドラッグ、または 2 本指で移動。ピンチや ＋／− で拡大・縮小。</p>
        <small>地図データ <span lang="en">Natural Earth</span></small>
      </figcaption>
    </figure>
  );
}
