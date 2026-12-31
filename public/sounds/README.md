# Custom Sound Samples (Optional)

Drop short (0.3–1.2s) mono `.mp3`, `.ogg`, or `.wav` one-shot files into this folder to upgrade any cue with real recorded acoustics (e.g., CC0 clips from Kenney.nl or Freesound.org, or custom broadcast stings).

No code changes are required — just list the installed files in `manifest.json`. The native Web Audio synth in `src/data/cartoonSynth.js` remains the automatic fallback for any cue not listed.

## Supported Cue Keys

| Cue key | Trigger |
| --- | --- |
| `leadChange` | Lead change (`playBoing`) |
| `comeback` | Comeback (`playXyloRun`) |
| `blowout` | Blowout (`playWahTrombone`) |
| `slateLead` | New hottest game (`playDing`) |
| `extraFrames` | Extra frames / OT (`playSuspense`) |
| `dramaticFinal` | Dramatic final (`playTaDa`) |
| `walkOff` | Walk-off (`playWalkOff`) |
| `photoFinish` | Photo finish (`playPhotoFinish`) |
| `milestoneDrama` | Drama milestone (`playMilestone`) |

## Example `manifest.json`

Use either a **flat cue key** (shared across all packs) or a **`<pack>/<cue>` key** (overrides just `cartoon`, `broadcast`, or `minimal`):

```json
{
  "files": {
    "leadChange": "/sounds/leadChange.mp3",
    "broadcast/walkOff": "/sounds/broadcast/walkOff.mp3",
    "cartoon/photoFinish": "/sounds/cartoon/photoFinish.ogg"
  }
}
```
