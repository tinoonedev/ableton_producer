# Kontakt 8 in Live · working method

## Load a tested sound

In Live search `K8 .aupreset`. Both names appeared after restarting the Mac. The two User Library presets live under `Presets/Kontakt Lab`. The [Lab 03 log](lab.md#engineer-lab-03) identifies the original project presets that played.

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
