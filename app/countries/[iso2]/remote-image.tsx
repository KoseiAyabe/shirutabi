"use client";

import { useState } from "react";

type RemoteImageProps = {
  src: string;
  alt: string;
  width: number;
  height: number;
  kind?: "photo" | "flag";
};

export default function RemoteImage({ src, alt, width, height, kind = "photo" }: RemoteImageProps) {
  const [failed, setFailed] = useState(false);
  const flag = kind === "flag";

  return (
    <div className={flag ? "article-media article-media-flag" : "article-media"}>
      {failed ? (
        <span className="article-media-fallback" role="img" aria-label={alt}>
          {flag ? alt : "写真を読み込めませんでした"}
        </span>
      ) : (
        <img
          src={src}
          alt={alt}
          width={width}
          height={height}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          ref={(image) => {
            if (image?.complete && image.naturalWidth === 0) setFailed(true);
          }}
        />
      )}
    </div>
  );
}
