# piyushrajdev.github.io

My portfolio: https://piyushrajdev.github.io

The page opens with a voice call between a person and a bot. You can kill the bot's server while it is talking and hear what the caller hears.

## How the call works

```
server.worker.ts  ──20 ms frames──>  playout.ts  ──>  speaker and canvas
   (killed)                              │
standby worker   <──"from frame 412"─────┘
```

- **The server is a web worker.** It streams audio in real time and stays 6 frames (120 ms) ahead of the speaker.
- **Killing it is `worker.terminate()`.** The page isn't told. It notices because frames stop arriving.
- **300 ms without a frame means dead.** A standby that already has the audio takes over.
- **The server keeps no call state.** The page knows the next unplayed frame and hands it to whichever server is next. That is why a new server can continue mid-word.
- **The silence is counted.** Every 20 ms slot with nothing to play adds to it. With a standby it is usually 140 to 200 ms, because the buffer hides the first 120 ms.
- **A loss while the caller is talking costs nothing.** The bot had nothing to say, so the call moves on.

`playout.ts` holds the rule for what the caller hears in each slot, and has the tests.

## Known limits

- There is no network between these servers, so there is no jitter, no packet loss and no split brain. A real failover takes longer.
- 300 ms is only safe here because of that. On a real network it would declare healthy servers dead.
- Both voices are pre-generated speech (Kokoro, Apache 2.0). No model is answering live.
- Switching tabs ends the call, because browsers slow down timers in hidden tabs.

## Run it

```bash
npm ci
npm run dev
npm test
npm run build   # static site in out/
```

Pushing to `main` lints, tests, builds and deploys to GitHub Pages.

## Where things are

| Path | What it is |
| --- | --- |
| `src/call` | The call: worker, playout, engine, drawing |
| `src/components/Work.tsx` | Case studies |
| `src/demos` | A small working version of each project, using rules copied from its own repository. `solid.ts` is the 3D renderer |
| `src/data/identity.ts` | Contact links |
| `src/app/projects/[slug]` | Forwards old project links |
| `public/Resume.pdf` | The résumé every link points to |
| `tools` | Generates the animation on my GitHub profile |
