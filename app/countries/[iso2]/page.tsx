import { notFound } from "next/navigation";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { readNotes } from "../notes";
import { populationLabel } from "../note-types";
import { formatCountryMarkdown } from "../markdown-format";
import { presentNote, sections } from "../presentation";
import Locator from "../locator";
import { CountryFlag, TourismGallery } from "./tourism-media";
import "./article.css";

type CountryPageProps = { params: Promise<{ iso2: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return readNotes().map(({ slug }) => ({ iso2: slug }));
}

async function getNote({ params }: CountryPageProps) {
  const { iso2 } = await params;
  return readNotes().find(({ slug }) => slug === iso2);
}

export async function generateMetadata(props: CountryPageProps) {
  const note = await getNote(props);
  return { title: note ? note.name + " | World Explorer" : "World Explorer" };
}

export default async function CountryPage(props: CountryPageProps) {
  const note = await getNote(props);
  if (!note) notFound();

  const { population, area, travel } = note;
  const hasOverview = note.region || note.capital || population || area;
  const links = sections.filter(({ name, id }) => id && note.markdown.split(/\r?\n/).includes("## " + name));
  const facts = [population, area];
  return (
    <main className="country-article">
      <a className="article-back" href="/">← 地球儀へ戻る</a>
      <article>
        <header className="article-header">
          <h1>{note.title}</h1>
          <p>原稿作成日 <time dateTime={note.created}>{note.created}</time></p>
        </header>
        {(hasOverview || note.mapId) && (
          <div className="article-brief">
            {hasOverview && (
              <section className="article-overview" aria-labelledby="overview">
                <h2 id="overview">ひと目でわかる{note.name}</h2>
                <dl>
                  {note.region && <div><dt>地域</dt><dd>{note.region}</dd></div>}
                  {note.capital && <div><dt>首都</dt><dd>{note.capital}</dd></div>}
                  {population && (
                    <div>
                      <dt>人口（{population.basis}）</dt>
                      <dd>{populationLabel(population.value)}{population.rank && (
                        <> <a href={population.rankSource ?? population.source}>世界{population.rank}位</a></>
                      )}</dd>
                    </div>
                  )}
                  {area && (
                    <div>
                      <dt>総面積（{area.basis}）</dt>
                      <dd>{area.value.toLocaleString("ja-JP")} km²{area.rank && (
                        <> <a href={area.rankSource ?? area.source}>世界{area.rank}位</a></>
                      )}</dd>
                    </div>
                  )}
                </dl>
              </section>
            )}
            {note.mapId && <Locator mapId={note.mapId} name={note.name} />}
          </div>
        )}
        {links.length > 0 && (
          <nav aria-label="記事内リンク" className="article-links">
            {links.map(({ name, id }) => <a key={id} href={"#" + id}>{name}</a>)}
          </nav>
        )}
        <div className="article-body">
          {!note.markdown.split(/\r?\n/).includes("## 国旗") && <CountryFlag iso2={note.slug} name={note.name} />}
          <Markdown
            remarkPlugins={[remarkGfm, formatCountryMarkdown, presentNote]}
            skipHtml
            components={{
              img: () => null,
              h2: ({ children }) => {
                const section = sections.find(({ name }) => name === children);
                return (
                  <>
                    <h2 id={section?.id}>
                      {section && <span aria-hidden="true">{section.icon} </span>}{children}
                    </h2>
                    {children === "国旗" && <CountryFlag iso2={note.slug} name={note.name} />}
                    {section?.id === "sights" && <TourismGallery sights={note.sights} />}
                    {section?.id === "travel" && travel && (
                      <aside className="article-difficulty" aria-label="旅行の難易度">
                        <h3>{travel.difficulty ? `旅行難易度 ${travel.difficulty} / 5` : "旅行の目安"}</h3>
                        {travel.context && <p>{travel.context}</p>}
                        {travel.reasons.length > 0 && (
                          <dl>
                            {travel.reasons.map(({ label, text, source }) => (
                              <div key={label}>
                                <dt>{label}</dt>
                                <dd>{text}{source && <> <a href={source}>出典</a></>}</dd>
                              </div>
                            ))}
                          </dl>
                        )}
                      </aside>
                    )}
                  </>
                );
              },
              table: ({ children }) => (
                <div className="article-table" role="region" aria-label="横にスクロールできる表" tabIndex={0}>
                  <table>{children}</table>
                </div>
              ),
            }}
          >
            {note.markdown}
          </Markdown>
          {facts.some(Boolean) && (
            <section aria-label="概況データの出典">
              <h2>概況データの出典</h2>
              <ul>
                {facts.map((fact, i) => fact && (
                  <li key={i}>
                    <a href={fact.source}>{i === 0 ? "人口" : "面積"}</a>
                    {fact.note && <> · {fact.note}</>}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </article>
      <a className="article-back" href="/">← 地球儀へ戻る</a>
    </main>
  );
}
