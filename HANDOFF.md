# 引き継ぎメモ：求人対応表メーカー（2026-12-09）

## 目的
高校訪問できない企業が、求人票と一緒に郵送する「企業求人 対応表」（A4・片面・白黒）を、企業の担当者が自分で作れるツール。AI・費用ゼロ。URLで共有、PDF出力。

## 公開先
- 画面：GitHub Pages（naito-bot/kyujin-taiouhyo、gh-pages ブランチ＝web/ を subtree split）
- 保存：GAS（miraijob-cs@／scriptId は gas/.clasp.json）、デプロイ AKfycbws6xWIIGjICixsNkoFU7TrpRSgjwXwIGkdmlxSMghIND_pbfeEQJKDGqzGYuYlqnzF（@2）
- データ：共有ドライブ「求人対応表_回答データ」（0AKEnC_cpwcK9Uk9PVA）のシート「回答データ」
- 公開手順：commit → `git push origin main` → `git branch -D gh-pages; git subtree split --prefix web -b gh-pages; git push -f origin gh-pages`。GASは `~/claude-projects/clasp-account.sh work` → gas/ で `clasp push -f` → `clasp deploy -i <上のID>`
- web/index.html の `?v=` 版番号を、更新のたびに上げる（古い控えが使われるため）

## 決まったこと
- 原本の対応表の項目はすべて残す（来校日→送付日、対応者→企業の担当者）
- デザイン：白・黒線のみ、塗りつぶしなし、楕円タグなし、A4に余白を出さない（文字の大きさを自動調整）
- カードは選んで並べ替え可能。4枚以上は段ごとに幅をそろえて余白を出さない
- 先輩社員の声は「」の中だけ太字
- 複数行の貼り付けは、1行ずつ別の項目になる（先輩の声・ひとことは除く）
- デザイン50種類＝骨組み5（標準／左右2段／ストーリー／表が先／数字が主役）×見た目10。初回保存の順にサーバーが番号（0〜49）を振り、データの design に残す。保存前は社名から仮決め
- セキュリティ：鍵はURLの#のみ、シートにはハッシュだけ、一覧取得なし、他社のデータは見えない

## 試しデータ
- tests/sample.json（見本精工）、tests/tateno.json（株式会社舘乃、資料：みらいジョブ求人データ＋11月4日の議事録）
- 印刷確認：`bash tests/render.sh <json> <名前>` → tests/<名前>.png

## 残っている作業
- 回答データのシートから「テスト（削除可）」の行を消す（本人）
- 同意文の削除依頼の連絡先を決める（今は「同社へご連絡ください」）
- 舘乃の募集人数・試験内容・電話番号は資料になく空欄。社名の「舘」と屋号「館」の確認
- 任意：GASの権限を drive→spreadsheets に絞る／「共有URL」と「閲覧用URL」の呼び方
- 任意：デザインを本人が選び直すボタン（今は自動のみ）
