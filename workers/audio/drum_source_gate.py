"""Bidirectional original/clean drum-*audio* evidence; never a MIDI approval.

A band onset is an observation, not a physical hit. Keep simultaneous evidence
in independent bands; no kick/hat identity, articulation, CC4, or velocity claim.
All times are on the untouched WAV clock, not a snapped production grid.
"""
from bisect import bisect_left, bisect_right
import hashlib
import json
from pathlib import Path
import sys

import numpy as np
from scipy.signal import find_peaks
from listening import decode

BANDS = {'low': (25, 120), 'low-mid': (120, 350), 'stick/body': (350, 3000),
         'high': (3000, 16000)}
HOP_SECONDS = .005
MATCH_MS = 20
TIMING_REVIEW_MS = 10
DYNAMICS_REVIEW_DB = 3


def candidates(audio, rate, *, detailed=False):
    """Native-rate stereo-power analysis: bounded FFT chunks, no mono fold."""
    hop = max(1, round(HOP_SECONDS * rate))
    width = max(2, round(.020 * rate))
    fft = 1 << (width - 1).bit_length()
    hz = np.fft.rfftfreq(fft, 1 / rate)
    masks = [(hz >= lo) & (hz < hi) for lo, hi in BANDS.values()]
    window = np.hanning(width)
    # Shape [frame position, channel, window]; processing blocks avoids a
    # full-track spectrogram allocation.
    pad = np.pad(audio, ((width//2, width-width//2), (0, 0)))
    blocks = np.lib.stride_tricks.sliding_window_view(pad, width, axis=0)[::hop]
    parts = []
    for i in range(0, len(blocks), 256):
        block = blocks[i:i+256]
        power = np.square(np.abs(np.fft.rfft(block * window, n=fft, axis=-1))).sum(axis=1)
        parts.append(np.stack([np.sqrt(power[:, mask].sum(axis=1)) for mask in masks], axis=1))
    envelope = np.concatenate(parts)
    flux = np.maximum(0, np.diff(envelope, axis=0, prepend=np.zeros_like(envelope[:1])))
    result = {}
    for i, name in enumerate(BANDS):
        curve = flux[:, i]
        # Global floor is intentionally conservative; quiet hits below it,
        # cymbal tail modulation and bleed are unresolved, not certified.
        # Silence/numerical leakage must not create spurious candidates.
        max_flux = float(curve.max())
        max_level = float(envelope[:, i].max())
        floor = max(1e-8, max_flux * .025)
        if max_flux <= floor or max_level < 1e-7:
            result[name] = []
            continue
        indices = find_peaks(np.r_[0, curve, 0], prominence=floor, distance=3)[0] - 1
        kept = [j for j in indices if j * hop < len(audio) and envelope[j,i] > max(1e-7,max_level*.008)]
        result[name] = []
        for k,j in enumerate(kept):
            event = {'ms': round(float(j*hop*1000/rate),3),
                     'levelDb': round(float(20*np.log10(max(1e-12,envelope[j,i]))),3)}
            if detailed:
                # Evidence only; a long high-band tail can be a cymbal, hat,
                # bleed or another hit. Never convert it to an articulation.
                nxt = kept[k+1] if k+1<len(kept) else len(envelope)
                prev = kept[k-1] if k else None
                event['nextBandOnsetMs'] = round(float((nxt-j)*hop*1000/rate),3)
                event['previousBandGapMs'] = (round(float((j-prev)*hop*1000/rate),3)
                                              if prev is not None else None)
                a = envelope[j:min(j+7,nxt),i]  # 0-35 ms
                tail = envelope[j+16:min(j+28,nxt),i]  # 80-140 ms
                event['tailWindowClear'] = bool(nxt>=j+28 and len(tail)>=12)
                event['lateRelativeDb'] = (round(float(20*np.log10(max(1e-12,tail.mean())/
                                                       max(1e-12,a.max()))),3)
                                           if len(a) and event['tailWindowClear'] else None)
            result[name].append(event)
    return result


def compare_band(original, clean):
    """Nearest-first one-to-one pairing without suppressing adjacent strokes."""
    times = [c['ms'] for c in clean]
    edges = []
    for i, a in enumerate(original):
        lo = bisect_left(times, a['ms'] - MATCH_MS)
        hi = bisect_right(times, a['ms'] + MATCH_MS)
        edges.extend((abs(times[j]-a['ms']), i, j) for j in range(lo, hi))
    degrees_a = {}
    degrees_b = {}
    for _, i, j in edges:
        degrees_a[i] = degrees_a.get(i, 0)+1
        degrees_b[j] = degrees_b.get(j, 0)+1
    used_a, used_b, pairs = set(), set(), []
    for _, i, j in sorted(edges):
        if i in used_a or j in used_b:
            continue
        used_a.add(i); used_b.add(j)
        a,b = original[i],clean[j]
        pairs.append(dict(originalMs=a['ms'], candidateMs=b['ms'],
                          offsetMs=round(b['ms']-a['ms'],3),
                          levelDeltaDb=round(b['levelDb']-a['levelDb'],3),
                          ambiguous=degrees_a[i]>1 or degrees_b[j]>1))
    pairs.sort(key=lambda p:p['originalMs'])
    gain = float(np.median([p['levelDeltaDb'] for p in pairs])) if pairs else None
    for p in pairs:
        p['relativeLevelDeltaDb'] = round(p['levelDeltaDb']-gain,3)
        p['timingReview'] = abs(p['offsetMs'])>TIMING_REVIEW_MS
        p['dynamicsReview'] = abs(p['relativeLevelDeltaDb'])>DYNAMICS_REVIEW_DB
    missing = [a for i,a in enumerate(original) if i not in used_a]
    extra = [b for i,b in enumerate(clean) if i not in used_b]
    offsets = [abs(p['offsetMs']) for p in pairs]
    return dict(originalCount=len(original),candidateCount=len(clean),matchedCount=len(pairs),
                missing=missing,extra=extra,pairs=pairs,
                ambiguityCount=sum(p['ambiguous'] for p in pairs),
                timingReviewCount=sum(p['timingReview'] for p in pairs),
                dynamicsReviewCount=sum(p['dynamicsReview'] for p in pairs),
                medianAbsOffsetMs=round(float(np.median(offsets)),3) if offsets else None,
                maxAbsOffsetMs=round(max(offsets),3) if offsets else None,
                medianBandGainDb=round(gain,3) if gain is not None else None)


def measure(data):
    rate,audio = decode(data,allow_metadata=True)
    if len(audio)<rate//10 or float(np.max(np.abs(audio)))<1e-7:
        raise ValueError('Silent or too-short isolated drum stem')
    return dict(sampleRate=rate,frames=len(audio),channels=audio.shape[1]),audio


def compare(original_bytes, clean_bytes):
    original_clock, original_audio = measure(original_bytes)
    clean_clock, clean_audio = measure(clean_bytes)
    identical = hashlib.sha256(original_bytes).digest()==hashlib.sha256(clean_bytes).digest()
    report = dict(version=1,status='blocked-clock',automaticUse=False,
                  originalAuthoritative=True,cleanCandidateMayAssistAfterReview=False,sourceClock=original_clock,candidateClock=clean_clock,
                  sourceSha256=hashlib.sha256(original_bytes).hexdigest(),
                  candidateSha256=hashlib.sha256(clean_bytes).hexdigest(),
                  identicalBytes=identical, method='independent stereo-power band onset evidence',
                  windowMs=20,hopMs=5,matchToleranceMs=MATCH_MS,timingReviewMs=TIMING_REVIEW_MS,
                  dynamicsReviewDb=DYNAMICS_REVIEW_DB,bandHz=BANDS,
                  limitations=['Onset candidates are not counted physical hits or a MIDI transcription.',
                    'Frequency bands overlap in real instruments; bleed, rolls, flams, cymbal tails and quiet ghosts can be missed or over-counted.',
                    'No verified kick/snare/tom/cymbal identity, open/close/pedal articulation, CC or velocity mapping.',
                    'Matching sample clocks and band onsets does not establish exact performance or zero drift.',
                    'Original user-selected stem remains authoritative. No automatic substitution, alignment, time stretch, or MIDI approval.'])
    if (original_clock['sampleRate'],original_clock['frames']) != (clean_clock['sampleRate'],clean_clock['frames']):
        report['reason']='Sample rate or frame count differs; align only a separate documented copy, never silently stretch.'
        return report
    a = candidates(original_audio,original_clock['sampleRate'])
    b = a if identical else candidates(clean_audio,clean_clock['sampleRate'])
    bands = {name:compare_band(a[name],b[name]) for name in BANDS}
    total = dict(originalCandidates=sum(v['originalCount'] for v in bands.values()),
                 candidateCandidates=sum(v['candidateCount'] for v in bands.values()),
                 matched=sum(v['matchedCount'] for v in bands.values()),
                 missing=sum(len(v['missing']) for v in bands.values()),
                 extra=sum(len(v['extra']) for v in bands.values()),
                 ambiguous=sum(v['ambiguityCount'] for v in bands.values()),
                 timingReview=sum(v['timingReviewCount'] for v in bands.values()),
                 dynamicsReview=sum(v['dynamicsReviewCount'] for v in bands.values()))
    status = ('duplicate-source-control' if identical else 'insufficient-evidence'
              if not total['originalCandidates'] or not total['candidateCandidates'] else 'discrepancies-review-required'
              if any(total[k] for k in ('missing','extra','ambiguous','timingReview','dynamicsReview'))
              else 'manual-review-required')
    report.update(status=status,bands=bands,counts=total,
                  cleanCandidateMayAssistAfterReview=status in ('discrepancies-review-required','manual-review-required'))
    return report


if __name__ == '__main__':
    job = json.load(sys.stdin)
    def checked(name):
        item=job['files'][name]
        data=Path(item['path']).read_bytes()
        if hashlib.sha256(data).hexdigest()!=item['sha256']:
            raise ValueError('Drum stem changed before comparison')
        return data
    report=compare(checked('source'),checked('candidate'))
    report['provenance']=job['provenance']
    Path('drum-source-gate.json').write_text(json.dumps(report,allow_nan=False))
