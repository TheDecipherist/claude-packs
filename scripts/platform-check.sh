#!/bin/sh
# One machine's check of a packed kit: Linux in a container, or a real WSL. Installs the tarball into a throwaway project, and proves
# that doctor passes, that the Go proxy is the one that answers, that a guard refuses, that a plain call passes, and that an update keeps it.
#   sh platform-check.sh thedecipherist-claude-packs-2.0.0.tgz
# Needs node 22+, npm and git. Writes platform-check.txt beside itself and removes its own folders. Sends nothing anywhere.
set -u
[ -f "${1:-}" ] || { echo "usage: sh platform-check.sh <claude-packs tarball>"; exit 2; }
TGZ=$(cd "$(dirname "$1")" && pwd)/$(basename "$1")
OUT=$(pwd)/platform-check.txt
export CLAUDE_PACKS_LSP=off
fails=0
: > "$OUT"
say() { echo "$*" | tee -a "$OUT"; }
row() { # row <name> <wanted> <got>
  if [ "$2" = "$3" ]; then say "PASS  $1"; else say "FAIL  $1 (wanted $2, got $3)"; fails=$((fails + 1)); fi
}
event() { # event <command line for Bash>: the exit code of the project's own PreToolUse hooks for it
  printf '{"hook_event_name":"PreToolUse","tool_name":"Bash","tool_input":{"command":"%s"},"cwd":"%s","session_id":"check"}' "$1" "$P" |
    CLAUDE_PROJECT_DIR=$P sh "$P/.claude/hooks/bin/hook-proxy" 60 > "$P.hook" 2>&1
  echo $?
}
project() { # project <parent folder> <label>
  ROOT=$(mktemp -d "$1/claude-packs-check.XXXXXX") || { row "$2: a folder can be made" yes no; return; }
  P=$ROOT/my-app
  mkdir -p "$P/src" && cd "$P" || return
  git init -q . && echo '{"name":"my-app","version":"1.0.0"}' > package.json && echo 'export const a = 1;' > src/a.ts
  npm install --save-dev --no-audit --no-fund "$TGZ" > "$ROOT/npm.txt" 2>&1
  row "$2: npm install" 0 $?
  KIT="npx --no-install @thedecipherist/claude-packs"
  $KIT init --auto > "$ROOT/init.txt" 2>&1; row "$2: init --auto" 0 $?
  $KIT doctor --fresh > "$ROOT/doctor.txt" 2>&1; code=$?
  row "$2: doctor, every selftest run" 0 $code
  [ $code -eq 0 ] || tail -25 "$ROOT/doctor.txt" >> "$OUT"
  grep -q 'hook path: the proxy' "$ROOT/doctor.txt" && got=yes || got=no
  row "$2: the Go proxy is what runs" yes $got
  row "$2: a plain command passes" 0 "$(event 'ls src')"
  row "$2: a refused command is refused" 2 "$(event 'find . -name a.ts')"
  $KIT daemon status > "$ROOT/daemon.txt" 2>&1
  grep -Eq 'pid[^0-9]*[0-9]+' "$ROOT/daemon.txt" && got=yes || got=no
  row "$2: the resident process is up" yes $got
  t0=$(date +%s%N); i=0; while [ $i -lt 20 ]; do event 'ls src' > /dev/null; i=$((i + 1)); done; t1=$(date +%s%N)
  say "      $2: $(((t1 - t0) / 20000000)) ms a Bash call, mean of 20"
  $KIT update > "$ROOT/update.txt" 2>&1; row "$2: update" 0 $?
  row "$2: still refused after the update" 2 "$(event 'find . -name a.ts')"
  $KIT daemon stop > /dev/null 2>&1
  KEEP=$ROOT; HOOKS=$P/.claude/hooks
}
say "system: $(uname -srm), node $(node --version), git $(git --version | cut -d' ' -f3)"
WSL=no; grep -qi microsoft /proc/version 2>/dev/null && WSL=yes
say "WSL: $WSL"
project "${HOME:?}" "home folder"
if [ $WSL = yes ]; then   # a project on the Windows drive is told to move; nothing is installed there
  mkdir -p /mnt/c/Users/Public/claude-packs-check && cd /mnt/c/Users/Public/claude-packs-check || exit 2
  printf '{"hook_event_name":"SessionStart","cwd":"%s"}' "$(pwd)" | CLAUDE_PROJECT_DIR=$(pwd) node "$HOOKS/run-hooks.mjs" "$HOOKS/wsl-home.mjs" > "$OUT.hook" 2>&1
  grep -q 'Windows drive C:' "$OUT.hook" && got=yes || got=no
  row "Windows drive: the project is told to move" yes $got
  cd / && rmdir /mnt/c/Users/Public/claude-packs-check && rm -f "$OUT.hook"
fi
rm -rf "${KEEP:?}"
say "$([ $fails -eq 0 ] && echo 'ALL PASS' || echo "$fails FAILED")"
exit $fails
