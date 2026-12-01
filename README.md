# Voice companion: presence and exchange prototype

A throwaway prototype for one question: which animated presence, which sounds and which way of
exchanging text and images should the voice companion get? The spec is [PRD.md](PRD.md).
Everything in it is fictional (the bank, the session, the messages), and the agent is simulated.

## Open it

Download **`prototype.html`** and double-click it. It opens in Chrome or Edge with no install and
no network: the speech clips are inside the file. Press F11 for full screen.

The orange **Simulation** panel on the right holds every prototype control. Start with
"Play the fictional session", then hide the panel to see the product alone.

## What only the PO can judge

A browser check proves the interactions, the layout and the timing. These stay with you:

1. **Quiz.** For each direction (A, B, C): at least 8 of 10 in both passes. Start it from the panel.
2. **Side screen.** Let the session loop full screen beside your main monitor: is the rest calm, and
   do you notice changes of activity?
3. **Latest message and history.** Is the latest message discreet and still readable from where you sit?
4. **Draft.** Paste a real text and a real image, add an instruction, leave, come back, send.
5. **Tray.** Copy the email and the chart and paste them into another application.
6. **Sounds.** Audition the three candidates of each tone and pick a comfortable volume.
7. **Edge states.** Do voice off, muted, awaiting, reconnecting and unavailable each read at a glance?
8. **Two languages.** Do the French and the English clips both move the presence naturally?
9. **Your microphone.** Switch it on in the panel and speak: does the listening response feel right?

When you have chosen, press **Copy my settings** in the panel and paste the block to the agent on
the work machine.

## For whoever rebuilds or re-checks it

```
uv run --with edge-tts build.py    # builds prototype.html from src/ and clips.json
npm install && npx playwright install chromium
node e2e/acceptance.mjs            # the browser-checkable scenarios, report in qa-results/
node e2e/gallery.mjs               # still frames of every state, per direction
```

Edit `src/prototype.src.html`, never `prototype.html`. The clips in `clips/` were generated once
from `clips.json` with Microsoft Edge's online voices; a rebuild only goes online if that script changes.
