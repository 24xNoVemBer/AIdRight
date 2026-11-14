import type { Page } from '@playwright/test';

declare global {
  interface Window {
    cameraTest: {
      requests: number;
      stopped: number;
      completions: number;
      delay: boolean;
      denyNext: boolean;
      constraints: MediaStreamConstraints[];
      resolve: () => void;
      end: () => void;
    };
  }
}

export async function mockCamera(
  page: Page,
  options: { deny?: boolean; delay?: boolean; unavailable?: boolean; blockPreview?: boolean } = {}
) {
  await page.addInitScript((settings) => {
    if (settings.blockPreview) {
      const play = HTMLMediaElement.prototype.play;
      let blocked = true;
      HTMLMediaElement.prototype.play = function () {
        if (blocked) {
          blocked = false;
          return Promise.reject(new DOMException('Blocked by test', 'NotAllowedError'));
        }
        return play.call(this);
      };
    }
    window.cameraTest = {
      requests: 0,
      stopped: 0,
      completions: 0,
      delay: !!settings.delay,
      denyNext: !!settings.deny,
      constraints: [],
      resolve: () => {},
      end: () => {},
    };
    document.addEventListener('first-aide:countdown-complete', () => window.cameraTest.completions++);
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: settings.unavailable
        ? undefined
        : {
            getUserMedia: async (constraints: MediaStreamConstraints) => {
              const state = window.cameraTest;
              state.requests++;
              state.constraints.push(constraints);
              if (state.denyNext) {
                state.denyNext = false;
                throw new DOMException('Denied by test', 'NotAllowedError');
              }
              if (state.delay) {
                await new Promise<void>((resolve) => {
                  state.resolve = resolve;
                });
              }
              const canvas = document.createElement('canvas');
              canvas.width = 640;
              canvas.height = 360;
              const context = canvas.getContext('2d')!;
              context.fillStyle = '#1e293b';
              context.fillRect(0, 0, 640, 360);
              const stream = canvas.captureStream(1);
              const track = stream.getVideoTracks()[0]!;
              const stop = track.stop.bind(track);
              track.stop = () => {
                state.stopped++;
                stop();
              };
              state.end = () => track.dispatchEvent(new Event('ended'));
              return stream;
            },
          },
    });
  }, options);
}

export async function reachCalibration(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Tôi đã hiểu, bắt đầu' }).click();
  await page.getByRole('button', { name: /Cho phép camera/ }).click();
  await page.getByRole('button', { name: 'Đuối nước (trẻ em)', exact: true }).click();
  await page.getByRole('button', { name: /Đã đặt xong/ }).click();

  if (await page.evaluate(() => window.innerWidth < window.innerHeight)) {
    await page.getByRole('button', { name: 'Đã xoay ngang' }).click();
  }

  await page.getByRole('button', { name: 'Tiếp tục vào căn chỉnh' }).click();

  // Wait until calibration screen (UI-05 or UI-05b) is active
  await page.locator('main[data-screen="UI-05"], main[data-screen="UI-05b"]').waitFor({ timeout: 4000 });
}
