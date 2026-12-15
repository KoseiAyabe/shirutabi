import type { Heading, Root, RootContent, Table, TableCell } from "mdast";

export const sections = [
  { name: "文化・食事", icon: "🍽️", id: "culture" },
  { name: "観光地", icon: "📷", id: "sights" },
  { name: "世界遺産", icon: "🏛️" },
  { name: "国旗", icon: "🏳️" },
  { name: "基本情報", icon: "📋" },
  { name: "位置・地理", icon: "🗺️", id: "geography" },
  { name: "主要都市", icon: "🏢" },
  { name: "気候・ベストシーズン", icon: "🌦️" },
  { name: "特徴", icon: "💡" },
  { name: "旅行情報", icon: "✈️", id: "travel" },
  { name: "旅行時の注意点", icon: "🧳" },
  { name: "歴史", icon: "📜" },
  { name: "政治・社会情勢", icon: "⚖️" },
  { name: "経済", icon: "📈" },
  { name: "日本との関係", icon: "🤝" },
  { name: "覚えるべき3ポイント", icon: "📝" },
  { name: "英語で30秒説明", icon: "🗣️", id: "english" },
  { name: "参考リンク・データについて", icon: "🔗", id: "sources" },
];

const omittedRows: Record<string, readonly string[]> = {
  "基本情報": ["人口", "面積", "国際電話番号", "ドメイン"],
  "旅行情報": ["行きたい度", "旅行難易度", "日本からのフライト"],
};

function label(node: Heading | TableCell) {
  return node.children.map((child) => child.type === "text" ? child.value : "").join("");
}

function filterRows(table: Table, omitted: readonly string[]): Table {
  const [header, ...rows] = table.children;
  return {
    ...table,
    children: [header, ...rows.filter((row) => !omitted.includes(label(row.children[0])))],
  };
}

// Presentation only. Keep the original Markdown and unrecognized sections intact.
export function presentCountry(
  order: readonly string[],
  removedRows: Record<string, readonly string[]>,
) {
  return function transform(tree: Root) {
    const introduction: RootContent[] = [];
    const groups: { name: string; nodes: RootContent[] }[] = [];
    let current;
    for (const node of tree.children) {
      if (node.type === "heading" && node.depth === 2) {
        current = { name: label(node), nodes: [node] as RootContent[] };
        groups.push(current);
      } else if (current) {
        const omitted = removedRows[current.name];
        current.nodes.push(node.type === "table" && omitted ? filterRows(node, omitted) : node);
      } else {
        introduction.push(node);
      }
    }
    const position = (name: string) => {
      const index = order.indexOf(name);
      return index === -1 ? order.length : index;
    };
    groups.sort((a, b) => position(a.name) - position(b.name));
    tree.children = [...introduction, ...groups.flatMap((group) => group.nodes)];
  };
}

export const presentNote = () => presentCountry(sections.map(({ name }) => name), omittedRows);
