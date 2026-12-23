(function (root) {
  "use strict";

  const form = function (id, name, style, tempo, description, tags, rows, meter) {
    return {
      id:id,
      name:name,
      style:style,
      tempo:tempo,
      meter:meter || {numerator:4,denominator:4,grouping:[4]},
      description:description,
      tags:tags,
      sections:rows.map(function (row) {
        return {type:row[0],bars:row[1],energy:row[2],fill:row[3] == null ? false : Boolean(row[3])};
      })
    };
  };

  root.DrumforgePresets = {
    schemaVersion:1,
    forms:[
      form("grunge-anthem","Grunge anthem","grunge",110,"A long build from quiet verses to a final chorus.",["rock","anthem","verse chorus"],[["Intro",4,35], ["Verse",8,45], ["Pre-chorus",4,68], ["Chorus",8,86], ["Verse",8,50], ["Pre-chorus",4,75], ["Chorus",8,90], ["Bridge",8,48], ["Final chorus",8,98], ["Outro",4,45]]),
      form("alternative-rock","Alternative rock anthem","alternative-rock",116,"Verse and chorus form with a bridge before the final lift.",["rock","alternative","anthem"],[["Intro",4,35], ["Verse",8,48], ["Pre-chorus",4,68], ["Chorus",8,86], ["Verse",8,54], ["Chorus",8,90], ["Bridge",8,56], ["Final chorus",8,96], ["Outro",4,42]]),
      form("classic-rock","Classic rock with solo","classic-rock",104,"Long verses make room for a central instrumental solo.",["rock","classic","solo"],[["Intro",4,38], ["Verse",12,50], ["Chorus",8,82], ["Verse",12,56], ["Chorus",8,88], ["Solo",8,72], ["Final chorus",8,96], ["Outro",4,45]]),
      form("progressive-rock","Progressive rock suite","progressive-rock",124,"An extended bridge and solo lead into a long final peak.",["rock","progressive","extended"],[["Intro",8,35], ["Verse",8,48], ["Pre-chorus",4,67], ["Chorus",8,82], ["Bridge",8,52], ["Solo",12,74], ["Final chorus",8,95], ["Outro",8,42]]),
      form("psychedelic-rock","Psychedelic journey","psychedelic-rock",96,"Spacious sections with a breakdown and instrumental passage.",["rock","psychedelic","spacious"],[["Intro",8,32], ["Verse",8,45], ["Chorus",8,75], ["Verse",8,50], ["Chorus",8,80], ["Breakdown",8,42], ["Solo",8,66], ["Outro",8,38]]),
      form("post-punk","Post-punk single","post-punk",132,"Direct verses and choruses with a restrained bridge.",["rock","post-punk","driving"],[["Intro",4,35], ["Verse",8,52], ["Chorus",8,82], ["Verse",8,57], ["Chorus",8,88], ["Bridge",8,58], ["Final chorus",8,94], ["Outro",4,45]]),
      form("punk-rock","Fast punk single","punk-rock",168,"A compact, high-energy verse and chorus structure.",["rock","punk","short"],[["Intro",2,40], ["Verse",8,64], ["Chorus",8,92], ["Verse",8,67], ["Chorus",8,95], ["Bridge",4,65], ["Final chorus",8,100], ["Outro",2,50]]),
      form("metal","Heavy metal anthem","metal",142,"Heavy verses and breakdown build into the final chorus.",["metal","heavy","anthem"],[["Intro",4,35], ["Verse",8,62], ["Pre-chorus",4,76], ["Chorus",8,90], ["Verse",8,68], ["Chorus",8,94], ["Breakdown",8,74], ["Final chorus",8,100], ["Outro",4,46]]),
      form("funk-rock","Funk rock jam","funk-rock",108,"A groove-led arrangement with a breakdown and solo.",["funk","rock","jam"],[["Intro",4,38], ["Verse",8,52], ["Chorus",8,80], ["Verse",8,56], ["Chorus",8,85], ["Breakdown",8,58], ["Solo",8,72], ["Final chorus",8,95], ["Outro",4,45]]),
      form("reggae-dub","Reggae dub journey","reggae-dub",82,"A spacious form with a low-energy breakdown.",["reggae","dub","spacious"],[["Intro",4,30], ["Verse",8,42], ["Chorus",8,70], ["Verse",8,46], ["Chorus",8,74], ["Breakdown",8,38], ["Final chorus",8,82], ["Outro",4,35]]),
      form("indie-rock","Indie rock single","indie-rock",118,"A concise verse and chorus form with a contrasting bridge.",["rock","indie","single"],[["Intro",4,32], ["Verse",8,46], ["Chorus",8,78], ["Verse",8,51], ["Chorus",8,82], ["Bridge",8,49], ["Final chorus",8,92], ["Outro",4,42]]),
      form("blues-rock","Blues rock with solo","blues-rock",96,"Extended blues verses and chorus around a solo section.",["blues","rock","solo"],[["Intro",4,38], ["Verse",12,50], ["Chorus",8,78], ["Verse",12,54], ["Chorus",8,84], ["Solo",8,70], ["Final chorus",8,94], ["Outro",4,45]]),
      form("rock-ballad","Rock ballad build","rock-ballad",76,"An unhurried arrangement with a gradual final lift.",["rock","ballad","build"],[["Intro",8,25], ["Verse",8,38], ["Chorus",8,70], ["Verse",8,42], ["Chorus",8,77], ["Bridge",8,46], ["Final chorus",8,92], ["Outro",8,34]]),
      form("hip-hop","Boom bap song","hip-hop",90,"Long verses are framed by a recurring hook and short breakdown.",["hip-hop","boom bap","hook"],[["Intro",4,30], ["Verse",16,50], ["Chorus",8,78], ["Verse",16,54], ["Chorus",8,84], ["Breakdown",4,40], ["Final chorus",8,90], ["Outro",4,38]]),
      form("pop-rock","Pop rock radio form","pop-rock",120,"A clear pre-chorus lift, bridge, and final chorus.",["pop","rock","radio"],[["Intro",4,35], ["Verse",8,48], ["Pre-chorus",4,66], ["Chorus",8,86], ["Verse",8,52], ["Pre-chorus",4,72], ["Chorus",8,90], ["Bridge",8,50], ["Final chorus",8,97], ["Outro",4,42]]),
      form("disco","Disco dance form","disco",120,"A steady dance arrangement with a breakdown before the last chorus.",["dance","disco","four on the floor"],[["Intro",8,38], ["Verse",8,54], ["Chorus",8,82], ["Verse",8,58], ["Chorus",8,88], ["Breakdown",8,56], ["Final chorus",8,96], ["Outro",8,45]]),
      form("twelve-bar-blues","12-bar blues","blues-rock",104,"Repeated 12-bar sections leave space for vocal turns and a solo.",["blues","12 bar","jam"],[["Intro",4,38], ["Verse",12,54], ["Verse",12,58], ["Solo",12,68], ["Verse",12,60], ["Outro",4,44]]),
      form("aaba-jazz","AABA jazz standard","jazz-swing",132,"Two A sections, a contrasting bridge, and a return to A.",["jazz","AABA","standard"],[["A section",8,50], ["A section",8,54], ["B section",8,62], ["A section",8,58], ["Outro",4,46]]),
      form("bossa-song","Bossa nova song","bossa-nova",126,"A relaxed vocal form with a short instrumental solo.",["latin","bossa nova","song"],[["Intro",4,30], ["Verse",8,42], ["Chorus",8,62], ["Verse",8,46], ["Chorus",8,66], ["Solo",8,52], ["Outro",4,34]]),
      form("soul-revue","Soul revue","soul-funk",108,"Call-and-response sections lead into a strong final chorus.",["soul","funk","call and response"],[["Intro",4,38], ["Verse",8,52], ["Chorus",8,76], ["Verse",8,56], ["Chorus",8,82], ["Bridge",8,58], ["Final chorus",8,92], ["Outro",4,46]]),
      form("neo-soul-pocket","Neo-soul pocket","neo-soul",84,"A slower, spacious verse and chorus form with a bridge.",["r&b","neo-soul","pocket"],[["Intro",4,28], ["Verse",12,42], ["Chorus",8,66], ["Verse",12,46], ["Chorus",8,70], ["Bridge",8,50], ["Final chorus",8,78], ["Outro",4,32]]),
      form("country-story","Country narrative","country",104,"Long narrative verses alternate with a recurring chorus and solo.",["country","americana","narrative"],[["Intro",4,34], ["Verse",16,48], ["Chorus",8,74], ["Verse",16,52], ["Chorus",8,78], ["Solo",8,62], ["Final chorus",8,88], ["Outro",4,40]]),
      form("electronic-build-drop","Build and drop","house",126,"A long build sets up two drops with a breakdown in between.",["electronic","house","build","drop"],[["Intro",8,30], ["Verse",16,48], ["Build",8,74], ["Drop",16,92], ["Breakdown",8,38], ["Build",8,76], ["Drop",16,98], ["Outro",8,34]]),
      form("dnb-breaks","Drum & bass breaks","drum-and-bass",174,"Fast broken-beat sections move through two high-energy drops.",["electronic","drum and bass","breakbeat"],[["Intro",8,28], ["Verse",16,54], ["Build",8,72], ["Drop",16,94], ["Breakdown",8,42], ["Drop",16,98], ["Outro",8,32]]),
      form("trap-hook","Trap hook form","trap",142,"Long verses and short hooks shape a modern hip-hop arrangement.",["hip-hop","trap","hook"],[["Intro",4,28], ["Verse",16,48], ["Hook",8,74], ["Verse",16,52], ["Hook",8,80], ["Breakdown",4,36], ["Final chorus",8,88], ["Outro",4,32]]),
      form("thrash-suite","Thrash metal suite","thrash-metal",176,"Fast verses and breakdowns make room for an extended solo.",["metal","thrash","solo"],[["Intro",4,38], ["Verse",8,68], ["Chorus",8,86], ["Verse",8,72], ["Chorus",8,90], ["Solo",12,78], ["Breakdown",8,70], ["Final chorus",8,96], ["Outro",4,46]]),
      form("shuffle-club","Shuffle blues jam","shuffle-blues",112,"A shuffle-centered form with an open solo section.",["blues","shuffle","jam"],[["Intro",4,34], ["Verse",12,52], ["Chorus",8,72], ["Verse",12,56], ["Solo",12,68], ["Final chorus",8,82], ["Outro",4,42]])
    ]
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
