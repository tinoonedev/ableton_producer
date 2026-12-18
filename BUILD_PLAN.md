# Building the Astropolaris producer

**First release goal** — Take a lyric, a voice memo or a one-sentence idea through two singable alternatives, a rehearsable Live Arrangement, hands-on work in the Live Set on this Mac, and one documented revision of a real bounce. Come back in a fresh Codex chat and know which take won, why, and what to do next.

The interface is this Codex project plus direct operation of Live and the installed music apps through the Mac interface. The producer inspects the open Set, makes and auditions changes, records a new revision and prints deliverables there. Files remain the handoff to the two Forge apps and the durable record of decisions. No Live Set parser is needed for the first release. The [artist brief](artist/identity.md), [producer instructions](AGENTS.md), [Live production playbook](ABLETON_PRODUCTION_PLAYBOOK.md), [session playbook](SESSION.md) and [listening study](study/README.md) are ready to try. The first two tools below are working. Further automation is planned.

## What goes where

| Component | Responsibility | Source of truth |
|---|---|---|
| Codex | Interpret the lyric, challenge weak choices, propose parts, operate the Mac music apps, audition alternatives and explain a mix decision | Artist brief, current song, your feedback, visible app state and available audio |
| Local tools | Calculate time, read and write files, compare revisions, measure audio and produce printable notes | Versioned inputs, reproducible tests and measured values |
| Drumforge and Bassforge | Drum performance, bass takes, articulation, locks and manual edits | Saved project JSON plus the actual selected MIDI exports |
| Live and Kontakt | The arrangement you hear, instrument settings, takes, automation, routing, mix and prints; the producer edits and checks these directly in the apps | The Live Set and the audio bounced from it |
| You | Lead vocal, taste, performance and release decisions | A listen, a sung take or a decision you explicitly make |

Use Node.js for the first tools because both Forge engines already run as JavaScript. Keep the song data in JSON and the human notes in Markdown. Add a small Python audio worker only when a bounce needs analysis. Keep personal sessions and recordings local, outside tracked example files.

## 1. Make one song recallable

**Working example** — [Dos cafés](songs/dos-cafes/README.md) is the first song with a persistent vocal map, editable Forge projects, a decision log and two rehearsals. Run these from the project root with Node 20.

```sh
node studio.mjs resume dos-cafes
node studio.mjs check dos-cafes
node --test studio.test.mjs
```

`resume` reads the last five decisions and the open question. `check` uses the adjacent `../midi_drummer/drumforge-core.js` or the file specified by `DRUMFORGE_CORE`. It checks the fixed-tempo bar map, beat groups, selected bass take IDs, regenerated drum MIDI, primary vocal, Bassforge vocal guide and all listed MIDI timelines. It does not audition instruments, compare every bass note or judge the mix. The portable saves were separately reopened and exported in both apps for revision 01. Song initialization, packaging and automated browser export checks remain future work.

```text
studio/instruments.json                 local observations and usable profiles
artist/identity.md                      confirmed preferences, references and exceptions
songs/<song>/song.json                  current musical intent and selected sources
songs/<song>/decisions.jsonl            dated choices, scope and reasons
songs/<song>/sources/<revision>/        untouched Forge saves, MIDI and guides
songs/<song>/exports/<revision>/        Live handoff, checks and cue sheet
songs/<song>/bounces/<revision>/        mix, optional stems and export notes
songs/<song>/reviews/<revision>.md      listening notes, measurements and next test
```

Give each song a title, revision, parent revision, brief, tempo map, harmony, vocal range status, sections, protected takes, source hashes and latest decision. A section can contain a repeating list of bars of different lengths. Here is a fragment for the first phrase of A.

```json
{
  "schemaVersion": 1,
  "ppq": 960,
  "tempo": [{ "tick": 0, "quarterBpm": 108 }],
  "sections": [{
    "id": "verse-01",
    "job": "Let the band arrive before the last word",
    "bars": [
      { "meter": "7/8", "groups": [3, 2, 2], "chord": "Emadd9" },
      { "meter": "9/8", "groups": [3, 3, 3], "chord": "Emadd9" }
    ],
    "vocal": { "word": "voz", "onsetTick": 3840, "durationTicks": 2580 },
    "bass": { "role": "Hook", "protect": ["opening figure"] }
  }]
}
```

Count bars from 1 for people, ticks from 0 for code. Vocal ticks here are section-relative. Compute each bar as `960 × 4 × numerator / denominator`. Sum lengths for global starts. Convert to seconds across tempo boundaries. Keep internal groupings separate from syncopated accents and actual played offsets. For example, an accent pattern of 3+3+2 eighths over 4/4 belongs in an eighth-note accent lane.

**Why it matters here** — The local Drumforge v4 writer exports a time signature and section marker. Bassforge v1 adopts that meter and uses its default grouping. I reproduced 3+2+2 becoming 2+2+3. Use the approved bar map and both editable saves to reconcile grouping **before** generating bass. Flag conflicts with the exact bar. If only MIDI exists, show the assumption and request a musical choice when it matters. Repeated section names and regenerated app IDs make poor join keys. Match by ordered start tick and length with a persistent song ID.

**A second risk found in testing** — The current Drumforge v4 browser loader accepts three-part step keys only through index 23. Later 64th-note edits can disappear when reopening an otherwise valid project. The study uses compatible two-part on/off entries for later sixteenth-grid hits. All four saved projects were reopened and exported in a fresh browser session. Each exported MIDI file matched the supplied file byte for byte. Add this round-trip check to the adapter. Keep the original MIDI if a project loses edits and report their exact locations.

**Pass** — A reports bar 2 at tick 3,360. B reports 4,320. Both return at 7,680 and finish at 30,720. An intentionally wrong grouping fails even when both files end together. A fresh chat can recover the last approved take and the next open question.

## 2. Calibrate the band in a scratch Set

I found Live 12 Suite 12.4.5, Kontakt 8 and the following candidates on this Mac. The [Komplete 26 Ultimate catalogue](https://www.native-instruments.com/products/komplete-ultimate) is the broader palette. Track each product as **catalogued → located → loaded → auditioned**. Only a local test establishes which patch, articulation and routing work. Record exact plugin format, version, snapshot, MIDI numbers, octave settings, channel, output, tested gestures and a matching test bounce.

| Role | Start with | Test before relying on it |
|---|---|---|
| Drums | Abbey Road 70s Drummer, Open kit. Compare Tight for a dry verse. | Select the same GM mapping as Drumforge. Test 36, 38, 42 and 51 at three velocities, then each tom, open hat and crash in use. Check stereo before splitting outputs. |
| Bass | [Prime Bass (Melody)](https://docs.native-instruments.com/ni-tech-manuals/prime-bass-manual/en/using-prime-bass), Melody mode, mono, Octave Down off | Use the existing Bassforge calibration pack. Compare input key to sounding pitch. Test first note, mute and return to open, then slides, bends, resets and loop boundaries. The proposed +12 offset needs local verification. |
| Guitar | Electric Mint (Melody) for exposed replies. Electric Storm Deluxe or Ruby Deluxe (Melody) for weight. Strummed Acoustic 1 or 2 for rhythm. | Separate literal notes from pattern triggers. Test a stop in seven and a pickup across the change. Use a played-note patch when a preset pattern fights the accent. |
| Atmosphere | Hypha or Massive X, a resampled guitar, Raum and Replika | Compare a short room with one longer automated tail. Keep the one that leaves the next word clear. |
| Lead | Your dry recording and a separate muted melody guide | Check comfortable key, monitoring latency, consonants, breath and the highest sustained vowel. Save the dry comp before effects. |

Catalogue the rest by musical role, range, attack, density and what it can replace. For each new song, audition a familiar patch against one wildcard. Keep one deliberate surprise. Save the winning sound and the context in which it worked.

**First bass test** — The study spans MIDI 28–40. Bassforge's proposed +12 would send the opening E to input 40, below its current minimum playing key of 48. In Prime Bass (Melody), play keys 48, 52 and 60 individually into a tuner. Record the sounding pitches, derive the actual offset and check every target against the playable zone. If the low E is unreachable with that profile, keep the guide and compare a separate octave adjustment by ear. Leave the original bass line intact.

**Pass** — Reopen the scratch Set and print the test phrase again. Both versions play the intended articulations and stop in the correct places. If a switch fails, keep a plain pitched guide or a verified simpler profile. Never send universal bass pitches straight to an unverified keyswitch patch.

## 3. Build the vocal and arrangement workflow

1. **Brief.** Start with a sentence the song needs to say, a point where its meaning changes and a reference for one quality. Choose the main musical idea from the [artist brief](README.md). If a demo exists, identify what has to survive.
2. **Voice.** Speak the lyric. Mark stressed syllables, pickups, breath windows, longest vowel and peak. Offer two original MIDI toplines, a sung rhythm on paper, a guide mix and a backing without the guide. Compare direct versus displaced phrasing over the same band. Transpose if the peak costs the words their character. Save the comfortable range and difficult vowels after an actual take.
3. **Band.** Map sections, harmony, dynamics and entrances around the preferred line. Export Drumforge JSON and full-song MIDI. Use that performance as Bassforge's drum guide, reconcile grouping, load the vocal MIDI guide and compare Pocket with Hook or Melodic. Keep the best answers and lock them. Add guitar, then texture only where there is a job left.
4. **Edit.** Check the last two bars into the next first bar. Try a stop, a held note or a displaced return before adding a fill. Compare one variable per revision whenever possible. Mark any broader arrangement comparison clearly.

Start with file adapters for both apps. The first helper reads portable saves and exports. Later expose stable engine functions through small adapters if automatic regeneration saves time. Preserve seeds, selected take IDs, manual edits and original bytes. If a new vocal changes a protected bar, show the conflict and offer a separate alternate.

**Pass** — A singer can rehearse the hook from the guide, sing it on the backing and request a new bridge without changing the approved verse. A tempo change unsupported by a source app is reported and handed off as an explicit Live instruction.

## 4. Deliver a repeatable Live session

Build an Arrangement template once. Use **Guide** for melody and cues, **Drums**, **Bass**, **Guitars**, **Texture**, **Lead**, **Doubles**, and a separate level-matched **Reference** path. Start with a small room, a filtered delay and a long space on returns. Keep reference and guides out of mix prints. Use a stereo kit until separate mic control solves a specific problem. When splitting Kontakt outputs, check for doubled dry signal.

Each `pack` writes a new revision with full-length MIDI, optional section clips, both Forge saves, the vocal sheet, a track-to-patch list, tempo and meter cues, locator table, checksums and a short A/B listening instruction. Full-song files preserve pickups and tails across bar lines.

Import drums once at the start of [Arrangement View](https://www.ableton.com/en/live-manual/12/arrangement-view/#time-signature-changes) and accept the time signatures. Set and verify tempo separately. Align other tracks to the same origin. Check each change, the final rest and the named locators. Keep the original Forge files because [Live incorporates imported MIDI into the Set](https://www.ableton.com/en/live-manual/12/managing-files-and-sets/) and [exports MIDI at 96 PPQ](https://help.ableton.com/hc/en-us/articles/209068169-Understanding-MIDI-files).

**Pass** — No unexplained early or late bar, hanging note, missing pickup, unplanned switch, tempo mismatch, duplicate signal or guide in the clean print. Compare feel by ear after import. A timing report alone cannot approve a performance.

## 5. Review the recording and mix

Start with the dry lead against bass and drums. Pick complete phrases for the comp. Restore guitar and effects in order of importance. Ride levels and try arrangement edits before adding processing. Keep the unprocessed recording. For a missed word, compare moving the guitar answer, a vocal ride and shortening the delay in separate passes.

Request a stereo WAV at the session rate with normalization off and an identified start bar and tail. For diagnosis, add aligned drums, bass, guitars, lead and effects stems as needed. Record the revision, print range and whether mix-bus processing was active. Compare releases at matched listening level.

| Review pass | What the assistant should deliver |
|---|---|
| Song | First memorable line, where momentum drops, whether the return earns its length, one experiment that preserves the hook |
| Performance | Words that disappear, pitch or timing worth checking against the intended expression, bass releases and fill collisions by bar |
| Mix | Listen first when playback is available. Measure peaks, loudness, dynamics, stereo/mono changes and spectral buildup. Label measurements, listening impressions and hypotheses separately. |
| Revision | At most three priorities. Each gets a timestamp, bar, symptom, reversible change and a listening test. Compare the next print with the prior one and record the result. |

Use a tested audio decoder and loudness meter. Test silence, a clipped sine, a reversed-polarity stereo pair, an offset stem and identical mixes with different gain. Translate timestamps using the actual tempo map and any print offset. If only the stereo mix is available, treat a suspected channel problem as a hypothesis. If audio cannot be heard, report only the analysis actually performed.

**Pass** — A real revision answers a specific listening question, the previous print remains available and the singer can identify what improved or what to undo. Save an unmastered mix and a separate listening master. Check the quietest line, the loudest transition, mono, headphones and small speakers before final delivery.

## First milestone to ship

Run the study through the two Forge adapters, restore 3+2+2, make one cue sheet, then bring back a live vocal take and a stereo rough. The first decision worth remembering is **which placement of the band makes the final word believable, and why**. Use that answer on a second song with a different groove before treating it as an Astropolaris habit.

## Optional Live control bridge

See the staged [Producer Pal integration plan](PRODUCER_PAL_INTEGRATION_PLAN.md). Producer Pal is installed and the MCP config is restricted to read-only tools. Restart the MCP server in the ChatGPT desktop app's Codex mode, then verify the connection against the scratch Set before enabling any edits. Keep the study's changing-meter Arrangement edits in Live's UI because Producer Pal cannot accurately follow Arrangement time-signature changes.
