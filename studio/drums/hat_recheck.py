"""Compare two Drumforge decay CSVs with unchanged MIDI timing."""
import argparse
import csv
import math
import statistics
import sys


def compare(before, after, targets):
    if not targets or len(before) != len(after):
        raise ValueError('Provide target milliseconds and matching hit counts')
    changes = {}
    for a, b in zip(before, after):
        if a['seconds'] != b['seconds'] or a['key'] != b['key']:
            raise ValueError('Use identical MIDI for both passes')
        ms = round(float(a['seconds']) * 1000)
        if ms in changes:
            raise ValueError('Ambiguous simultaneous hats')
        if 'incomplete' in (a['cue'], b['cue']):
            continue
        old, new = [sum(abs(float(row[k])) for k in ('mid_delta_db', 'tail_delta_db'))/2
                    for row in (a, b)]
        if not all(map(math.isfinite, (old, new))):
            raise ValueError('Invalid decay measurement')
        changes[ms] = old, new, a['caution'], b['caution']
    controls = [abs(old-new) for t,(old,new,ca,cb) in changes.items()
                if t not in targets and not ca and not cb]
    if not controls or not set(targets).issubset(changes):
        raise ValueError('Need complete targets and unaffected control strokes')
    floor = statistics.median(controls)
    for t in sorted(set(targets)):
        old, new, ca, cb = changes[t]
        cue = 'within variation' if abs(old-new) <= floor else 'closer' if new < old else 'recheck'
        yield t, round(old,3), round(new,3), round(floor,3), cue, ca or cb


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('before')
    parser.add_argument('after')
    parser.add_argument('targets', nargs='+', type=int)
    args = parser.parse_args()
    with open(args.before, newline='') as first, open(args.after, newline='') as second:
        rows = list(compare(list(csv.DictReader(first)), list(csv.DictReader(second)), args.targets))
    writer = csv.writer(sys.stdout)
    writer.writerow(['ms','before_db','after_db','control_median_db','cue','caution'])
    writer.writerows(rows)
