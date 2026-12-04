/**
 * Bộ theo dõi chạm cho bài Cầm máu (docs/plans/2026-12-04-cam-mau-khong-ai.md mục 8, Owner duyệt 04/12).
 * Điện thoại nằm ngửa làm "vết thương"; người tập ép lòng bàn tay qua khăn mỏng lên màn hình.
 * Module thuần: nhận sự kiện chạm kèm thời điểm (ms), không đụng DOM, chạy được trên Node.
 * Kết quả `pressing` đưa vào engine dưới dạng tín hiệu `signals.palm_on_screen`.
 */

/** Ngưỡng ân hạn mặc định (ms): rời hết tay ngắn hơn ngưỡng này thì chưa tính là nhấc tay. */
export const DEFAULT_LIFT_GRACE_MS = 400;

/**
 * Còn tính là "đang ép" hay không, ở một thời điểm lấy mẫu.
 * @param {{ activeCount: number, msSinceAllReleased: number | null, graceMs: number }} input
 *   - activeCount: số điểm chạm đang đặt trên màn hình.
 *   - msSinceAllReleased: số ms kể từ lúc điểm chạm cuối cùng rời màn hình; null nếu chưa rời lần nào
 *     kể từ lần đặt tay gần nhất.
 *   - graceMs: ngưỡng ân hạn.
 * @returns {boolean}
 */
export function isStillPressing({ activeCount, msSinceAllReleased, graceMs }) {
  if (activeCount > 0) return true;
  // Chưa rời tay lần nào kể từ lần đặt gần nhất: không có điểm chạm thì cũng không có gì để ân hạn.
  if (msSinceAllReleased === null) return false;
  // Rời tay ngắn hơn ngưỡng là dịch tay / cảm ứng chập chờn; đúng bằng ngưỡng trở lên mới là nhấc tay.
  return msSinceAllReleased < graceMs;
}

/**
 * @param {{ graceMs?: number }} [options]
 */
export function createTouchHoldTracker({ graceMs = DEFAULT_LIFT_GRACE_MS } = {}) {
  const active = new Set();
  let allReleasedAt = null;
  let everTouched = false;

  function release(id, tMs) {
    if (!active.delete(id)) return;
    if (active.size === 0) allReleasedAt = tMs;
  }

  return {
    /** Một điểm chạm đặt xuống (pointerdown). */
    down(id, tMs) {
      active.add(id);
      everTouched = true;
      allReleasedAt = null;
    },
    /** Một điểm chạm nhấc lên (pointerup). */
    up(id, tMs) {
      release(id, tMs);
    },
    /** Trình duyệt huỷ điểm chạm (pointercancel): xử lý như nhấc lên. */
    cancel(id, tMs) {
      release(id, tMs);
    },
    reset() {
      active.clear();
      allReleasedAt = null;
      everTouched = false;
    },
    /** @returns {{ pressing: boolean, everTouched: boolean, activeCount: number }} */
    sample(tMs) {
      const pressing = everTouched && isStillPressing({
        activeCount: active.size,
        msSinceAllReleased: allReleasedAt === null ? null : Math.max(0, tMs - allReleasedAt),
        graceMs,
      });
      return { pressing, everTouched, activeCount: active.size };
    },
  };
}
