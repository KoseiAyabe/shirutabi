---
# 必須。ファイル名を lowercase iso2 にする（例: ca.md と CA）。
iso2: XX
name: 表示名
created: 2026-01-01
# 読者向けの内容だけを書く。元ノート、ChatGPT、変換・編集の経緯は本文や出典欄に入れない。
# 公開の出典、数値の基準日、渡航前の確認など、読者に必要な注記は残す。
# 以下は任意。値が未確認の項目はコメントのままにする。
# iso3: ISO 3166-1 alpha-3 の大文字
# mapId: ADM0_A3 が iso3 と異なる場合に指定 (app/countries.json のキー)
# region: 地域名
# capital: 首都
# population:
#   value: 正の整数（人）
#   year: 4桁の年
#   basis: 比較時点、推計の種類、対象範囲
#   source: HTTPSの出典URL
#   rank: 同じ母集団と年次で確認した世界順位
#   rankSource: 順位に別の出典がある場合のHTTPS URL
#   note: 集計から除いた地域などの補足
# area:
#   value: 正の整数（km²）
#   basis: 陸地のみ、陸地と内水などの定義
#   source: HTTPSの出典URL
#   rank: 同じ面積定義で確認した世界順位
#   rankSource: 順位に別の出典がある場合のHTTPS URL
# travel:
#   difficulty: 1〜5の編集上の難易度（個人の評価ではない）
#   context: 想定する出発地・旅行期間・訪問地域
#   reasons:
#     - label: 言語
#       text: 難易度の根拠。治安・交通などは各項目に分ける。
#       source: 任意のHTTPS出典URL
# sights:
#   - name: 観光地
#     description: 場所と見どころの短い説明
#     url: 任意のHTTPS案内URL
#     photo:
#       src: 利用条件を確認したUnsplashまたはWikimedia CommonsのHTTPS縮小画像
#       alt: 画像で実際に見える風景
#       source: 利用条件を確認できる元ページのHTTPS URL
---

# 国名｜Country name

短い導入文。

## 文化・食事

食文化や暮らしの説明。

## 観光地

YAML の sights で表示する場合は、必要に応じて短い導入文だけを置きます。

## 位置・地理

特徴的な地理や位置。

## 旅行情報

YAML の travel とは重複しない補足。

## 英語で30秒説明

短い英語の紹介文。

## 参考リンク・データについて

データや本文の出典を HTTPS リンクで記載。写真は最大4件とし、実際の4:3枠で確認します。
