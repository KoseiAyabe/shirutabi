import Globe from "./globe";
import { readNotes } from "./countries/notes";

export default function Home() {
  const articles = readNotes().map(({ slug, name, mapId, capital, population }) => ({
    slug, name, mapId, capital,
    population: population && { value: population.value, year: population.year },
  }));
  return (
    <main>
      <h1 lang="en">World Explorer</h1>
      <Globe articles={articles} />
    </main>
  );
}
