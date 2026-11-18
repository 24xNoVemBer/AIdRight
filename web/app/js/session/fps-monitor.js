/**
 * Bộ đo tốc độ khung hình (FPS) trong phiên tập (mục B6x của spec).
 * Không phụ thuộc DOM; chạy được trong Node để kiểm thử hiện tượng máy nóng / tụt khung hình.
 */

const DEFAULT_FPS_OPTIONS = Object.freeze({
  windowSec: 3,
  minSamples: 6,
  throttleBelowFps: 10,
  recoverAtFps: 12,
  throttleHoldSec: 5,
});

/**
 * Khởi tạo bộ đo tốc độ khung hình.
 * @param {Partial<typeof DEFAULT_FPS_OPTIONS>} [opts]
 */
export function createFpsMonitor(opts = {}) {
  const cfg = { ...DEFAULT_FPS_OPTIONS, ...opts };
  let timestamps = [];
  let sumIntervals = 0;
  let intervalCount = 0;
  let minWindowFps = null;
  let lowSince = null;
  let currentlyThrottled = false;
  let everThrottled = false;
  let currentFps = null;

  function recordFrame(tSec) {
    const t = Number(tSec);
    if (!Number.isFinite(t)) {
      return getSnapshot();
    }

    if (timestamps.length > 0) {
      const prev = timestamps[timestamps.length - 1];
      if (t < prev) {
        reset();
      } else if (t > prev) {
        const dt = t - prev;
        // Bỏ khoảng nghỉ dài khi tạm dừng phiên để không tính nhầm là tụt FPS
        if (dt <= 2.0) {
          sumIntervals += dt;
          intervalCount += 1;
        }
      }
    }

    timestamps.push(t);
    while (timestamps.length > 1 && timestamps[0] < t - cfg.windowSec) {
      timestamps.shift();
    }

    if (timestamps.length >= cfg.minSamples) {
      const span = timestamps[timestamps.length - 1] - timestamps[0];
      if (span > 0.25) {
        const fpsNow = (timestamps.length - 1) / span;
        currentFps = Math.round(fpsNow * 10) / 10;
        if (minWindowFps === null || currentFps < minWindowFps) {
          minWindowFps = Math.round(currentFps);
        }

        if (fpsNow < cfg.throttleBelowFps) {
          if (lowSince === null) {
            lowSince = t;
          }
          if (t - lowSince >= cfg.throttleHoldSec) {
            currentlyThrottled = true;
            everThrottled = true;
          }
        } else if (fpsNow >= cfg.recoverAtFps) {
          lowSince = null;
          currentlyThrottled = false;
        }
      }
    }

    return getSnapshot();
  }

  function getSnapshot() {
    const avg =
      intervalCount > 0 && sumIntervals > 0
        ? Math.round(intervalCount / sumIntervals)
        : currentFps !== null
          ? Math.round(currentFps)
          : null;
    return {
      current: currentFps,
      avg,
      min: minWindowFps !== null ? minWindowFps : avg,
      activeWarning: currentlyThrottled,
      throttled: everThrottled,
    };
  }

  function toResultFps() {
    const snap = getSnapshot();
    return {
      avg: snap.avg,
      min: snap.min,
      throttled: snap.throttled,
    };
  }

  function reset() {
    timestamps = [];
    lowSince = null;
    currentlyThrottled = false;
    currentFps = null;
  }

  return {
    recordFrame,
    getSnapshot,
    toResultFps,
    reset,
  };
}

export default createFpsMonitor;
