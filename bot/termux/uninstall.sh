#!/data/data/com.termux/files/usr/bin/bash
# Removes the schedule and boot hook; leaves .env and data/ in place.
( crontab -l 2>/dev/null | grep -v '# hushpip-bot' || true ) | crontab -
rm -f "$HOME/.termux/boot/hushpip-bot"
echo "HushPip bot schedule removed."
