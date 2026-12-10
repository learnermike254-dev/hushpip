#!/data/data/com.termux/files/usr/bin/bash
# One-time Termux setup: installs Python + cron, schedules the bot and
# restarts the schedule after a phone reboot (needs the Termux:Boot app).
#   bash termux/setup.sh            # every RUN_INTERVAL_MINUTES from .env (default 30)
#   bash termux/setup.sh 15         # every 15 minutes
set -euo pipefail

BOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$BOT_DIR"

pkg update -y
pkg install -y python cronie termux-tools

if [ ! -f .env ]; then
  cp config.example.env .env
  echo ">> Created $BOT_DIR/.env - fill in GITHUB_TOKEN, GITHUB_REPO, TELEGRAM_* and SITE_URL, then run this script again."
  exit 0
fi

INTERVAL="${1:-$(grep -E '^RUN_INTERVAL_MINUTES=' .env | cut -d= -f2 | tr -dc '0-9')}"
INTERVAL="${INTERVAL:-30}"
if [ "$INTERVAL" -lt 5 ]; then INTERVAL=5; fi
if [ "$INTERVAL" -lt 60 ]; then
  SCHEDULE="*/$INTERVAL * * * *"
else
  SCHEDULE="0 */$((INTERVAL / 60)) * * *"
fi

chmod +x termux/*.sh run.py
python run.py --check || echo ">> Fix the items marked [!!] above; the schedule is installed anyway."

( crontab -l 2>/dev/null | grep -v '# hushpip-bot' || true
  echo "$SCHEDULE $BOT_DIR/termux/run.sh # hushpip-bot" ) | crontab -

mkdir -p "$HOME/.termux/boot"
cat > "$HOME/.termux/boot/hushpip-bot" <<BOOT
#!/data/data/com.termux/files/usr/bin/sh
termux-wake-lock
pgrep -x crond >/dev/null || crond
BOOT
chmod +x "$HOME/.termux/boot/hushpip-bot"

termux-wake-lock || true
pgrep -x crond >/dev/null || crond

echo ">> Scheduled: '$SCHEDULE'. Logs: $BOT_DIR/data/bot.log"
echo ">> Run once now with: bash $BOT_DIR/termux/run.sh"
