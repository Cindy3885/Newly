# Virtual Doula AI: free setup (about 10 minutes, no card)

1. Create a free account at https://dash.cloudflare.com/sign-up (no credit card).
2. Install Node, then in this `worker` folder run: `npm i -g wrangler` and `wrangler login`.
3. Open `wrangler.toml` and set `FIREBASE_PROJECT_ID` (same as `projectId` in `js/config.js`) and `ALLOWED_ORIGINS` (your live site, for example `https://cindy3885.github.io`, no trailing slash, several separated by commas).
4. Run `wrangler deploy`. It prints an address like `https://newly-doula.YOURNAME.workers.dev`.
5. Put that address in `js/config.js` as `doula: { endpoint: "https://newly-doula.YOURNAME.workers.dev" }`, re-upload the site.
6. Test: sign in, open My Virtual Doula, accept the notice and ask a question.

**Limits.** Workers AI is free up to 10,000 "neurons" a day, resetting at 00:00 UTC (02:00 South African time). When it runs out, Newly shows "check back tomorrow" with your Donate button and keeps answering from the library. Each person is also limited to `MAX_PER_HOUR` questions an hour, and each device to 30 AI questions a day.

**If the AI stops answering,** pick another text model from the Workers AI catalogue and put its name in `MODEL` in `wrangler.toml`, then run `wrangler deploy` again.

**Privacy.** The Worker verifies the sign-in, never receives names or emails, and keeps the system prompt on the server.
