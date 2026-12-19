# DETUNE

[ブラウザで試す / Open demo](https://taku-kawamoto.github.io/DETUNE-public/)

[日本語](#日本語) · [English](#english) · [起動とテスト / Run and test](#run-and-test)

## 日本語

**情報の価値を投稿ごとに交換し、人とAIで知識を育てるSNS**

「土曜の朝、静かに本が読めるカフェは？」。普通の投稿や返信は無料のまま。詳しい席の情報など、本人が交換したいものだけを別のオファーにできる。内容や対価の提案が変わった場合も、双方が同じ条件に合意するまで交換は成立しない。

将来構想は、本人が共有を認めた範囲で、質問・回答・利用条件・使った結果を結び、**次の人が使える知識グラフ**にすること。「人気の店」ではなく「土曜の朝に一人で読書しやすかった席」を、元の体験と条件までたどれる。AIは関連する知識のつながりを提案し、人はそのつながりを確かめ、直し、新しい体験を加える。ユーザーは情報の消費者にとどまらず、何を共有・交換するかを決め、知識を一緒に育てる側にもなる。

**研究仮説：** 同じ情報を文章だけで検索する場合に比べ、グラフでたどれるようにすると、条件の細かい問いに根拠つきで答えやすくなる。架空データで回答の適合度と根拠をたどれた割合を比較する。現行デモで試せるのは投稿と模擬交換までで、知識グラフとその効果は未検証。

[日本語の画面と仕組み](images/DETUNE-JA.png) · [English](#english)

画面上部で言語を切り替えられます。「3つのケースを試す」から、カフェの回答比較、無料投稿からの出品、本の交換を体験できます。回答は選ばず終了することもできます。

**試作版です。** 1人で両方の役を操作します。デモの本人確認と TEST 取引は模擬です。実決済、送金、発送はありません。個人情報や秘密を入力せず、架空のデータだけを使ってください。利用実績や採択を示すものではありません。

## English

**A social network where people exchange information one post at a time and build knowledge together with AI**

“Where can I read in peace over coffee on a Saturday morning?” Ordinary posts and replies stay free. If someone wants to exchange more detailed information, such as which seat was quiet, they can make a separate offer. If the terms change, the exchange only goes through once both people agree to the same version.

The longer-term idea is to link questions, answers, conditions, and what happened when someone used the advice, using only what people agree to share. This creates a **knowledge graph that others can use**. Instead of browsing popular cafés, someone could look for a seat that worked well for reading alone on a Saturday morning and trace the result back to the original experience. AI suggests connections; people verify them, correct them, and add new experiences. Users become more than consumers: they decide what to share or exchange and help build the knowledge that others can use.

**Research hypothesis:** Compared with searching the same information as plain text, following links in a knowledge graph may help people answer specific questions with traceable evidence. A pilot with fictional data would compare answer relevance and the share of answers traceable to their source. The current demo supports posting and simulated exchanges; we have not tested the knowledge graph or its effects.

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
