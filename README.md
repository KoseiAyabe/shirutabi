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

Natural Earth Vector のリリースタグ `v5.1.2` に含まれる Admin 0 – Countries（両縮尺ともデータセット版 5.1.1）を使っています。形状はそのままに、不要な属性とコレクションのメタデータを除いて `public/data/` に同梱しています。Natural Earth の標準データは実効支配に基づく境界を表示します。[パブリックドメイン利用条件](https://www.naturalearthdata.com/about/terms-of-use/)

| 縮尺 | 読み込み | 地物数 | 非圧縮 | gzip（レベル 6） | 出典 |
| --- | --- | ---: | ---: | ---: | --- |
| 1:110m | 初回 | 177 | 257,054 B | 93,887 B | [GeoJSON](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_110m_admin_0_countries.geojson) · [版](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/110m_cultural/ne_110m_admin_0_countries.VERSION.txt) |
| 1:50m | ズーム 3 以上に到達後 | 242 | 2,276,572 B | 826,254 B | [GeoJSON](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_50m_admin_0_countries.geojson) · [版](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/50m_cultural/ne_50m_admin_0_countries.VERSION.txt) |

詳しい境界を読み込んでいる間も地球儀を操作できます。取得に失敗した場合は、そのまま 1:110m の境界を表示します。gzip の列は配信時に圧縮する場合の比較値です。

同梱 GeoJSON の SHA-256

- 1:110m `3a4c126b58cc44b341ea16b7f9ad49872105de3462e3a9a8c58b8bd4291d3fbb`
- 1:50m `13d7b9708ac9ea3fca69e25dff5cd158c95091bba3bca6b718e37eccfe448ac2`
