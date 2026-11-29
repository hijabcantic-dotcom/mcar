#!/usr/bin/env bash
set -euo pipefail
umask 077
export LC_ALL=C

app_dir=/opt/mcar-lead
primary_env=/etc/mcar-lead/mcar-lead.env
env_dir=/etc/mcar-lead/stores
data_root=/var/lib/mcar-lead-stores
backup_root=/var/backups/mcar-lead/stores
caddy_dir=/etc/caddy/stores
caddyfile=/etc/caddy/Caddyfile
domain=mechanichead.com
dry_run=false

die() { printf '%s\n' "$*" >&2; exit 1; }

usage() {
  cat >&2 <<'USAGE'
Usage: provision-store.sh [--dry-run] create <slug> <owner_email> [port]
       provision-store.sh list
       provision-store.sh status <slug>
       provision-store.sh remove <slug> [--purge]
USAGE
  exit 2
}

store_paths() {
  slug=$1
  [[ $slug =~ ^[a-z0-9][a-z0-9-]{1,24}$ ]] || die 'Store slug must be 2–25 lowercase letters, digits or hyphens and start with a letter or digit.'
  case "$slug" in
    www|test|api|mail|primary) die "Reserved store slug: $slug" ;;
  esac
  host="$slug.$domain"
  unit="mcar-lead-store@$slug.service"
  env_file="$env_dir/$slug.env"
  data_dir="$data_root/$slug"
  backup_dir="$backup_root/$slug"
  snippet="$caddy_dir/$slug.caddy"
}

lock_stores() {
  [[ $EUID -eq 0 ]] || die 'Run as root (sudo).'
  exec 9>/run/lock/mcar-lead-stores.lock
  flock -x 9
}

port_in_use() {
  local candidate=$1 file listeners
  for file in "$env_dir"/*.env; do
    [[ -f $file ]] || continue
    if grep -qx "PORT=$candidate" "$file"; then return 0; fi
  done
  if command -v ss >/dev/null; then
    listeners=$(ss -H -ltn "sport = :$candidate") || die 'Could not inspect listening ports with ss.'
    [[ -n $listeners ]]
  elif $dry_run && command -v lsof >/dev/null; then
    lsof -nP -iTCP:"$candidate" -sTCP:LISTEN >/dev/null 2>&1
  else
    $dry_run || die 'Install iproute2 to check listening ports.'
    return 1
  fi
}

choose_port() {
  local requested=$1
  if [[ -n $requested ]]; then
    [[ $requested =~ ^[0-9]{1,5}$ ]] || die "Invalid port: $requested"
    port=$((10#$requested))
    (( port >= 1024 && port <= 65535 && port != 3000 )) || die "Invalid or reserved port: $port"
    if port_in_use "$port"; then die "Port already in use: $port"; fi
  else
    for ((port=3001; port<=65535; port++)); do
      if ! port_in_use "$port"; then return; fi
    done
    die 'No free port available.'
  fi
}

print_checklist() {
  printf '\nNamecheap → Domain List → %s → Advanced DNS → Host Records\n' "$domain"
  printf '  Type: A Record\n  Host: %s\n  Value: %s\n  TTL: Automatic\n' "$slug" "$public_ip"
  printf '\nGoogle Cloud → OAuth web client → Authorized redirect URIs\n'
  printf '  https://%s/api/auth/google/callback\n' "$host"
  printf '\nAfter DNS and HTTPS are ready: https://%s/login\n' "$host"
}

resolve_public_ip() {
  public_ip=${MCAR_STORE_PUBLIC_IPV4:-}
  if [[ -z $public_ip ]] && ! $dry_run; then
    public_ip=$(getent ahostsv4 "$domain" | awk 'NR == 1 { print $1 }') || true
  fi
  if [[ -z $public_ip ]] && $dry_run; then
    public_ip='<server public IPv4>'
    return
  fi
  [[ $public_ip =~ ^([0-9]{1,3}\.){3}[0-9]{1,3}$ ]] || die 'Set MCAR_STORE_PUBLIC_IPV4 to the server’s public IPv4 address.'
  local a b c d octet
  IFS=. read -r a b c d <<< "$public_ip"
  for octet in "$a" "$b" "$c" "$d"; do
    ((10#$octet <= 255)) || die "Invalid public IPv4 address: $public_ip"
  done
  public_ip="$((10#$a)).$((10#$b)).$((10#$c)).$((10#$d))"
}

write_store_env() {
  local key=$1
  # Use systemd's EnvironmentFile parser so quoted and multiline values survive copying.
  systemd-run --quiet --wait --pipe --collect --property="EnvironmentFile=$primary_env" /usr/bin/node -e '
    const shared = ["RESEND_API_KEY", "CRM_EMAIL_FROM", "GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET",
      "CRM_SUPPORT_LINE_URL", "CRM_SUPPORT_EMAIL"];
    for (const key of shared) {
      const value = process.env[key];
      if (value !== undefined) console.log(key + "=\"" + value.replace(/["\\\x60]/g, "\\$&") + "\"");
    }
  '
  printf 'NODE_ENV=production\nPORT=%s\nCRM_DATABASE_URL=file:%s/mcar.sqlite\n' "$port" "$data_dir"
  printf 'CRM_TRUST_PROXY=1\nCRM_PUBLIC_ORIGIN=https://%s\nCRM_OWNER_EMAIL=%s\n' "$host" "$owner"
  printf 'CRM_MAIL_SETTINGS_KEY=%s\n' "$key"
}

reload_caddy() {
  caddy validate --config "$caddyfile" --adapter caddyfile && systemctl reload caddy
}

create_store() {
  [[ $# -ge 2 && $# -le 3 ]] || usage
  store_paths "$1"
  owner=$2
  local email_pattern='^[A-Za-z0-9._%+-]+@[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?(\.[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?)+$'
  local owner_local=${owner%@*}
  [[ ${#owner} -le 254 && ${#owner_local} -le 64 && $owner =~ $email_pattern && $owner_local != .* && $owner_local != *. && $owner_local != *..* ]] || die 'Invalid owner email address.'
  if ! $dry_run; then lock_stores; fi
  [[ ! -e $env_file && ! -e $snippet && ! -e $data_dir && ! -e $backup_dir ]] || die "Store $slug already exists or has retained data."
  choose_port "${3:-}"
  resolve_public_ip
  if $dry_run; then
    printf 'Dry run: create %s for %s on 127.0.0.1:%s\n' "$host" "$owner" "$port"
    printf '  Environment: %s\n  SQLite: %s/mcar.sqlite\n  Caddy: %s\n  Service: %s\n' "$env_file" "$data_dir" "$snippet" "$unit"
    print_checklist
    return
  fi

  [[ -r $primary_env && -r $caddyfile && -f $app_dir/.next/BUILD_ID ]] || die 'Install the built app, primary environment and Caddyfile first.'
  systemctl daemon-reload
  [[ $(systemctl show -p LoadState --value "$unit") == loaded ]] || die 'Install deploy/mcar-lead-store@.service first.'
  install -d -m 0700 "$env_dir"
  install -d -m 0755 "$data_root" "$caddy_dir"
  local key
  key=$(openssl rand -base64 32)
  local tmp_env='' tmp_caddy='' reload_attempted=false start_attempted=false
  rollback_create() {
    trap - EXIT
    if $start_attempted; then
      systemctl disable --now "$unit" || true
      printf 'Store files retained at %s and %s. Inspect the unit and restart it, or run remove.\n' "$data_dir" "$env_file" >&2
    else
      rm -f -- "$env_file"
      rm -rf -- "$data_dir"
    fi
    rm -f -- "$tmp_env" "$tmp_caddy" "$snippet"
    if $reload_attempted; then reload_caddy || true; fi
  }
  trap 'rollback_create' EXIT
  tmp_env=$(mktemp "$env_dir/.$slug.XXXXXX")
  write_store_env "$key" > "$tmp_env"
  install -d -o mcar -g mcar -m 0700 "$data_dir"
  (cd "$app_dir" && runuser -u mcar -- env -i PATH=/usr/bin:/bin CRM_DATABASE_URL="file:$data_dir/mcar.sqlite" /usr/bin/npm run db:migrate)
  mv -- "$tmp_env" "$env_file"

  tmp_caddy=$(mktemp "$caddy_dir/.$slug.XXXXXX")
  cat > "$tmp_caddy" <<CADDY
$host {
	encode zstd gzip
	reverse_proxy 127.0.0.1:$port {
		header_up X-Real-IP {remote_host}
		header_up X-Request-Id {http.request.uuid}
	}
}
CADDY
  chmod 0644 "$tmp_caddy"
  mv -- "$tmp_caddy" "$snippet"
  caddy adapt --config "$caddyfile" --adapter caddyfile | /usr/bin/node -e '
    const {apps} = JSON.parse(require("node:fs").readFileSync(0, "utf8"));
    if (!Object.values(apps?.http?.servers ?? {}).some(server =>
      server.routes?.some(route => route.match?.some(match => match.host?.includes(process.argv[1]))))) {
      console.error("The Caddyfile does not import the store snippet.");
      process.exitCode = 1;
    }
  ' "$host"
  reload_attempted=true
  reload_caddy
  start_attempted=true
  systemctl enable --now "$unit"
  local attempt
  for ((attempt=0; attempt<20; attempt++)); do
    if curl --fail --silent --max-time 1 -H "Host: $host" "http://127.0.0.1:$port/api/health" >/dev/null; then
      trap - EXIT
      printf 'Created %s on 127.0.0.1:%s\n' "$host" "$port"
      print_checklist
      return
    fi
    sleep 1
  done
  die "The store did not pass its health check. Run journalctl -u $unit."
}

list_stores() {
  local file name port_line status
  printf '%-25s %-6s %s\n' STORE PORT SERVICE
  for file in "$env_dir"/*.env; do
    [[ -f $file ]] || continue
    name=${file##*/}
    name=${name%.env}
    port_line=$(awk -F= '$1 == "PORT" {print $2; exit}' "$file")
    status=$(systemctl is-active "mcar-lead-store@$name.service") || true
    printf '%-25s %-6s %s\n' "$name" "$port_line" "${status:-unknown}"
  done
}

remove_store() {
  local purge=false
  if [[ ${1:-} == --purge ]]; then purge=true; shift; fi
  [[ $# -ge 1 && $# -le 2 ]] || usage
  store_paths "$1"
  if [[ $# -eq 2 ]]; then [[ $2 == --purge ]] || usage; purge=true; fi
  lock_stores
  [[ -e $env_file || -e $snippet || -e $data_dir || -e $backup_dir ]] || die "Store not found: $slug"
  [[ ! -L $data_dir && ! -L $data_dir/mcar.sqlite ]] || die "Resolve the unexpected symlink in $data_dir before removing the store."
  if [[ -e $env_file || -e $snippet ]]; then systemctl disable --now "$unit"; fi
  if ! $purge && [[ -e $env_file || -f $data_dir/mcar.sqlite && ! -d $backup_dir/removed ]]; then
    install -d -m 0700 "$backup_dir" "$backup_dir/removed"
    if [[ -e $env_file ]]; then install -m 0600 "$env_file" "$backup_dir/removed/store.env"; fi
    if [[ -f $data_dir/mcar.sqlite ]]; then
      /usr/bin/node "$app_dir/deploy/backup-sqlite.mjs" --source "$data_dir/mcar.sqlite" --out-dir "$backup_dir/removed" --keep 14
    fi
  fi
  if [[ -e $snippet ]]; then
    local disabled="$caddy_dir/.$slug.disabled"
    mv -- "$snippet" "$disabled"
    if reload_caddy; then
      rm -f -- "$disabled"
    else
      mv -- "$disabled" "$snippet"
      reload_caddy || true
      die "Caddy reload failed. The store remains stopped and its configuration was retained."
    fi
  fi
  rm -f -- "$env_file"
  if $purge; then
    rm -rf -- "$data_dir" "$backup_dir"
    printf 'Removed %s and purged its local database and backups.\n' "$slug"
  else
    printf 'Removed %s. Database retained at %s and archived backups under %s.\n' "$slug" "$data_dir" "$backup_dir"
  fi
}

if [[ ${1:-} == --dry-run ]]; then dry_run=true; shift; fi
command=${1:-}
[[ $# -gt 0 ]] || usage
shift
if $dry_run && [[ $command != create ]]; then usage; fi
case "$command" in
  create) create_store "$@" ;;
  list) [[ $# -eq 0 ]] || usage; list_stores ;;
  status) [[ $# -eq 1 ]] || usage; store_paths "$1"; systemctl status --no-pager "$unit" ;;
  remove) remove_store "$@" ;;
  *) usage ;;
esac
