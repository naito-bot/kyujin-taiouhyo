# 引き継ぎメモ：求人対応表メーカー（2026-12-09 更新）

## 目的
高校訪問できない企業が、求人票と一緒に郵送する「企業求人 対応表」（A4・片面・白黒）を、企業の担当者が自分で作れるツール。AI・費用ゼロ。URLで共有、PDF出力。

## 公開先
- 画面：GitHub Pages（naito-bot/kyujin-taiouhyo、gh-pages ブランチ＝web/ を subtree split）
- 保存：GAS（miraijob-cs@／scriptId は gas/.clasp.json）、デプロイ AKfycbws6xWIIGjICixsNkoFU7TrpRSgjwXwIGkdmlxSMghIND_pbfeEQJKDGqzGYuYlqnzF（@4）
- データ：共有ドライブ「求人対応表_回答データ」（0AKEnC_cpwcK9Uk9PVA）のシート「回答データ」
- 公開手順：commit → `git push origin main` → `git branch -D gh-pages; git subtree split --prefix web -b gh-pages; git push -f origin gh-pages`。GASは `~/claude-projects/clasp-account.sh work` → gas/ で `clasp push -f` → `clasp deploy -i <上のID>`
- web/index.html の `?v=` 版番号を、更新のたびに上げる（古い控えが使われるため）

## 決まったこと
- 原本の対応表の項目はすべて残す（来校日→送付日、対応者→企業の担当者）
- デザイン：白・黒線のみ、塗りつぶしなし、楕円タグなし、A4に余白を出さない（文字の大きさを自動調整）
- カードは選んで並べ替え可能。4枚以上は段ごとに幅をそろえて余白を出さない
- 先輩社員の声は「」の中だけ太字
- 複数行の貼り付けは、1行ずつ別の項目になる（先輩の声・ひとことは除く）
- デザイン25種類＝6要素（並べ方7・見出し5・数字4・表4・枠4・書体2）の組み合わせ。どの2種類も3要素以上ちがう（2026-12-10 本人「5種類ずつ似ている」→50から作り直し）。組み合わせは web/app.js の DESIGNS。初回保存の順にサーバーが番号（0〜24）を振り、データの design に残す。保存前は社名から仮決め
- 見本の画像：design/patterns/（p00〜p24.png と 一覧_デザイン25種類.png）
- 同意文・同意チェックボックスは置かない（コンサル時に事前説明済みのため／本人判断）
- URLの呼び方は「編集用URL」「閲覧用URL」に統一（右上ボタンは「URLを見る」）
- デザインは自動で決めるだけ。担当者が選び直すボタンは作らない（本人判断）
- GASの権限は spreadsheets のみ（Drive 高度なサービスと初期設定用の関数は削除済み。社内メンバーの追加はドライブの画面から）
- セキュリティ：鍵はURLの#のみ、シートにはハッシュだけ、一覧取得なし、他社のデータは見えない

## 試しデータ
- tests/sample.json（見本精工）、tests/tateno.json（株式会社舘乃、資料：みらいジョブ求人データ＋11月4日の議事録）
- 印刷確認：`bash tests/render.sh <json> <名前>` → tests/<名前>.png

## 残っている作業
- なし（テスト行の削除・試しデータの補完は不要と本人確認済み）
- 新しく保存する流れは、権限を絞ったあとまだ実地で試していない（読み取りは確認済み）
