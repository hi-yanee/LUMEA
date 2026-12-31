#!/bin/sh
# 업로드용 폴더(deploy/)를 새로 만듭니다.
# 사이트 파일만 복사하고, Mac 숨김 파일·쓰지 않는 원본 영상·이 스크립트는 뺍니다.
# 사용법: 터미널에서  sh build-deploy.sh
set -e
cd "$(dirname "$0")"

rm -rf deploy
mkdir deploy

# 사이트에 필요한 것만 복사
cp index.html deploy/
rsync -a \
  --exclude '.DS_Store' \
  --exclude '제품 영상.mp4' \
  css js assets deploy/

# 보안 헤더 (Netlify, Cloudflare Pages)
cat > deploy/_headers <<'EOF'
/*
  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; media-src 'self'; font-src 'self'; connect-src 'none'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
EOF

# 보안 헤더 (Vercel)
cat > deploy/vercel.json <<'EOF'
{
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        { "key": "Content-Security-Policy", "value": "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; media-src 'self'; font-src 'self'; connect-src 'none'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'" },
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "Referrer-Policy", "value": "no-referrer" }
      ]
    }
  ]
}
EOF

echo "deploy/ 폴더를 만들었습니다."
du -sh deploy
