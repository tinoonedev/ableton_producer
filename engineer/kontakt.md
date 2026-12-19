# Kontakt 8 in Live · working method

See the [NI performance guide](ni-performance.md) for Prime Bass, Electric Mint, Electric Ruby Deluxe and Abbey Road 70s Drummer MIDI controls and phrasing.

## Load a tested sound

In Live search `K8 .aupreset`. Live listed 33 User Library presets under `Presets/Kontakt Lab`. The two below survived a Mac restart. See [Lab 04](lab.md#engineer-lab-04) for the other 31. The [Lab 03 log](lab.md#engineer-lab-03) identifies the original project presets that played.

| Live browser name | Musical use | First check |
|---|---|---|
| K8 Picked Nylon Melody - Concert Hall | A single picked reply that rings into the silence, or a muted answer that leaves the next word clear | Play 60, 61, 62 with switch 36. Expect sounding MIDI 48, 49, 50. |
| K8 Vintage Organs - Tonewheel B3 | Add movement to a sustained harmony without adding attacks | Hold 60 and 67. Send CC1 at 0, then 127, then 0. Listen through the deceleration. |

Use an empty MIDI track and select a visible slot after searching. Verify the track name before double-clicking the preset and check the chain immediately afterward. A browser search redirected one load to the drum track in this lab. The kit was restored. Keep existing song instances in their original format. These presets instantiate Kontakt 8 AU. They do not update a VST3 rack.

## Prepare a new sound when the floating window is inaccessible

1. Open `~/Music/AstroStudio/Kontakt Preset Lab/Kontakt Preset Lab.app`. This small local editor hosts the installed Kontakt 8 Audio Unit with silent processing so the instrument scripts can initialize. It runs separately from Live. The source and build script are alongside the app.
2. Search inside Kontakt. Wait for the list to change, then double-click the exact result. For B3, scroll past the named registrations to Tonewheel Organ B3. Confirm the instrument in the rack, wait for Loading to clear and inspect the colored keyboard. Remove the previous rack instrument before preparing a single new player.
3. Adjust the instrument, enter a unique filename without extension in the bottom field and click **Save new AU preset**. Check the window title for a saved byte count. Existing names are protected. Keep installed libraries in place.
4. Search the saved name in Live. Audition there, save a working revision, reopen and replay. A silent editor cannot establish audio quality. Use the original Lab 03 presets in Current Project as a fallback. The temporary prototype crashed during shutdown. Use the studio copy with explicit AU cleanup. Its save path was verified with the nylon preset.

## Program the guitar

Picked Nylon (Melody) loaded Calm Sea, Concert Hall, Poly and Open. The regular pattern instrument has a different purpose. In the verified clip, switches lasted 0.2 beats and began 0.125 beats before the played note, a 62.5 ms lead at 120 BPM. Keep that lead when trimming the clip. This is a working example, not a measured minimum.

| MIDI switch | Kontakt | Result with input 64 |
|---|---|---|
| 36 | C1 Open | Ringing E3, strongest measured pitch near 165 Hz |
| 37 | C♯1 Muted | Shorter, less ring at the same pitch |
| 38 | D1 Flageolet | Lighter harmonic near 330 Hz |
| 39 | D♯1 Tremolo | Repeated attacks over one held note |

For concert pitch, try +12 on a copy of the played open notes only. Keep the switches fixed. Check harmonics separately. Reset with 36 before a fresh open entrance, especially after tremolo. Confirm a new part’s lowest pitch and range before committing.

## Program the organ

The B3 loaded in Key Split at C3. Settings showed upper channel 1, lower 2 and pedal 3 for split-channel use. Mod wheel and sustain pedal both controlled Rotor Speed. Aftertouch controlled swell and pitch bend adjusted drawbars. Clear inherited piano pedal and bend data before auditioning.

CC1 values 0 and 127 gave slow and fast rotation. Start a clip with its intended speed even if the previous section already set it. Allow time for the rotor to change speed. A fast restart still spins up. The registration contained strong components at the played pitch and one octave below. Check the drawbars against the bass before transposing or cutting low mids.

## Lab 04 playing guide

Use [the four Sets and replay levels](lab.md#engineer-lab-04) to hear each example. Search `K8` plus the patch name. Copy the relevant track into a working revision, then replace the diagnostic phrase. These are starting sounds. Keep the saved comparisons intact. When Kontakt's list shifts after search, check the **rack** name. Ruby briefly loaded Black Chilly (Melody) from a neighboring row. Scroll to the top and reselect the instrument if needed.

### Bass and electrics

Choose Melody to author pitches and releases. Choose the plain instrument for recorded figures. In 04A the short switches last 0.18 beats and lead Melody notes by 0.14 beats. Open plays three adjacent notes at velocities 50, 82 and 110, then the starting pitch takes switches 37, 38, 39 and 36 at velocity 90. Keep the final open reset before a new entrance. Test mid-song playback with that reset inside the clip.

| Player | Observed on this pass | How to shape the next phrase |
|---|---|---|
| Prime Bass | With Octave down off, written 52–54 sounded 28–30. The second harmonic was stronger than the fundamental. 36 open, 37 muted, 38 flageolet, 39 slap and pop. The last gave a sharp metallic accent. | For a sounding low E start at 52. Keep the pick and Mono for a defined front edge. Compare fingers at the same level before softening EQ. Shorten a note that covers the next kick. Move fret position from 6 and recheck the transition. Keep universal Bassforge clips separate. |
| Electric Mint | 60–62 sounded 48–50. The picked attack left a bright ringing trail. The rhythm version sustained through the gaps between strokes. | For a brief reply, start with muted notes then release into one open pitch. Listen to the amp and room tail across the next consonant. Shorten the ambience before cutting presence. |
| Electric Ruby Deluxe | 60–62 sounded 48–50. Rounder single notes and conspicuous gaps in the chord hits. | Preserve the rests when the vocal answers. Compare plectrum and finger, then move fret position with the same MIDI. Keep Link to Song off when comparing patterns through a fixed amp. |
| Electric Storm Deluxe | Combat, American Hi Gain, fret 5. Strong energy at several octaves. A dense sustained edge gave way to a clipped pulse in Combat B Mtd. | Start with one root in Riff mode. Check a dry signal before assigning the sounding octave. Lower gain until adjacent strokes separate, then compare the muted riff with the sustained version at matched level. Check the low end with bass before adding another guitar. |

The three electric Melody clips use 36 open, 37 muted, 38 flageolet and 39 tremolo. The rhythm clips select 36 then 37 with the same input held separately each bar. Prime uses 52, Storm 60, Mint and Ruby 60/64/67. Prime's Steady Rock A–D and Storm's Combat A–D start at 40 in Melody and 36 in the dedicated player. Storm pattern switches 40/41 instead select crescendo eighths and their muted counterpart. Rebuild switch lanes when swapping players.

### Acoustic rhythm

04B holds 60/64/67 behind switches 36 and 37. Strummed Acoustic's Passenger A changes to the conspicuously damped Passenger B Mtd. Strummed Acoustic 2 six-string changes Handmade A to B with a gentler attack. The twelve-string Country preset opens with Wide open (doubling) and a much brighter spread. These are different arrangements and mixes. To isolate string count, match groove, voicing, doubling and level first. Picked Nylon leaves more air between plucks. Use its [Melody companion](#program-the-guitar) for a written answer.

For SA2 six-string, start with host sync, 1:1, centered Shift and Stop within 1/8. Check the stop before the next word. Shift by 5 ms at a time against the snare before changing swing. Move Humanize toward Original if repeated strums feel rigid. On Sound, balance low and high voicings with the wheel, then set fret noise in the exposed gaps. Check doubling in mono. The six-string opened with EQ, compression and reverb bypassed. Avoid adding another room to a doubled part by habit.

### Abbey Road 70s Drummer

The default map and Lite differences follow the installed English manual, sections 5–6. On Options verify Default, linear 1–127, then Select by MIDI. Scroll down inside the instrument if the tabs are hidden.

- Compare dampened kick 36 to open 60, alternating center snare 38 to rimshot 39 and sidestick 37. Use 42 and 46 for the hat contrast. In bar two, four right-hand 83 hits at velocity 84 precede half-open kick 82 on Open or towel snare 101 on Tight. A real fast roll can alternate 81 and 83.
- Lite retains velocity layers and omits same-velocity sample variations. Start there for drafting. Replay exposed repeated hits on Full. The tight groove sounded shorter and less splashy. Open had a much larger snare transient. Trim Open about 6 dB for an initial peak comparison, then match the perceived backbeat separately.
- Select a drum in Kit. Compare OH Mix and Room Mix before global overhead width. Reduce Hold or Decay if a kick obscures the bass. Check Tune against the sustained bass note. In Mixer isolate close, OH1, OH2 and Room on Open. Compare EQ, transient shaping, compressor and tape one at a time at equal output. The Open Full mixer started on Disco.

### Piano and organs

04C repeats 60 at velocities 48/80/112, steps to 61 and 62, then staggers 48/64/67 with independent releases. Bright emphasized the hard strike. Dark softened its edge. Concert carried the chord into a room. Celestial left a pitched shimmer and Outer Space swelled into the next entry. Start with plain Piano Uno for timing. Tame the top velocity before reducing Tone. Adjust Noises on releases, Stereo against the centered voice and Reverb against the next entrance. Leave a longer gap to judge the last two tails in isolation.

The four new organs compare 55, 60 and a held 60/67 with staggered release. C3 had a rounded lower note and a moving fifth. M3 had a more pronounced attack on the upper pair. Continental was quieter and thinner than Compact, whose reed-like edge stayed forward. Compare the manuals before EQ. Continental showed a C3 split, upper 1 and lower 2, wheel for swell, pedal and aftertouch for rotor speed. A B3 rotor lane will change Continental's level. Inspect Compact's 16/8/4 stops, vibrato speed and depth and onboard reverb before adding modulation. Only the earlier B3 had a dedicated controller sweep.

### Hypha

Hide the browser with F1 and scroll down for the controls. Restore F1 for search. Check Play Mode and Chord before writing harmony. Test one note, a neighbor, then a held interval. Shape the volume envelope to fit the gap. Compare Sound and Cutoff before EQ and audition FX bypass at equal loudness.

| Patch | Live observation | Next adjustment |
|---|---|---|
| Colourful Bass | 40–42 had a rounded, moving attack. Poly, Chord off. | Leave space before the repeated 40. Try Mono before adding glide. Check A/B balance against kick. |
| Atlantis | Filed under Chords. Mono, Chord off, Blend visible. Single steps produced a pulsing layered sound. | Listen to each root by itself before adding thirds. Reduce glide for a clearer change. |
| Chimes | Short pitched taps left a much longer sparkling echo. Poly, Chord off. | Shorten the effect tail before trimming note lengths. Check tremolo against the song pulse. |
| Bare Minimum | Held 60/67 grew into a prominent sustained interval. Peak varied across passes. | Leave extra headroom and release the upper note early. Check again in mono. |
| Bird Song | A single held 60 bent and fluttered into the gap. | Let one event carry a transition. Shorten release if it collides with the pickup. |

### Searching beyond the tested patches

The private `artist/studio/kontakt-previews.tsv` lists all 279 musical NKIs across 11 products. It includes 156 Hypha sounds and 100 Vintage Organs instruments and registrations. For 273 files it measures factory preview duration, spectral energy below 150 Hz and above 3 kHz, and mono fold-down relative to average channel power. Blank measurements mean no matching preview. The two Prime Bass and four Abbey Road instruments were played in Live. Snapshots, multis, empty templates, loops and one-shots are separate from this count.

Use the index to shortlist. For example, Eat FM's preview concentrated 92% of its energy below 150 Hz. Grains lost about 11 dB in mono. Check these candidates on the actual phrase. Preview performances differ in pitch, dynamics and effects. Only Lab 03 and 04 entries have the playback evidence described here.
