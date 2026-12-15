import type { Sight } from "../note-types";
import RemoteImage from "./remote-image";

export function TourismGallery({ sights }: { sights: readonly Sight[] }) {
  const featured = sights.filter((sight) => sight.photo).slice(0, 4);
  const featuredSet = new Set(featured);
  const other = sights.filter((sight) => !featuredSet.has(sight));

  return (
    <>
      {featured.length > 0 && (
        <div className="article-gallery">
          {featured.map(({ name, description, photo, url }) => (
            <figure key={name}>
              {photo && <RemoteImage src={photo.src} alt={photo.alt} width={800} height={600} />}
              <figcaption>
                <strong>{url ? <a href={url}>{name}</a> : name}</strong>
                <p>{description}</p>
                {photo && <a href={photo.source} referrerPolicy="no-referrer">写真の出典</a>}
              </figcaption>
            </figure>
          ))}
        </div>
      )}
      {other.length > 0 && (
        <section className="article-other-sights" aria-label="ほかの見どころ">
          <h3>ほかの見どころ</h3>
          <dl>
            {other.map(({ name, description, url }) => (
              <div key={name}><dt>{url ? <a href={url}>{name}</a> : name}</dt><dd>{description}</dd></div>
            ))}
          </dl>
        </section>
      )}
    </>
  );
}

export function CountryFlag({ iso2, name }: { iso2: string; name: string }) {
  return (
    <figure className="article-flag">
      <RemoteImage
        src={`https://flagcdn.com/${iso2}.svg`}
        alt={name + "の国旗"}
        width={1200}
        height={600}
        kind="flag"
      />
      <figcaption><a href={`https://flagcdn.com/${iso2}.svg`} referrerPolicy="no-referrer">{name}の国旗 · Flagpedia</a></figcaption>
    </figure>
  );
}
