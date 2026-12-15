# World Explorer

世界の国々を探索するアプリの開発用リポジトリです。トップページ `/` に、ローカルの境界データを使う地球儀を表示します。地図の読み込みは同じサイト内で完結します。

## ローカル開発

Node.js 24.x と npm 11.x を使用します。静的ビルドの確認には Python 3 も必要です。以下のコマンドはリポジトリのルートで実行してください。

```sh
node --version
npm --version
export NEXT_TELEMETRY_DISABLED=1
npm ci
npm run dev -- --hostname 127.0.0.1
```

ブラウザーで [http://127.0.0.1:3000/](http://127.0.0.1:3000/) を開きます。明るい青の海と淡い象牙色の陸地を描いた地球儀が表示されます。マウスでドラッグすると回転します。タッチ画面では 2 本指で移動し、ピンチで拡大・縮小できます。1 本指はページのスクロールに使えます。拡大・縮小ボタンも利用できます。WebGL を利用できない場合は、地図の位置に案内が表示されます。

地球儀の国をタップまたはクリックすると、選択した国をオレンジ色で強調し、地図の下にカードを表示します。国名を日本語または英語で入力し、候補をタップするか上下キーで選んで Enter で確定すると、その国へ移動します。Esc で入力を取り消せます。動きを減らす設定では即座に移動します。WebGL が使えない場合も検索とカードを利用できます。カナダの基本情報は提供された原稿からの暫定抜粋です。

## 型チェックと静的ビルド

開発サーバーを `Ctrl+C` で停止し、以下を実行します。

```sh
export NEXT_TELEMETRY_DISABLED=1
npm run typecheck
npm run build
python3 -m http.server 4173 --bind 127.0.0.1 --directory out
```

[http://127.0.0.1:4173/](http://127.0.0.1:4173/) を開くと、`out/` に出力された静的ページを確認できます。確認後は `Ctrl+C` で停止します。

## 地図データ

Natural Earth Vector のリリースタグ `v5.1.2` に含まれる Admin 0 – Countries（両縮尺ともデータセット版 5.1.1）を使っています。形状はそのままに、選択用の ADM0_A3 を code として残し、ほかの属性とコレクションのメタデータを除いて `public/data/` に同梱しています。Natural Earth の標準データは実効支配に基づく境界を表示します。[パブリックドメイン利用条件](https://www.naturalearthdata.com/about/terms-of-use/)

| 縮尺 | 読み込み | 地物数 | 非圧縮 | gzip（レベル 6） | 出典 |
| --- | --- | ---: | ---: | ---: | --- |
| 1:110m | 初回 | 177 | 259,178 B | 95,048 B | [GeoJSON](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_110m_admin_0_countries.geojson) · [版](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/110m_cultural/ne_110m_admin_0_countries.VERSION.txt) |
| 1:50m | ズーム 3 以上に到達後 | 242 | 2,279,476 B | 828,137 B | [GeoJSON](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_50m_admin_0_countries.geojson) · [版](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/50m_cultural/ne_50m_admin_0_countries.VERSION.txt) |

国・地域の一覧は 1:50m の NAME_JA と NAME_EN を使用し、両縮尺の ADM0_A3 を共通キーにしています。移動先は同じ版の LABEL_X・LABEL_Y を使い、領域外の 10 件は最大ポリゴンの内部点に補正しています。詳しい境界を読み込んでいる間も地球儀を操作できます。取得に失敗した場合は、そのまま 1:110m の境界を表示します。gzip の列は配信時に圧縮する場合の比較値です。

同梱 GeoJSON の SHA-256

- 1:110m `e3de38b78a62cb87979f9805d72fe2237a0f639124c0cedabd7d3ad4689e90d4`
- 1:50m `f835f3da1bbf56b856f550b519e241b6da1174d9ff2562707d16061f9c632279`

## 国の記事を追加

[コピー用テンプレート](templates/country.md) を `content/countries/<iso2>.md` にコピーします。ファイル名は ISO 3166-1 alpha-2 の小文字、YAML の `iso2` は同じコードの大文字です。コード編集や国別の画像・地図ファイルは不要です。 `npm run build` で `/countries/<iso2>/` に静的出力します。トップには記事リンクを全件並べず、地球儀との ID が一致する場合に、地球儀または国検索で選んだ国のカードに記事リンクを表示します。原稿を削除して再ビルドすると記事とリンクは消えます。

必須項目は `iso2`、`name`、作成日 `created`（YYYY-MM-DD）、本文の最初の H1 です。 `iso3` を指定すると同じコードの Natural Earth 地物に接続します。異なる場合だけ `mapId` に `app/countries.json` のキーを指定します。対応する粗い境界がない国は位置図なしで表示します。国旗は ISO2 から FlagCDN を使用します。

地域・首都・人口・面積・旅行情報・観光地は任意です。人口は比較可能な年次と母集団、面積は陸地／内水などの範囲を `basis` に記し、HTTPS の出典を付けます。順位は同じ定義で確認できる場合だけ入れます。旅行難易度は個人評価ではなく編集上の目安です。対象の旅程と各理由を明記し、変動する情報は出典を案内します。

写真は最大4件。利用条件を確認した無料 Unsplash または Wikimedia Commons の HTTPS 画像・元ページ URL・代替テキストを指定します。画像は実際の 4:3 枠で確認してください。画像をローカル保存せず、本文に生 HTML を入れません。`## 観光地` と `## 旅行情報` の直後に任意の対応データが表示されます。本文には同じ表や数値を再記載しないでください。

カナダの記事は `content/countries/ca.md` が唯一の入力です。ルートの `canada.md` は移行前の手元原稿として保持しており、アプリは読み込みません。
