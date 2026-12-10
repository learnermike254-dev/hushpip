# HushPip newswire bot

Runs on an Android phone in Termux. Every cycle it:

1. reads the RSS/Atom feeds in `feeds.json` and keeps fresh stories (`MAX_ITEM_AGE_HOURS`);
2. routes each story to a site category, skips anything already published, and turns up to `MAX_POSTS_PER_RUN` of them into HushPip posts (summary, three takeaways, sentiment, image, source link);
3. commits them to `src/data/posts.json` in the website's GitHub repo, which triggers a new deploy of the site (Vercel or Lovable);
4. posts each story to your Telegram channel once its page on `SITE_URL` is live (failed posts are retried next run).

Only standard-library Python is used, so nothing but `python` needs installing.

## Setup on the phone

1. Install **Termux** and **Termux:Boot** from F-Droid (the Play Store builds are outdated). Open Termux:Boot once.
2. Telegram: create a bot with @BotFather, add it to your channel as an admin allowed to post.
3. GitHub: create a fine-grained token for the website repo only, with **Contents: Read and write**.
4. In Termux:

   ```sh
   pkg install -y git
   git clone https://github.com/learnermike254-dev/hushpip.git hushpip
   cd hushpip/bot
   bash termux/setup.sh          # first run creates .env
   nano .env                     # fill GITHUB_TOKEN and TELEGRAM_*
   bash termux/setup.sh          # checks access and installs the schedule
   ```

5. In Android settings, turn off battery optimisation for Termux so cron keeps running.

`setup.sh 15` schedules every 15 minutes instead of `RUN_INTERVAL_MINUTES`. `bash termux/uninstall.sh` removes the schedule.

## Commands

| Command | Does |
| --- | --- |
| `python run.py --check` | verifies GitHub, Telegram and feed access |
| `python run.py --dry-run` | prints the stories that would be published; changes nothing |
| `python run.py` | one cycle (what cron runs) |
| `python run.py --loop` | runs forever without cron |

Logs: `data/bot.log`. State (published stories, pending Telegram posts): `data/state.json`.

## Feeds and categories

Edit `feeds.json`. Each feed has a default `category`; `routing` keywords move a story to another category (e.g. "Pi Network", "Monero"). The Google News feeds are disabled by default; set `"enabled": true` to use them.

## Tests

```sh
python -m unittest discover -s tests
```
