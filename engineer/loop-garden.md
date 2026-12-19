# Loop Garden · Maschine + Komplete

Open **Templates → Loop Garden - Maschine + Komplete** and save a song copy. Start in Session View with no tracks armed. Launch **03 Square** for six bars, then **04 Slip** for six. Try speaking a line across each. Which version makes the last word feel like a landing?

In [Yorke and O’Brien’s NPR interview](https://citizeninsane.eu/media/usa/radio/08/i07a_2011-09-29_npr.html), they describe making loops in real time from recordings. Here the band can play a phrase, capture it and give it a new role. All 20 MIDI clips are original. No reference audio is included.

## Play the eight scenes

106 BPM · 4/4 · D minor. The Arrangement is open for a performance. Launch scenes manually. [Arrangement Record](https://www.ableton.com/en/live-manual/12/session-view/) can capture launches. Stop recording and use Back to Arrangement before listening to the timeline.

| Scene | What changes | Try |
|---|---|---|
| 01 Dust | Closed hats alone | Hear the light pickup before beat four. |
| 02 Roots | Kick, late snare and a two-bar bass phrase | Follow the change in the bass on its second pass. |
| 03 Square | Four guitar picks in a four-beat loop | Leave the air after the fourth pick. |
| 04 Slip | The same picks repeat after three beats | The guitar starts on beats 1, 4, 3 and 2. It meets the drum downbeat every three bars and the bass restart every six. |
| 05 Canopy | Four-bar Suitcase joins | Give it twelve bars to hear the full cycle. |
| 06 Clearing | Suitcase and Chimes alone | Leave room for a quiet vocal pickup. |
| 07 Return | All five parts, one kick removed | Listen to the bass alone at the end of beat two. |
| 08 Release | Stops the programmed parts | Let effects decay. Stop any independent live loops separately. |

## Recut a performance

1. **Beat Print** takes PULSE Post FX. Arm only that track, keep Monitor Off and capture three bars into an empty Session slot. Disarm. Mute PULSE before playing the recording. Duplicate it and keep only a three-beat fragment on the copy. Compare the moving snare against the unchanged bass.
2. **Tail Print** takes B Splice Echo Post FX. Send a single sound from Mint, Guitar DI or Found Sound. Record through the decay. Reduce the send at the source if hot. The return fader sits after the recording tap. Mute B before judging the print. Reverse a copy and move its peak to the entrance of 07.
3. Beat Print, Tail Print, Found Sound, Guitar DI and Lead Vocal have no stop buttons in empty slots. Their loops can cross scene changes. Use Stop All Clips for a complete stop. Tail Print, RECUT, Instrumentals and Mix Bus cannot feed B back into itself.

## Sound and routing

- **PULSE** uses Maschine 3 AU with Dusty Elegance Split. Live supplies the MIDI. Keep Maschine Patterns stopped. Note 36 feeds Kick 36 on 3/4, 37 feeds Snare 37 on 5/6 and 38 stays on the host. Only these two internal receivers use Monitor In. The pairs are [Maschine plug-in outputs](ni-routing.md), independent of the physical interface. Mute the group to silence the entire kit.
- **LOW and CUTS** use Kontakt 8 AU with Prime Bass Melody and Electric Mint Melody. Their first MIDI notes 50 and 77 sound around D1 and F4 respectively in scientific pitch notation. Keep the melody patches when editing. Replika Dark on Mint starts bypassed. Compare it with B muted.
- **AIR** uses Komplete Kontrol AU with the Maschine Central 70s Suitcase Tremolo sample, Raum Close and a separate Kontakt Hypha Chimes track. Reset the Suitcase Utility boost of 10 dB before changing its patch. If the sampler loses its sound, use the [local ADSR settings](native-instruments.md) and NI Kontrol Suitcase ADSR preset.
- **VOICE** keeps lead, double and breath choir separate. The MK3 input plan is mono 1 for voice or guitar, mono 2 for bass and stereo 1/2 for found sound. Record successive passes where inputs overlap. Check the headphone path. Audio sources start with monitoring off.
- **Mix Bus** collects Instrumentals, Voice and four post-fader returns. A Short Wood places the snare, B Splice Echo catches guitar fragments, C Long Glass extends chimes and choir, D Broken Radio runs a filtered copy of PULSE through multiband Roar and Glue. No external sidechains. Reference is muted and goes directly to 1/2 outside Main level control.

## Recall check

The installed file matches the private backup at `artist/studio/templates/Loop Garden - Maschine + Komplete.als`. The offline 44.1 kHz test played the opening of scene 07 through the five extracted Audio Unit states. All seven stereo outputs produced sound. Lowering the kick and lifting the snare and keys clarified the quieter answers in a mono comparison. The test excluded Live, returns, Raum and panning. Komplete Kontrol reported a missing preset slot. Its saved sample was present and the first chord measured near 220, 331 and 350 Hz. On first Live recall check that chord, the split kit, the two print paths and Mix Bus mute before tracking.
