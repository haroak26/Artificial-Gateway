#!/bin/bash
set -e

SOURCE="$HOME/.local/state/opencode/kv.json"
BACKUP=".opencode/kv-backup.json"
PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"

save() {
  mkdir -p "$PROJECT_ROOT/.opencode"
  cp "$SOURCE" "$PROJECT_ROOT/$BACKUP"
  echo "adtention: saved backup to $BACKUP"
}

restore() {
  if [ -f "$PROJECT_ROOT/$BACKUP" ]; then
    mkdir -p "$(dirname "$SOURCE")"
    cp "$PROJECT_ROOT/$BACKUP" "$SOURCE"
    echo "adtention: restored from $BACKUP"
  else
    echo "adtention: no backup to restore from"
  fi
}

case "${1:-save}" in
  save) save ;;
  restore) restore ;;
  *) echo "Usage: $0 {save|restore}" >&2; exit 1 ;;
esac
