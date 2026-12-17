import type { List, Paragraph, PhrasingContent, Root, RootContent, Text } from "mdast";
import type { Node, Parent } from "unist";

const isParent = (node: Node): node is Parent => "children" in node;
const text = (value: string): Text => ({ type: "text", value });
const strong = (value: string): PhrasingContent => ({ type: "strong", children: [text(value)] });
const paragraph = (children: PhrasingContent[]): Paragraph => ({ type: "paragraph", children });
const jp = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
const punctuation = /[\p{P}\p{S}]/u;

// CommonMark can leave emphasis delimiters as text beside Japanese punctuation.
// Repair only paired, unescaped delimiters in original prose (never in code or URL nodes).
function localizedEmphasis(node: Text, source: string): PhrasingContent[] {
  const start = node.position?.start.offset;
  const end = node.position?.end.offset;
  const raw = start === undefined || end === undefined ? undefined : source.slice(start, end);
  if (!raw || raw.replace(/\r\n/g, "\n") !== node.value) return [node];
  const parts: PhrasingContent[] = [];
  let cursor = 0;
  for (const match of node.value.matchAll(/(?<![\\*])(\*{1,3})(?![\s*])([^*\n]+?)(?<!\s)\1(?!\*)/gu)) {
    const [full, marker, value] = match;
    const at = match.index!;
    const before = at > 0 ? node.value[at - 1] : source[(start ?? 0) - 1] ?? "";
    const after = node.value[at + full.length] ?? source[end ?? source.length] ?? "";
    if (!((jp.test(before) && punctuation.test(value[0])) ||
          (jp.test(after) && punctuation.test(value[value.length - 1])))) continue;
    if (cursor < at) parts.push(text(node.value.slice(cursor, at)));
    const span: PhrasingContent = marker.length === 1
      ? { type: "emphasis", children: [text(value)] }
      : marker.length === 2 ? strong(value) : { type: "emphasis", children: [strong(value)] };
    parts.push(span);
    cursor = at + full.length;
  }
  if (!cursor) return [node];
  if (cursor < node.value.length) parts.push(text(node.value.slice(cursor)));
  return parts;
}

function repairInline(node: Node, source: string) {
  if (!isParent(node)) return;
  const inProse = ["paragraph", "heading", "tableCell", "strong", "emphasis", "delete"].includes(node.type);
  node.children = node.children.flatMap((child) => {
    if (inProse && child.type === "text") return localizedEmphasis(child as Text, source);
    repairInline(child, source);
    return [child];
  });
}

function list(items: PhrasingContent[][]): List {
  return {
    type: "list", ordered: false, spread: false,
    children: items.map((children) => ({ type: "listItem", spread: false, children: [paragraph(children)] })),
  };
}

function plain(node: Node): string {
  if (node.type === "text") return (node as Text).value;
  return isParent(node) ? node.children.map(plain).join("") : "";
}

function splitSoftLines(nodes: PhrasingContent[]) {
  const lines: PhrasingContent[][] = [[]];
  for (const node of nodes) {
    if (node.type !== "text" || !node.value.includes("\n")) {
      lines[lines.length - 1].push(node);
      continue;
    }
    node.value.split("\n").forEach((part, i) => {
      if (i) lines.push([]);
      if (part) lines[lines.length - 1].push(text(part));
    });
  }
  return lines;
}

const continuation = /^(?:です|でした|など|という|となっ|と(?:呼び|呼ば|いえ|覚え|考え)|が(?:特徴|定番|有名|中心|最も)|に(?:依存|位置)|を(?:覚え|象徴))/;
const diagramLine = /[↑↓↔]|^(?:[←→＋+]|vs[.]?$)/iu;
const sentenceEnd = /[。！？.!?][」』）)]?$/u;

function hasExplicitBreak(node: Node): boolean {
  return node.type === "break" || (isParent(node) && node.children.some(hasExplicitBreak));
}

function joinDetachedPhrases(nodes: RootContent[]): RootContent[] {
  const result: RootContent[] = [];
  for (let i = 0; i < nodes.length; i++) {
    const lead = nodes[i], middle = nodes[i + 1], tail = nodes[i + 2];
    if (lead.type === "paragraph" && /、$/.test(plain(lead)) &&
        middle?.type === "paragraph" && tail?.type === "paragraph" &&
        continuation.test(plain(tail)) && ![lead, middle, tail].some(hasExplicitBreak)) {
      const [first] = middle.children;
      const allStrong = middle.children.length === 1 && first?.type === "strong";
      const simple = allStrong ? first.children : middle.children;
      if (simple.every((child) => child.type === "text")) {
        const lines = simple.map(plain).join("").split("\n").map((value) => value.trim());
        // A detached phrase or short enumeration, never a diagram or a full sentence.
        if (lines.every((line) => line && line.length <= 100 && !sentenceEnd.test(line) && !diagramLine.test(line)) &&
            (allStrong || (lines.length > 1 && /^など/.test(plain(tail))))) {
          const joined = lines.join("、");
          result.push(paragraph([...lead.children, allStrong ? strong(joined) : text(joined), ...tail.children]));
          i += 2;
          continue;
        }
      }
    }
    result.push(lead);
  }
  return result;
}

function withLineBreaks(lines: PhrasingContent[][]) {
  return paragraph(lines.flatMap((line, index) => index ? [{ type: "break" }, ...line] : line));
}

function lineIsStandalone(first: PhrasingContent, value: string) {
  return !sentenceEnd.test(value) && plain(first).trim() === value;
}

function isShortSeries(lines: PhrasingContent[][]) {
  const strings = lines.map((line) => line.map(plain).join("").trim());
  if (strings.some((line) => !line)) return false;
  // A repeated bold entry or label is structural, not a hard-wrapped sentence.
  const repeatedLabel = lines.every(([first], i) =>
    (first?.type === "strong" && (lines.length >= 3 || /[：＝→—]$/.test(plain(first)) || lineIsStandalone(first, strings[i]))) ||
    /^[^：＝→—。！？]{1,24}[：＝→—]/u.test(strings[i]));
  const likeNames = strings.every((line) => line.length <= 32 && !/[。！？、，；：]$/u.test(line));
  return repeatedLabel || (likeNames && (strings.length >= 3 ||
    strings.every((line) => /^(?:\p{Regional_Indicator}{2}|\p{Extended_Pictographic})/u.test(line))));
}

export function formatCountryMarkdown() {
  return (tree: Root, file: { value: unknown }) => {
    repairInline(tree, String(file.value));
    const nodes = joinDetachedPhrases(tree.children);
    const result: RootContent[] = [];
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      if (node.type !== "paragraph") {
        result.push(node);
        continue;
      }
      const [first] = node.children;
      if (node.children.length === 1 && first?.type === "strong" &&
          first.children.length === 1 && first.children[0].type === "text" &&
          first.children[0].value.includes("\n")) {
        const lines = first.children[0].value.split("\n");
        const items = lines.map((value) => value.trim());
        const diagram = items.some((value) => diagramLine.test(value));
        if (diagram) {
          result.push(paragraph(lines.flatMap((value, j) =>
            j ? [{ type: "break" }, strong(value)] : [strong(value)])));
        } else {
          result.push(list(items.map((value) => [strong(value)])));
        }
        continue;
      }
      const lines = splitSoftLines(node.children);
      if (lines.length > 1 && lines.some((line) => diagramLine.test(line.map(plain).join("").trim()))) {
        result.push(withLineBreaks(lines));
      } else if (lines.length > 1 && isShortSeries(lines)) {
        result.push(list(lines));
      } else if (lines.length === 2 && lines[0].length === 1 && lines[0][0].type === "strong" && lines[1].length &&
                 !/[：:。！？、]$/.test(plain(lines[0][0]))) {
        // A bold place/dish name followed by its description, not two unrelated paragraphs.
        result.push(paragraph([...lines[0], text("："), ...lines[1]]));
      } else {
        result.push(node);
      }
    }
    tree.children = result;
  };
}
