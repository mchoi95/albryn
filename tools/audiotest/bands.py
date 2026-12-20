import sys, glob, os, wave, numpy as np
def load(p):
    w = wave.open(p); a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32)/32767
    return a.reshape(-1, w.getnchannels()).mean(axis=1), w.getframerate()
edges=[20,150,400,1200,3000,8000,16000]
print('%-28s'%'file', ' '.join('%8s'%f'{edges[i]}-{edges[i+1]}' for i in range(len(edges)-1)))
for p in sorted(glob.glob(sys.argv[1])):
    x, sr = load(p); X = np.abs(np.fft.rfft(x))**2; f = np.fft.rfftfreq(len(x), 1/sr)
    tot = X.sum()
    row=[10*np.log10(X[(f>=edges[i])&(f<edges[i+1])].sum()/tot+1e-12) for i in range(len(edges)-1)]
    print('%-28s'%os.path.basename(p), ' '.join('%8.1f'%v for v in row))
