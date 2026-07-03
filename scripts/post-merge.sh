#!/bin/bash
set -e
bash "$(dirname "$0")/adtention-backup.sh" restore
npm install
if [ -n "$DATABASE_URL" ]; then
  npm run db:push
else
  echo "post-merge: DATABASE_URL not set, skipping db:push"
fi
