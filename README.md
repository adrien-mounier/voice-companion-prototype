# Voice companion: presence and exchange prototype

A prototype for one question: which animated presence, which sounds and which way of exchanging
text and images should the voice companion get? The original spec is [PRD.md](PRD.md).
Everything in it is fictional (the bank, the session, the messages), and the agent is simulated.

**The presence has been decided since the PRD was written. Where this page and the PRD disagree,
this page wins.**

## Open it

Download **`prototype.html`** and double-click it. It opens in Chrome or Edge with no install and
no network: the speech clips are inside the file. Press F11 for full screen.

The orange **Simulation** panel on the right holds every prototype control. Start with
"Play the fictional session", then hide the panel to see the product alone.

`motion-lab.html` opens the same way. It shows the particle presence alone, one state per tab, and
keeps the candidate movements that were compared ("Final set only" switches them back on).

## What was decided after the PRD

For the agent that integrates this into the real companion: these decisions were taken by the PO
on 1 and 2 December 2026, by looking at moving candidates. They replace the PRD's "three
directions" and its quiz.

**The presence is the particle cloud** (direction A). Directions B to E and the quiz are still in
the file, parked: do not integrate them.

**The rule.** The cloud is always a volume in space and always organic. The particles themselves
tell every state. Nothing is added around the cloud (no rings, no orbiting objects) and nothing
flattens or cuts it.

**Three things must be obvious at a glance:** it is speaking, it is working, it needs you. The
other states may be subtle. No recognition score decides anything: the PO's eye does.

**The movements**

| State | Movement | Colour |
| --- | --- | --- |
| Rest, listening | A slowly turning, breathing sphere | cyan |
| Hearing the PO | The sphere stops turning. Each particle keeps a slight drift. Nothing follows the PO's voice | violet |
| Thinking (a message was accepted, nothing runs yet) | "Gathering": the swarm pulls into a dense, restless ball | violet |
| Doing (at least one tool action runs) | "Inhale": streams of particles drawn in from all around, vanishing into the heart | violet |
| Agent speaking | "Lit ripple": each syllable leaves the heart as a soft wave, and its light travels with it. The sphere stops turning | cyan, lit by the voice |
| Needs the PO (question or approval) | "Leaning in": the whole cloud warms and comes closer, then eases back, slowly and repeatedly | amber |
| Voice off | "Ghost": most particles fade out, a faint sparse shell is left drifting | pale cyan |
| Connection lost | "Dispersing": particles drift apart, dim and stop. Unavailable is wider and darker than reconnecting | grey |

- **One base movement at a time**, in this order of priority: connection lost, needs the PO, doing,
  thinking, voice off, rest.
- **The two voices are laid over the base movement.** The agent can speak while it works: the
  ripple and its light run over "Inhale", and the form stops turning while the streams go on.
- **How many actions run is not shown.** Only that it is working. The count stays in the task traces.
- **Hearing is a state, not a meter.** It starts when the PO's speech is detected and holds through
  the short pauses between words (about a third of a second to settle, a second and a half to resume).
- **Speaking follows the real playback level**, syllable by syllable, and an interruption ends it at once.
- **The tempo of the working movements is half of the first draft's**, at the PO's request.
- **Colour:** the cool family, plus amber reserved for "needs the PO". The muted-microphone badge stays.

**Where it is in the code.** `src/prototype.src.html`, the block that starts with `const swarm=`.
Each movement is one short function in `MOVES`; `draw` picks the state, lays the voices over it and
draws. It reads four things from the companion: the state (`S`), the playback level (`P.speak`),
whether the PO is speaking (`S.poSpeaking`), and the two motion intensities (`CFG.rest`, `CFG.act`).

**Still open** (raised with the PO, not decided): whether the drawer that opened by itself should
close by itself once a request is answered; a spoken way to discard a draft; the exact send
phrases; whether the waiting tone repeats.

## What only the PO can still judge

1. **Side screen.** Let the session loop full screen beside the main monitor: is the rest calm, and
   are speaking, working and "needs you" noticed?
2. **Sounds.** Audition the three candidates of each tone and pick a comfortable volume.
3. **Draft and tray** with real content: paste a text and an image, send; copy what the agent hands over.
4. **The real microphone**, switched on in the Simulation panel.

Then press **Copy my settings** in the panel and paste the block to the agent on the work machine.

## For whoever rebuilds or re-checks it

```
uv run --with edge-tts build.py    # builds prototype.html and motion-lab.html from src/ and clips.json
npm install && npx playwright install chromium
node e2e/acceptance.mjs            # the browser-checkable scenarios, report in qa-results/ (about 12 minutes)
QUICK=1 DIRECTIONS=A node e2e/acceptance.mjs   # only the particle presence's states, about a minute
node e2e/gallery.mjs               # still frames of every state, per direction
node e2e/lab-shots.mjs             # one screenshot of the motion lab per state
```

Edit the pages in `src/`, never the built `.html` files at the root. The clips in `clips/` were
generated once from `clips.json` with Microsoft Edge's online voices; a rebuild only goes online if
that script changes.
