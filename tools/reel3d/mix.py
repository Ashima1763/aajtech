#!/usr/bin/env python3
"""Aaj Tech reel final mix (Ashima, 22 Dec 2026: background music was too loud under the voice).

Usage: python3 tools/reel3d/mix.py <reel3d-data.json> <vo.mp3> <visual-noaudio.mp4> <out.mp4> [--music-only]

- voice 1.0
- music (tools/reel-music.mp3) at MUSIC_LEVEL, ducked hard under the voice (sidechain) and with a dip at
  1-4 kHz so it never competes with speech; 1.7 s fade-out before the end (apad if the voice is longer)
- whoosh-hit.mp3 at 0.6, 0.35 s before every scene change
- loudnorm I=-14 TP=-1.5
--music-only: no voice (music at 0.9, no ducking), for the last-resort music-only reel.
"""
import json, os, subprocess, sys

MUSIC_LEVEL = 0.32          # was 0.55 before 22 Dec 2026; never go above 0.4 without Ashima asking
DUCK = "sidechaincompress=threshold=0.015:ratio=12:attack=15:release=450:makeup=1"
VOICE_DIP = "equalizer=f=2500:t=q:w=1.2:g=-5"   # carve space for the voice

kit = os.path.dirname(os.path.abspath(__file__))
tools = os.path.dirname(kit)
data_p, vo, vis, out = sys.argv[1:5]
music_only = '--music-only' in sys.argv
d = json.load(open(data_p))
end = float(d['end'])
cuts = [s['start'] for s in d['scenes'][1:]]
music = os.path.join(tools, 'reel-music.mp3'); sfx = os.path.join(tools, 'whoosh-hit.mp3')
mdur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', music]).decode())
fade_st = max(0.0, min(end, mdur) - 1.7)

inputs = ['-i', vis, '-i', music]
if not music_only: inputs += ['-i', vo]
f = []
base = 3 if not music_only else 2
for k, c in enumerate(cuts):
    inputs += ['-i', sfx]
    ms = int(max(0, c - 0.35) * 1000)
    f.append(f"[{base + k}:a]adelay={ms}|{ms},volume=0.6[s{k}]")
sfx_lbl = ''.join(f"[s{k}]" for k in range(len(cuts)))
f.append(f"{sfx_lbl}amix=inputs={len(cuts)}:normalize=0[sfx]" if cuts else "anullsrc=r=44100:cl=stereo,atrim=0:0.1[sfx]")
if music_only:
    f.append(f"[1:a]aresample=44100,volume=0.9,afade=t=out:st={fade_st:.2f}:d=1.7,apad,atrim=0:{end}[md]")
    f.append(f"[md][sfx]amix=inputs=2:normalize=0,atrim=0:{end},loudnorm=I=-14:TP=-1.5[a]")
else:
    f.append(f"[2:a]aresample=44100,apad,atrim=0:{end},asplit=2[v1][vk]")
    f.append(f"[1:a]aresample=44100,volume={MUSIC_LEVEL},{VOICE_DIP},afade=t=out:st={fade_st:.2f}:d=1.7,apad,atrim=0:{end}[m]")
    f.append(f"[m][vk]{DUCK}[md]")
    f.append(f"[v1][md][sfx]amix=inputs=3:normalize=0,atrim=0:{end},loudnorm=I=-14:TP=-1.5[a]")
cmd = ['ffmpeg', '-y', '-loglevel', 'error', *inputs, '-filter_complex', ';'.join(f), '-map', '0:v', '-map', '[a]',
       '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', f"{end}", out]
subprocess.run(cmd, check=True)
print('mixed', out, f"music level {MUSIC_LEVEL}", f"{len(cuts)} whooshes")
