import { createAudioPlayer } from 'expo-audio';
import * as Speech from 'expo-speech';
import { createAudioService } from './policy';

let player: ReturnType<typeof createAudioPlayer> | undefined;
let cancelCue: (() => void) | undefined;
let cancelSpeech: (() => void) | undefined;
const audio = createAudioService({
  async stop() {
    cancelCue?.(); cancelSpeech?.();
    if (player) { player.remove(); player = undefined; }
    await Speech.stop();
  },
  cue() {
    return new Promise<void>((resolve, reject) => {
      try {
        const current = createAudioPlayer(require('../../assets/speaker-test.wav'));
        player = current;
        let finished = false;
        const finish = (error?: Error) => { if (finished) return; finished = true; clearTimeout(timer); sub.remove(); if (player === current) { current.remove(); player = undefined; } cancelCue = undefined; error ? reject(error) : resolve(); };
        const sub = current.addListener('playbackStatusUpdate', status => { if (status.didJustFinish) finish(); });
        const timer = setTimeout(() => finish(Error('Speaker cue timed out')), 10000);
        cancelCue = () => finish();
        try { current.play(); } catch (error) { finish(error instanceof Error ? error : Error(String(error))); }
      } catch (error) { if (player) { player.remove(); player = undefined; } reject(error); }
    });
  },
  speech(text) {
    return new Promise<void>((resolve, reject) => {
      let finished = false;
      const finish = (error?: Error) => { if (finished) return; finished = true; cancelSpeech = undefined; error ? reject(error) : resolve(); };
      cancelSpeech = () => finish();
      try { Speech.speak(text, { language: 'vi-VN', onDone: () => finish(), onStopped: () => finish(), onError: error => finish(error) }); } catch (error) { finish(error instanceof Error ? error : Error(String(error))); }
    });
  },
});
export const { speakerTest, speak, stop } = audio;
