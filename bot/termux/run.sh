#!/data/data/com.termux/files/usr/bin/bash
# Entry point for cron: cron starts with a bare environment, so set PATH explicitly.
export PATH="/data/data/com.termux/files/usr/bin:$PATH"
cd "$(dirname "$(readlink -f "$0")")/.." || exit 1
mkdir -p data
exec python run.py "$@" >> data/cron.out 2>&1
