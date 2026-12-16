# 焼肉うるとら｜SEO公開切替・確認ファイル

監査日：2026年12月16日（日本時間）  
対象：[公開サイト](https://soraworksq.github.io/naebayakiniku/) ／ [元の index.html](https://github.com/soraworksq/naebayakiniku/blob/main/index.html)

**この変更は確認用ブランチでのみ準備します。開店まで検索エンジンへの登録は許可しません。**  
検索結果への掲載を止めても、URLを知っている人のアクセスを禁止するものではありません。

## 現行サイトで確認した問題

| 項目 | 変更前 | 確認用の修正 |
| --- | --- | --- |
| インデックス | noindex,nofollow | 開店前は noindex,follow、公開時は index,follow,max-image-preview:large |
| robots.txt | Disallow: / | クローラーが HTML の noindex を読めるよう Allow: / |
| SNS画像 | 旧 chatgpt.site の hero.webp | 現行サイト上の assets/seo-og.jpg（1200×630px、既存画像をトリミング） |
| 言語 | 同じURLでJS切替 | 4言語の個別URL・相互 hreflang・各言語の canonical |
| 構造化データ | 未設定 | Restaurant、WebSite、WebPage |
| サイトマップ | 未設定 | 4言語URLの公開時用 XML を準備。公開モードで sitemap.xml を生成 |
| OGP/Xカード | 一部のみ | 4言語のタイトル、説明、正規URL、画像代替テキストなど |

GitHub Pagesのプロジェクトサイトは /naebayakiniku/ 配下です。ドメイン直下（soraworksq.github.io/robots.txt）の robots.txt が適用されるため、このリポジトリ内の robots.txt だけには依存しません。HTMLのメタタグが開店前の主要な制御手段です。もしドメイン直下に別の制限がある場合は公開時に確認してください。

## 4言語の公開予定URL

| 言語 | URL |
| --- | --- |
| 日本語 | https://soraworksq.github.io/naebayakiniku/ |
| English | https://soraworksq.github.io/naebayakiniku/en.html |
| 简体中文 | https://soraworksq.github.io/naebayakiniku/zh-hans.html |
| 繁體中文 | https://soraworksq.github.io/naebayakiniku/zh-hant.html |

サーバーから返すHTML本体も翻訳しました。既存のデザイン、メニュー検索、税込表示、食べたいリストを維持し、言語選択は各言語のURLに移動します。フッターに言語リンクを追加しました。JavaScriptが無効な環境にも、全メニューの名称と価格を表示する代替表示を用意しています。

## 営業情報の確認（公開前に店側でチェック）

構造化データに使用した情報は、現在の公式サイトで確認できるもののみです。

- [x] 店名：焼肉うるとら / Yakiniku Ultra
- [x] 住所：〒949-6212 新潟県南魚沼郡湯沢町 三国181-1 J-TRIP 本館2F
- [x] 料理の種類：焼肉
- [x] メニュー、[Googleマップ](https://share.google/6Ygx5VKJA5oO0uWtR) へのリンク
- [ ] 営業開始日・開店告知（現行HTML上では準備中）
- [ ] 営業時間、定休日・季節休業、ラストオーダー
- [ ] 予約方法と電話番号（営業情報として公開できるもの）
- [ ] 駐車場情報、支払方法、アレルゲン情報（確定した項目のみ）
- [ ] 来店時点のメニュー・価格、写真表示
- [ ] Googleビジネスプロフィールの店舗名・住所・営業時間と一致
- [ ] 4言語の表記一致、ヘッダー・アクセス・FAQ・フッター・サイト説明の「開店準備中」表示を実情に合わせて更新
- [ ] 必要に応じて英語・中国語訳を app.js の翻訳辞書にも反映

未確認の営業日、営業時間、電話番号、予約、評価、口コミ数、価格帯、位置座標は構造化データに追加していません。SNS画像は既存の料理イメージであり、店舗や実際の盛り付けを撮影した写真ではありません。サイトの写真の注意書きを維持しています。

## 公開前・公開時の操作

**現在は開店前モード。** 設定は `seo-publication.json` 内の `"publication": "preopen"` です。4ページの robots メタは `noindex,follow` になります。`seo/sitemap-launch.xml` は公開時の確認用で、まだ Search Console に送信しません。

実際の営業時間などを店側で確認し、必要なサイト本文・翻訳を修正した後：

1. `seo-publication.json` の `"publication": "preopen"` を `"publication": "public"` に変更する。
2. リポジトリのルートで以下を実行する（Python 3.10以上、追加パッケージ不要）。
   ```sh
   python3 scripts/build_seo.py --confirm-launch
   python3 scripts/check_seo.py
   ```
3. 4ページの robots が `index,follow,max-image-preview:large` になり、`sitemap.xml` と sitemap 指定付きの robots.txt が生成されることを確認する。
4. 変更差分を確認して、実際のサイト公開先（main）に反映する。
5. 公開後、各言語URLのHTTP 200、画像の表示、モバイル画面、言語選択、メニュー機能、OGP、構造化データを確認する。
6. Google Search Console で `https://soraworksq.github.io/naebayakiniku/` のURLプレフィックスを登録・所有権確認し、`https://soraworksq.github.io/naebayakiniku/sitemap.xml` を送信する。各ページのURL検査から再クロールをリクエストする。
7. Googleビジネスプロフィールのウェブサイト欄を公式URLに設定し、店舗情報を揃える。開店後の検索掲載日や順位は保証されません。

再び検索登録を止める場合： `publication` を `preopen` に戻して `python3 scripts/build_seo.py` を実行し、確認後に反映してください（既に登録された検索結果の削除は再クロールまで時間がかかります）。

## メンテナンス

日本語 `index.html`（data-ja / data-en 属性）、`app.js`（翻訳辞書）、`menu-data.js` を編集した場合も、同じビルダーで言語ページとサイトマップを再生成してください。生成された英語・中国語ページを直接編集すると再生成で上書きされます。公開モードのまま再生成する場合は `--confirm-launch` が必要です。

- Google [多言語サイト](https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites)・[hreflang](https://developers.google.com/search/docs/specialty/international/localized-versions)
- Google [noindex](https://developers.google.com/search/docs/crawling-indexing/block-indexing)・[robots.txtの設置場所](https://developers.google.com/crawling/docs/robots-txt/create-robots-txt)
- Google [店舗構造化データ](https://developers.google.com/search/docs/appearance/structured-data/local-business)・[サイトマップ](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)
- [Open Graph](https://ogp.me/)
