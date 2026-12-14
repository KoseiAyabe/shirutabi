import { useRef, useState } from "react";
import countries from "./countries.json";

function normalize(text: string) {
  return text.normalize("NFKC").trim().toLowerCase();
}

const entries = Object.entries(countries).map(([code, [name, english]]) => ({
  code,
  name,
  english,
  terms: [normalize(name), normalize(english)],
}));

export default function CountrySearch({ onConfirm }: { onConfirm: (code: string) => void }) {
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const term = normalize(query);
  const results = term
    ? entries.filter(({ terms }) => terms.some((name) => name.includes(term)))
        .sort((a, b) => Number(b.terms.includes(term)) - Number(a.terms.includes(term)))
    : [];
  const active = results[index];

  function clear() {
    setQuery("");
    setIndex(0);
  }

  function confirm(code: string) {
    clear();
    input.current?.blur();
    onConfirm(code);
  }

  return (
    <>
      <label htmlFor="country">国・地域を検索</label>
      <input
        ref={input}
        id="country"
        type="search"
        role="combobox"
        autoComplete="off"
        aria-autocomplete="list"
        aria-controls="country-results"
        aria-expanded={results.length > 0}
        aria-activedescendant={active && "option-" + active.code}
        placeholder="例：カナダ、Canada"
        value={query}
        onChange={(event) => {
          if (list.current) list.current.scrollTop = 0;
          setQuery(event.target.value);
          setIndex(0);
        }}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return;
          if (event.key === "Escape") clear();
          if (!active) return;
          if (event.key === "Enter") {
            event.preventDefault();
            confirm(active.code);
          }
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            const step = event.key === "ArrowDown" ? 1 : -1;
            const next = (index + step + results.length) % results.length;
            setIndex(next);
            document.getElementById("option-" + results[next].code)
              ?.scrollIntoView({ block: "nearest" });
          }
        }}
      />
      <div hidden={!term}>
        <div role="status">
          {results.length ? results.length + " 件" : "該当する国・地域がありません"}
        </div>
        <ul ref={list} id="country-results" role="listbox" aria-label="検索結果" hidden={!active}>
          {results.map(({ code, name, english }) => (
            <li
              id={"option-" + code}
              key={code}
              role="option"
              aria-selected={active?.code === code}
              onClick={() => confirm(code)}
            >
              {name} / <span lang="en">{english}</span>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
