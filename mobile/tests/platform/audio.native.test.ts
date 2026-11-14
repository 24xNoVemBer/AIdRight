import { speakerTest, speak, stop } from '../../src/platform/audio';
import { createAudioPlayer } from 'expo-audio';
import * as Speech from 'expo-speech';

jest.mock('expo-audio', () => ({ createAudioPlayer: jest.fn() }));
jest.mock('expo-speech', () => ({ stop: jest.fn(async () => {}), speak: jest.fn() }));

test('fatal speech interrupts cue and releases player', async () => {
  const remove = jest.fn(); const unsubscribe = jest.fn();
  (createAudioPlayer as jest.Mock).mockReturnValue({ play: jest.fn(), remove, addListener: () => ({ remove: unsubscribe }) });
  const cue = speakerTest(); await new Promise(resolve => setTimeout(resolve, 0));
  const fatal = speak('warning', 'fatal'); await new Promise(resolve => setTimeout(resolve, 0));
  const options = (Speech.speak as jest.Mock).mock.calls[0][1]; options.onDone();
  await Promise.all([cue, fatal]); expect(remove).toHaveBeenCalledTimes(1); expect(unsubscribe).toHaveBeenCalledTimes(1); await stop();
});

test('speech errors reject to caller', async () => {
  const pending = speak('bad'); await new Promise(resolve => setTimeout(resolve, 0));
  const options = (Speech.speak as jest.Mock).mock.calls.at(-1)[1]; options.onError(Error('speaker failed'));
  await expect(pending).rejects.toThrow('speaker failed');
});

test('player startup failure is reported and its listener is removed', async () => {
  const remove = jest.fn(); const unsubscribe = jest.fn();
  (createAudioPlayer as jest.Mock).mockReturnValue({ play: () => { throw Error('play failed'); }, remove, addListener: () => ({ remove: unsubscribe }) });
  await expect(speakerTest()).rejects.toThrow('play failed'); expect(remove).toHaveBeenCalledTimes(1); expect(unsubscribe).toHaveBeenCalledTimes(1);
});
