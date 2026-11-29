#!/usr/bin/env bash
set -euo pipefail
umask 077

backup_script=/opt/mcar-lead/deploy/backup-sqlite.mjs
backup_root=/var/backups/mcar-lead
status=0

[[ $EUID -eq 0 ]] || { printf 'Run as root (sudo).\n' >&2; exit 1; }
exec 9>/run/lock/mcar-lead-stores.lock
flock -x 9

backup() {
  local source=$1 destination=$2
  if [[ ! -f $source || -L $source || -L ${source%/*} ]]; then
    printf 'SQLite source unavailable: %s\n' "$source" >&2
    return 1
  fi
  install -d -m 0700 "$destination" &&
    /usr/bin/node "$backup_script" --source "$source" --out-dir "$destination" --keep 14
}

backup /var/lib/mcar-lead/mcar.sqlite "$backup_root" || status=1
for source in /var/lib/mcar-lead-stores/*/mcar.sqlite; do
  [[ -f $source || -L $source ]] || continue
  store_dir=${source%/*}
  slug=${store_dir##*/}
  backup "$source" "$backup_root/stores/$slug" || status=1
done
exit "$status"
