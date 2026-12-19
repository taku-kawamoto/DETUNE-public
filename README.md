# DETUNE

[ブラウザで試す / Open demo](https://taku-kawamoto.github.io/DETUNE-public/)

[日本語](#日本語) · [English](#english) · [起動とテスト / Run and test](#run-and-test)

## 日本語

**情報の価値を、投稿ごとに交換できるSNS**

土曜の朝、駅前のカフェでゆっくり本が読めた。その感想は無料のまま共有できます。さらに詳しい情報を届けたいときだけ、店名と静かな席の選び方を別のオファーにします。小さなフリマのように、どの投稿に何を添え、何と交換するかを投稿者が選びます。

買い手が価格や内容を変えて提案したら、売り手がその版を承認し、買い手が同じ条件に同意して初めて交換が成立します。元の投稿は無料のままです。

[日本語の画面と仕組み](images/DETUNE-JA.png) · [English](#english)

画面上部で言語を切り替えられます。「3つのケースを試す」から、カフェの回答比較、無料投稿からの出品、本の交換を体験できます。回答は選ばず終了することもできます。

**試作版です。** 1人で両方の役を操作します。デモの本人確認と TEST 取引は模擬です。実決済、送金、発送はありません。個人情報や秘密を入力せず、架空のデータだけを使ってください。利用実績や採択を示すものではありません。

## English

**A social network for exchanging the value of information, one post at a time.**

Imagine sharing a quiet Saturday morning at a café near the station. That post stays free. If you want to offer more, you can list the café name and seating tips separately. Like a small flea market, you decide what to offer and what to ask for in return.

A buyer can propose a different price or a smaller set of details. The seller approves that revision and the buyer confirms the same terms before the exchange goes through. The original post stays free.

[English screenshot and guide](images/DETUNE-EN.png) · [日本語](#日本語)

Select English at the top and open **Try three scenarios**. Compare café recommendations, create an offer from a free post, or swap books. You can also decline both recommendations at no cost.

**Prototype only.** One person plays both roles. The demo simulates verification and TEST transactions. No real payments, transfers or shipments occur. Use fictional data only. This prototype makes no claim of market demand or program acceptance.

## Run and test

### ローカル版 / Local simulator

Node.js 24.22 互換の環境で、リポジトリのルートから実行します。模擬モードに鍵や追加パッケージは不要です。<br>
Use Node.js 24.22 or compatible from the project root. The default simulator needs no keys or packages. Leave WORLD_* and NODE_ENV unset.

```sh
node server.mjs
```

Open http://127.0.0.1:3141 and select **模擬確認で始める / Start with simulated verification**. The four scene paths are `/check/cafe`, `/check/buyer`, `/check/seller` and `/check/ports`.

ローカル版の状態はサーバーのメモリにあり、サーバーの再起動で消えます。外部に公開しないでください。<br>
The local server holds simulation state in memory until restart. Keep it on loopback. The optional World ID integration source is separate from the simulated flow. Do not use this prototype for live authentication or commerce.

### 回帰テスト / Regression tests

Python 3.12、Playwright、Chromium を使用します。署名テストは一時的なテスト鍵と模擬応答を使います。<br>
Use Python 3.12, Playwright and Chromium. The optional SDK enables a signing test with temporary synthetic keys and a mocked verifier. Without it, that test is skipped.

```sh
npm ci --prefix world-pkg --ignore-scripts
python -m pip install playwright==1.62.0
python -m playwright install chromium
sh check.sh
```

The suite runs on port 3150 and writes local screenshots to `evidence/`.

### ブラウザ内の静的デモ / Browser-only demo

```sh
npm ci --prefix static --ignore-scripts
node static/build.mjs
python -m http.server 3183 --bind 127.0.0.1 --directory dist
```

Open http://127.0.0.1:3183. In another terminal run `python static/check.py`. Build into a fresh `dist/` each time. Serve only that directory at the origin root, with directory indexes or an index fallback for the four scene paths. A hosted build needs HTTPS. For GitHub Pages, build with `node static/build.mjs /DETUNE-public` and serve the contents of `dist/` under `/DETUNE-public/`.

静的版は投稿や取引をブラウザのメモリだけで処理します。再読み込みで練習内容は消え、言語設定だけが残ります。教材用の架空データは配布コードから参照できます。実際の情報を保護する仕組みではありません。配信元には通常のアクセス記録が残る場合があります。

The static version processes entries in page memory. Reloading clears the exercise. Only the language preference uses local storage. All fictional examples are inspectable in the bundle. The simulation provides no real access control. A host may retain ordinary access logs.

## 権利 / Rights

このリポジトリ独自のコードや画像に新たなライセンスは付与していません。依存パッケージには各提供元の利用条件が適用されます。<br>
No license is granted here for original project code or images. Third-party packages retain their own licenses. The static build preserves the bundled hashing library’s MIT notice.
