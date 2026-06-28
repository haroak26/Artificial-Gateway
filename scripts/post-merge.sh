#!/bin/bash
set -e
bash "$(dirname "$0")/adtention-backup.sh" restore
npm install
npm run db:push
