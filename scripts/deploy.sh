#!/usr/bin/env bash
# Deploy the built site + OEIS data to S3/CloudFront.
#
# Run from the repo root:  bash scripts/deploy.sh
#
# Prerequisites: `npm run build:data` has generated public/data/, and the AWS
# CLI is configured for the account that owns the bucket below.
set -euo pipefail

BUCKET=ulam-briansheppard-com
DISTRIBUTION=E24RI80DXLMTA4
INDEX_KEY=data/search-index.txt
# The Chinese page's index (A-number, Chinese name, English name). Absent until
# the names pipeline has run; the upload loop below skips it then.
INDEX_KEY_ZH=data/search-index.zh.txt

# The OG card is a stored PNG while the landing hero is a live render, so the
# two drift apart whenever the hero gallery entry changes. Regenerating needs
# a browser (it reuses the real render path), so it cannot happen here -- this
# is the reminder. See README "Social preview card".
if [ ! -f public/og-card.png ]; then
  echo "WARNING: public/og-card.png is missing; social previews will 404." >&2
  echo "         Regenerate: npm run dev, then open /?ogcard" >&2
fi

echo "==> building"
npm run build

echo "==> syncing dist/ to s3://$BUCKET/"
# The search index is excluded here and uploaded separately, pre-compressed:
# CloudFront only auto-compresses responses up to 10 MB, and this file is far
# larger, so a plain sync would serve ~39 MB of uncompressed text on the first
# search. Uploading the gzipped bytes under the same key with
# Content-Encoding: gzip cuts that to ~7 MB and browsers decompress it
# transparently.
#
# No --delete: assets are content-hashed, so a deploy publishes new filenames
# rather than overwriting old ones. Deleting the old ones immediately breaks
# any browser mid-session - it is still holding the previous index.html and
# will request the worker chunk that just vanished, which surfaces as an
# ensemble that never finishes rather than a clean error. Stale hashed assets
# cost almost nothing; prune them deliberately, not on every deploy.
# OrbitControls alone only catches three.js's own controls module; a dev
# file that imported three's core (a BufferGeometry, a Line, a raw material)
# without ever touching OrbitControls would leave that string out of the
# bundle entirely and slip past this check. Every THREE.* reference three
# itself emits - class names in its own error/warning strings, at minimum -
# so matching that too catches the core library, not just the controls add-on.
if grep -rlE "OrbitControls|THREE\." dist/ > /dev/null; then
  echo "refusing to deploy: three.js reached dist/ (the 3D tool is dev-only)" >&2
  exit 1
fi
aws s3 sync dist/ "s3://$BUCKET/" --exclude "$INDEX_KEY" --exclude "$INDEX_KEY_ZH" --only-show-errors

echo "==> uploading pre-compressed search indexes"
tmps=()
trap 'rm -f "${tmps[@]}"' EXIT
for key in "$INDEX_KEY" "$INDEX_KEY_ZH"; do
  [ -f "dist/$key" ] || { echo "   (no dist/$key; skipping)"; continue; }
  tmp=$(mktemp -t search-index.XXXXXX.gz)
  tmps+=("$tmp")
  gzip -9 -c "dist/$key" > "$tmp"
  aws s3 cp "$tmp" "s3://$BUCKET/$key" \
    --content-encoding gzip \
    --content-type "text/plain; charset=utf-8" \
    --cache-control "public, max-age=86400" \
    --only-show-errors
done

echo "==> invalidating CloudFront"
# MSYS_NO_PATHCONV stops Git Bash on Windows from rewriting the leading-slash
# invalidation paths into Windows paths, which CloudFront rejects.
# /data/* covers the regenerated seq/*.json + meta.json (build:data output,
# synced above along with everything else in dist/) as well as the search
# index - without it, only "/", "/index.html", and the index itself were
# invalidated, so a re-run of build:data (new OEIS sequences, corrected
# metadata) stayed served stale from cache until it happened to expire.
MSYS_NO_PATHCONV=1 aws cloudfront create-invalidation \
  --distribution-id "$DISTRIBUTION" \
  --paths "/" "/index.html" "/zh/" "/zh/index.html" "/zh/*" "/$INDEX_KEY" "/$INDEX_KEY_ZH" "/data/*" \
  --query "Invalidation.Id" --output text

echo "==> done: https://ulam.briansheppard.com/"
