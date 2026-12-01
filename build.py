"""Builds prototype.html, the one file the PO opens, from src/prototype.src.html.

Speech clips are made once with edge-tts from clips.json (only that fictional script
text is sent to the voice service), cached in clips/, then inlined into the page.
A rebuild stays offline as long as clips.json has not changed.

    uv run --with edge-tts build.py
"""
import asyncio
import base64
import hashlib
import json
import pathlib

root = pathlib.Path(__file__).parent
script = json.loads((root / "clips.json").read_text("utf-8"))
(root / "clips").mkdir(exist_ok=True)


def clip_path(cid, c):
    digest = hashlib.sha1((c["voice"] + c["text"]).encode()).hexdigest()[:8]
    return root / "clips" / f"{cid}-{digest}.mp3"


async def synthesize(missing):
    import edge_tts  # only needed when a clip is missing

    for cid, c in missing:
        await edge_tts.Communicate(c["text"], c["voice"]).save(str(clip_path(cid, c)))
        print("clip", cid)


missing = [(cid, c) for cid, c in script.items() if not clip_path(cid, c).exists()]
if missing:
    asyncio.run(synthesize(missing))

wanted = {clip_path(cid, c) for cid, c in script.items()}
for stale in set((root / "clips").glob("*.mp3")) - wanted:
    stale.unlink()

clips = {
    cid: {"lang": c["lang"], "text": c["text"], "b64": base64.b64encode(clip_path(cid, c).read_bytes()).decode()}
    for cid, c in script.items()
}
marker = "/*__CLIPS__*/{}"
for page in sorted((root / "src").glob("*.src.html")):  # prototype.src.html -> prototype.html, and so on
    src = page.read_text("utf-8")
    assert src.count(marker) == 1, f"{page.name} must hold the clips marker exactly once"
    out = src.replace(marker, json.dumps(clips, ensure_ascii=False))
    name = page.name.replace(".src.html", ".html")
    (root / name).write_text(out, "utf-8", newline="\n")
    print(f"{name}: {len(out.encode()) / 1024:.0f} KB, {len(clips)} clips")
