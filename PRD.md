# Voice companion: presence and exchange prototype

Version 0.2, 2026-12-01. Status: **approved for prototyping**. Supersedes v0.1 of the same day.

Owner and acceptance authority: the PO. Every name, message and file in the prototype is fictional.

## Context

The PO works by voice with a coding agent (Codex CLI) on a work laptop, through an existing **voice companion**: a local app with a web page as its screen. It listens to the PO, submits what they say to the agent, and speaks the agent's answers back. It follows the language the PO speaks, French or English, switching between the two within one session. It already supports start/stop voice, interruption by speaking, microphone mute, a global keyboard shortcut, voice/language/pause settings, the agent's native questions and approvals, task traces and access to the agent's artifacts. Its message bridge to the agent carries text only today.

This redesign gives the companion a visual **presence**: an animated figure in the genre of the holographic film assistant (the PO's word is "Jarvis"), as an original design rather than a copy of any film's interface. The PO keeps it full screen on the laptop's own screen, beside their main monitor, and reads its state from the corner of the eye while working elsewhere. The redesign also adds ways to exchange what cannot be said aloud: an image, an exact text to paste.

This prototype is built on a separate machine, isolated from the real companion, with fictional content and simulated agent events. Once the PO has chosen a direction, the agent on the work machine integrates it into the real companion ("After the prototype").

## Build steps

1. Build `prototype.html` to the "Deliverable" rules, meeting every requirement from "Layout" through "Accessibility".
2. Verify it in a real browser at the target size: every scenario a browser can check in "Acceptance scenarios", no console errors, and reduced motion. The step is done when each browser-checkable scenario has passed with evidence.
3. Publish (see "Publishing").
4. Hand the PO the link and the list of scenarios that only they can judge.

## Confirmed decisions

All decisions below were made by the PO, in the interview and the review of 1 December.

| Topic | Decision |
| --- | --- |
| Main usage | Full screen on the laptop's screen beside the main monitor; the PO works elsewhere and interacts occasionally. |
| Display target | Laptop screen, landscape, full screen. Only one layout. |
| Look | Dark background, cool holographic palette. Color only supports state recognition, never carries it alone. |
| Presence | Three directions built and compared: particles, rings, liquid orb. The PO picks one from the blind test. |
| Conversation at rest | The latest message, discreet and readable; full history opens on demand. |
| Panel | A **drawer** rising from the bottom; the presence shrinks into a band at the top. |
| Panel opening | At the PO's request, or when the agent needs the PO's answer. |
| Panel retraction | When the pointer leaves the companion window, after a grace delay; never while pinned, drafting, or a request is pending. |
| Simultaneous activity | A voice-driven primary movement plus a discreet secondary movement for background work. |
| Motion intensity | Calm and alive at rest; clearly expressive during speech and activity. Movement communicates the state without a label. |
| Receipt sound | One soft, brief tone per message the agent actually accepted. |
| Waiting sound | A second soft tone, distinct from the receipt tone, only when the agent waits for the PO with a request it did not speak aloud (an approval). |
| Sound candidates | Three candidates for each tone; the PO chooses by ear. |
| Sending | One shared **draft** gathers text, images and a written or spoken instruction; the PO sends the whole explicitly. |
| Spoken send | A fixed phrase, active only while a draft is open, so the word "send" inside an ordinary sentence never sends. |
| Agent-to-PO exchange | A **tray** labelled "For you" holds what the agent hands over: the texts it marks as meant for the PO, and every image it presents. |
| Languages | The fictional conversation mixes French and English, as real use does. Interface labels stay in English. |
| Voice in the prototype | Real recorded speech clips of the fictional answers drive the speaking movement; the PO's real microphone can be switched on for the listening state. |
| Blind test | A quiz mode, two passes (looking straight at it, then from the corner of the eye); success is at least 8 of 10 in each pass. |
| Delivery | One self-contained file, opened by double-click; published in a public GitHub repository. |

## Deliverable

- **One file, `prototype.html`**, that opens by double-click from disk in current Chrome or Edge, with no network, no install and no external resource: no CDN, no web font, no library loaded at runtime. Everything, the speech clips included, is inline. The work machine may block external resources, and the PO carries the file there by downloading it from the repository page.
- Scripts used at build time (for example to generate the speech clips) may live in the repository next to it. The PO only ever opens `prototype.html`.
- If the browser refuses the microphone from a local file, the prototype says so in the demo panel and everything else keeps working.

## Layout

Design for a laptop screen in browser full screen (F11): from 1280 × 720 to 1536 × 864 CSS pixels, which covers common laptops under Windows display scaling. Landscape only.

**Ambient view**, the resting state:

```
┌──────────────────────────────────────────────────────────┐
│ ⚙ Settings                               🎙 Mic   ⏻ Voice │
│                                                          │
│                      ( presence )                        │
│                                                          │
│         "Latest message, two or three readable lines…"   │
│         [Copy]  [Show all]                               │
│  For you:  [📋 Email to the sponsor]  [🖼 Sprint chart]  ✕ │
└──────────────────────────────────────────────────────────┘
```

**Drawer open:**

```
┌──────────────────────────────────────────────────────────┐
│ ⚙  ( presence, smaller )   For you: [📋 Email] [🖼 Chart]  🎙 ⏻ │
│──────────────────────────────────────────────────────────│
│ History                                          📌   ✕  │
│ You: …                                                   │
│ Agent: …                                                 │
│                                  ↓ New message           │
│ Draft: [🖼 thumbnail ✕] instruction text…  [Attach] [Send]│
└──────────────────────────────────────────────────────────┘
```

- The presence keeps moving in the top band while the drawer is open, so its state stays readable.
- The tray stays visible in both views. It hides when empty.
- The drawer's history gets as many readable lines as the band above leaves; a laptop screen is short, so keep that band compact.
- Settings and detailed task traces live in secondary surfaces, away from the ambient view.

## Presence: three directions

Build all three, switchable from the demo panel. Each keeps one recognizable identity through every state, and tells states apart by movement, direction, rhythm and structure; color only supports.

- **A · Particles.** A cloud of points that breathes, contracts and stretches.
- **B · Rings.** Concentric rings turning at different speeds around a core. The core lends itself to the voice, the outer rings to background work.
- **C · Liquid orb.** A solid form whose outline ripples.

The movement metaphors in "States" are hypotheses for the blind test to confirm or overturn, not accepted artwork.

## States

The companion's state has independent dimensions. A single "busy" flag cannot express them.

- **Input:** voice off · listening · PO speaking · muted
- **Playback:** silent · speaking, driven by the clip's actual envelope, pauses included
- **Work:** idle · processing · executing, with a count of active tool actions so that one finishing action does not stop the movement while others still run
- **Pending request:** none · spoken question · unspoken approval
- **Connection:** connected · reconnecting · unavailable

What the presence shows:

| Observable state | Meaning | Movement to explore |
| --- | --- | --- |
| Voice off | The PO stopped the voice session. | A dormant form, clearly asleep, distinct from muted. |
| Ready / listening | Voice is on and the microphone is live. | An open, calm presence; an inward response when the PO's speech is detected. |
| Processing | A message was accepted; no tool action is running and nothing waits for the PO. The PO calls this "thinking". | A coordinated inward or searching motion, distinct from a loading spinner. |
| Executing | A tool, command or file action is running. | Directed transit or structured rotation that conveys ongoing work. |
| Speaking | Assistant audio is actually playing. | Outward articulation driven by the playback envelope, still during silences. |
| Speaking + executing | Playback overlaps background work. | The voice movement stays primary; a separate restrained layer keeps showing the work. |
| Awaiting the PO | A question or approval needs the PO. | A settled invitation, distinct from processing; the drawer opens. |
| Muted | Input is silenced; speech and work may continue. | A persistent, recognizable microphone cue; voice and work movements carry on independently. |
| Reconnecting / unavailable | The voice connection is recovering or lost. | An interrupted, static form, with a short text explanation and recovery controls. |

Rules:

- **Interruption:** when the PO speaks over the agent, the playback stops and the speaking movement ends at once, without finishing its animation, and the presence moves to listening.
- Movement reflects real playback and real events only. It shows no invented percentages and no fake stages, and during a connection failure it shows the interrupted form, never a generic busy animation.
- With reduced motion, each state keeps a distinguishable static form and a screen-reader status text.

## Sounds

**Receipt tone.** Plays once when the agent has actually accepted a message: after the explicit send, or after the end of a spoken utterance and its successful submission, never at every pause. Key it to the message's identifier, so replayed history, a reconnection, a retry or a progress update never plays it twice for the same message.

**Waiting tone.** Plays when an unspoken approval starts waiting for the PO. A spoken question plays no tone, since the PO already heard it.

For both:

- Three candidates each, with a soft attack and decay and no sharp transient. The proposed duration range to explore is about 180–350 ms. The PO judges timbre and comfort by ear.
- Neither tone masks speech: when assistant audio is playing, the tone waits for the next pause.
- An audition button for each candidate, an independent volume for each tone and a global sound toggle.

## Exchange

**Draft.**

- Accepts pasted text, a pasted clipboard image, an image chosen with a visible button, and drag and drop.
- Shows a preview of everything waiting to be sent, with a remove control on each attachment.
- Takes an instruction, typed or spoken. In the prototype, a demo control simulates a spoken instruction.
- An ordinary pause in speech keeps the draft and its instruction intact.
- Sends through the Send button, Ctrl+Enter, or the spoken send phrase (simulated), each sending everything as one message.
- Hands-free speech works as usual whenever no draft is open.
- Shows acceptance or failure accurately. A simulated failure keeps the draft for correction and retry.
- A message sent while work is running follows the agent's native steering behavior. A pending request keeps its own explicit answer path.

**Tray ("For you").**

- Holds the texts the agent marks as meant for the PO (an email to paste, a command, a query) and every image the agent presents.
- The agent says aloud that it put something there, for example "I've put the email in your tray" or "Je t'ai mis le mail dans le bac".
- A text item copies in one click. An image item copies or downloads in one click, and opens at a useful size.
- When the clipboard refuses, a visible alternative appears: the text selected in a box ready to copy, or the image download.
- Items stay until the PO dismisses them, one at a time or all at once, within the session.

**History.**

- Keeps the agent's full written answers, with formatted text, tables and links. The spoken version may be shorter, and the full answer stays one click away.
- Copy always copies the complete intended text, even when the ambient preview is shortened.
- A new message never moves a passage the PO is reading or selecting. A "New message" control offers the way back to the latest.

## Drawer behavior

- **Opening.** The drawer opens at the PO's request, or by itself when a request is pending. It opens without taking focus away from whatever application the PO is using, and it leaves the draft untouched.
- **Retraction.** When the pointer leaves the companion window, a grace delay starts: 3 seconds by default, tunable. When it ends, the drawer retracts. The pointer coming back cancels it, and moving inside the window never starts it.
- **What keeps it open.** The drawer stays open while it is pinned, while a draft holds anything, while a field has focus, while text is selected, while an image is being inspected, and while a request is pending.
- **Closing.** Closing or retracting keeps the draft and the reading position for the session.
- **Pin.** Pinning keeps the drawer open while the PO works in another application, to compare, read or copy. Unpinning restores retraction.

## Fictional session

Write a fictional work session for the PO of the fictional Example Bank, mixing French and English exchanges. It must pass through every state and use the tray and the draft. For example:

- The PO asks, in French, for an email to the sponsor about the sprint review. The agent processes, executes (reads the fictional backlog), then speaks, and the email text lands in the tray.
- The PO asks, in English, for the sprint burndown chart. Two tool actions overlap, the agent speaks while work continues, and a fictional chart image lands in the tray. Draw it in the page.
- The agent needs an approval to run a command. The waiting tone plays and the drawer opens.
- The agent asks a spoken question in French ("Quelle date pour la démo ?"). The drawer opens and no tone plays.
- The PO pastes an image, adds an instruction and sends. The receipt tone plays.
- The PO mutes the microphone while the agent works, interrupts the agent mid-sentence, and the connection drops and recovers.
- A long answer with a table: the ambient preview is shortened, and Copy copies the full text.

**Speech clips.** Generate the agent's spoken lines as real audio with a free natural voice, one French and one English, for example Microsoft Edge's online voices through the `edge-tts` tool. Send only the fictional script text. If that is unavailable, fall back to the Windows built-in voices, which are English only on this machine. Play the clips through an audio analyser so their envelope drives the speaking movement.

## Demo panel

The prototype's controls sit in a collapsible panel marked "Simulation", visually apart from the product. Everything simulated is triggered or labelled there.

- **Session:** play the fictional session on a loop with randomized timing, so it can run unattended on the side screen; manual buttons for each event and each combination of states.
- **Direction:** A, B or C.
- **Tuning:**
  - receipt and waiting tone, each with three candidates, an audition button and a volume;
  - retraction delay;
  - motion intensity, at rest and in activity;
  - a reduced-motion preview.
- **Microphone:** switch the real microphone on for the listening state.
- **Quiz:** see below.
- **Copy my settings:** copies the chosen values as a short text block: direction, both tone choices and volumes, retraction delay, motion intensities. The PO pastes it to the agent on the work machine. The settings are also remembered between openings when the browser allows it; the prototype works the same without that.

## Quiz mode

The quiz tests whether the PO recognizes the five states that matter most without any label: speaking, processing, executing, speaking + executing, and awaiting the PO.

- It hides every label and the demo panel.
- It plays one state at random for a few seconds, then asks for an answer. The PO answers with one of five buttons or the keys 1 to 5, so they can answer without looking.
- One pass is 10 draws.
- **Pass 1, looking straight at it.**
- **Pass 2, from the corner of the eye.** The quiz asks the PO to look at the main monitor, and a soft cue tells them when to answer.
- At the end, it shows the score for each pass and the confusions (which state was taken for which), for the current direction.
- **Success:** at least 8 of 10 in each pass. A direction that fails gets its confusing movements revised before the PO chooses.

## Accessibility

- Every control is keyboard-accessible, with a visible focus.
- Reading text has adequate contrast on the dark background.
- Status changes are announced to screen readers.
- Recognizing a state never depends on color or motion alone. Error explanations and requests can use text; the motion requirement covers the intuitive recognition of the core activity.

## Out of scope for the prototype

The prototype covers the presence, the exchange and the sounds with simulated events. Left to the real companion:

- the real agent;
- recognition of the PO's speech;
- the global keyboard shortcut;
- any network call at runtime;
- any paid service;
- portrait or mobile layouts;
- keeping conversation content across browser sessions.

## Acceptance scenarios

Each scenario is marked **browser**, **PO**, or both. A browser check proves interactions, layout and timing. It cannot prove human recognition, sound comfort, or real voice and image integration: those stay with the PO.

1. **Quiz** (PO). For each direction, both passes at 8 of 10 or better.
2. **Side screen** (PO). The session loops full screen on the laptop while the PO works on the main monitor: the rest is calm, and changes of activity are noticed.
3. **Latest message and history** (browser, PO). Copy the shortened latest message and get the full text. Open an older exchange; a new message arrives; the reading position holds and "New message" leads back.
4. **Draft** (browser, PO). Paste a text and an image, add an instruction, leave the window, come back to the draft intact, send explicitly: one message, one receipt tone.
5. **Tray** (browser, PO). The agent hands over an email text and a chart image. Each is copied in one click and pasted into another application, then dismissed.
6. **Retraction** (browser). An empty, unpinned drawer retracts after the delay once the pointer has left the window. A pinned drawer, a draft and a pending request each keep it open.
7. **Sounds** (PO, browser). The PO auditions and chooses both tones at a comfortable level. The waiting tone plays for an unspoken approval and not for a spoken question. A simulated replay or reconnection plays no second receipt tone.
8. **Edge states** (browser, PO). Voice off, muted, awaiting the PO, reconnecting and unavailable, interruption, keyboard-only navigation, reduced motion.
9. **Two languages** (PO). The French and English clips both drive a natural speaking movement.

## Publishing

Once the browser checks pass:

- Read every file once more and confirm that it is fictional and that nothing names the PO's employer, colleagues or internal tools.
- Create a **public** GitHub repository named `voice-companion-prototype` under the account `gh` is logged into, and push this folder, `PRD.md` included.
- Give the PO the link to `prototype.html` on the repository page; they download it from there on the work machine.
- Later iterations push to the same repository.

## After the prototype: integration on the work machine

For the agent on the work machine, once the PO has chosen.

- Apply the values from the PO's "Copy my settings" block.
- Replace the simulation with real signals:
  - accepted messages, by identifier;
  - playback start, stop and envelope;
  - tool actions starting and ending, with the active count;
  - pending questions and approvals, and whether each was spoken;
  - the connection state.
- **Tray:** instruct the agent to mark the content meant for the PO, with a convention chosen at integration. Images always go to the tray.
- **Waiting tone:** only for requests not spoken aloud.
- **Spoken send:** choose one fixed phrase per language, active only while a draft is open.
- **Images:** qualify the agent's image inputs and outputs (formats, size limits, references). The bridge carries text only today.
- **Verification:**
  - receipt deduplication, interruption and mute, reconnection, and preservation of the native conversation;
  - then the PO's own microphone on the real side screen.

## What changed since v0.1

- The document stands on its own: links to the work machine's files and internal references were removed, and the context section describes the companion instead.
- Added:
  - a single display target (laptop, landscape, full screen) and three presence directions;
  - the bottom drawer;
  - the "For you" tray;
  - the waiting tone and three candidates per tone;
  - real speech clips in two languages and an optional real microphone;
  - the quiz with its success threshold and its peripheral pass;
  - the voice-off state and the interruption rule;
  - the fixed spoken send phrase;
  - retraction triggered by the pointer leaving the window;
  - "Copy my settings";
  - delivery as one file in a public repository.
- Unchanged: every decision of the v0.1 interview.
