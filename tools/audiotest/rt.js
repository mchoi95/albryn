import { Audio } from '../../src/audio/audio.js';
import { TRACK_NAMES } from '../../src/audio/tracks.js';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// calls before unlock must be harmless no-ops (music is queued)
Audio.sfx('match', { combo: 3 });
Audio.setIntensity(0.5);
Audio.duck(0.5, 1);
Audio.music('title');
document.getElementById('b').addEventListener('click', async () => {
  const tc = performance.now(); const probe = new AudioContext(); const ctxMs = performance.now() - tc; probe.close();
  console.log('bare AudioContext creation ms', ctxMs.toFixed(1));
  const t0 = performance.now();
  Audio.unlock();
  console.log('unlock ms', (performance.now() - t0).toFixed(1), 'state', Audio.context.state, 'sr', Audio.context.sampleRate);
  Audio.unlock(); // idempotent
  await sleep(600);
  console.log('queued track playing:', Audio.currentTrack);
  for (const n of TRACK_NAMES) {
    Audio.music(n, { fade: 0.4 });
    Audio.music(n); // same name: no-op
    await sleep(700);
  }
  Audio.music('battle_ember');
  await sleep(300);
  // sfx storm like a 12-combo turn
  for (let i = 0; i < 30; i++) { Audio.sfx('swap', { n: i, row: i % 5 }); await sleep(20); }
  for (let c = 1; c <= 12; c++) { Audio.sfx('match', { combo: c, kind: c % 7 }); await sleep(120); }
  Audio.sfx('erupt', { n: 12 });
  for (let i = 0; i < 12; i++) { Audio.sfx('attack', { kind: i % 5 }); Audio.sfx('hit', { kind: i % 5, big: i > 9 }); await sleep(90); }
  Audio.setIntensity(1);
  Audio.duck(0.6, 1.2);
  Audio.sfx('skill', { kind: 2 });
  await sleep(500);
  for (const n of ['pick', 'drop', 'enemyAttack', 'hurt', 'heal', 'ward', 'bind', 'blight', 'monsterDie', 'bossDie', 'roar', 'bell', 'timerTick', 'timerEnd', 'click', 'page', 'summon', 'reveal', 'levelup', 'evolve', 'coin', 'error']) { Audio.sfx(n, {}); await sleep(60); }
  Audio.sfx('nonexistent');
  Audio.setVolumes({ music: 0.3, sfx: 0.8 });
  console.log('volumes', JSON.stringify(Audio.volumes));
  Audio.music('victory');
  await sleep(300);
  Audio.music('victory'); // still sounding: no restart
  await sleep(9500);
  console.log('after one-shot finished, current =', Audio.currentTrack);
  Audio.music('victory'); // replay allowed
  console.log('replayed:', Audio.currentTrack);
  await sleep(500);
  Audio.music(null);
  await sleep(1500);
  console.log('stopped, current =', Audio.currentTrack, 'sfx voices left', Audio._test.engine().sfxVoices);
  window.DONE = true;
});
