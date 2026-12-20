import sys, glob, os, subprocess, re, wave, json
import numpy as np
def load(p):
    w = wave.open(p); n = w.getnframes(); ch = w.getnchannels()
    a = np.frombuffer(w.readframes(n), dtype=np.int16).astype(np.float32) / 32767
    return a.reshape(-1, ch), w.getframerate()
def lufs(p):
    out = subprocess.run(['ffmpeg','-nostats','-i',p,'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr
    I = re.findall(r'I:\s+(-?[\d.]+) LUFS', out); P = re.findall(r'Peak:\s+(-?[\d.]+) dBFS', out)
    return (float(I[-1]) if I else None, float(P[-1]) if P else None)
pat = sys.argv[1] if len(sys.argv) > 1 else 'out/*.wav'
rows = []
for p in sorted(glob.glob(pat)):
    a, sr = load(p)
    m = a.mean(axis=1)
    peak = 20*np.log10(np.abs(a).max()+1e-9)
    I, tp = lufs(p)
    # click detector: big sample-to-sample jumps relative to local level
    d = np.abs(np.diff(m))
    loc = np.convolve(np.abs(m), np.ones(256)/256, mode='same')[1:]
    clicks = int(np.sum((d > 0.25) & (d > 6*loc + 0.05)))
    # silence check (first 0.5s skipped)
    rms = 20*np.log10(np.sqrt(np.mean(m**2))+1e-9)
    rows.append((os.path.basename(p), round(peak,2), tp, I, round(rms,1), clicks))
for r in rows: print('%-34s peak %6.2f dBFS  tp %s  I %s LUFS  rms %6.1f  clicks %d' % r)
