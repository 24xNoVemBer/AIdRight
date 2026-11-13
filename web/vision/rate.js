// Đo nhịp ép tim và đếm số lần ép theo thời gian thực từ chuỗi y cổ tay.
// Dùng: const m = new RateMeter(); mỗi khung hình gọi m.push(tGiay, yCoTay hoặc null);
// m.state luôn là kết quả mới nhất (cập nhật mỗi 1 giây).
import { FS, BAND, bandpass, findPeaks, rateFft, periodicity, std } from "./signal.js";

// Tăng mỗi khi đổi cách đo, để trang thử hiện ra và biết điện thoại đang chạy bản nào.
export const VERSION = "13/11-c: nhấc búp bê (doll_lifted): quỳ thẳng/đứng, hông đứng yên";

const DEFAULTS = {
  windowS: 8, // độ dài cửa sổ phân tích
  minS: 4, // cần ít nhất chừng này giây liên tục mới đo
  everyS: 1, // chu kỳ cập nhật
  medianN: 5, // lấy trung vị của N ước lượng gần nhất
  warmup: 5, // số lần ép đầu tiên chỉ hiện "Đang đo…"
  minPeriodicity: 0.5, // tỉ lệ năng lượng trong dải 1–3 Hz; dưới mức này coi như không ép
  minStd: 0.004, // biên độ tối thiểu của y (đơn vị ảnh chuẩn hóa 0–1)
  edgeS: 0.5, // không đếm đỉnh sát mép phải cửa sổ, chờ cửa sổ sau
  baseK: 2, // cổ tay lệch khỏi chỗ ép quá 2 lần biên độ ép thì không tính
  rawPromK: 0.2, // lúc đếm bù: y gốc phải nhô lên ít nhất chừng này lần biên độ ép so với hai bên (trong nửa nhịp)
  onPeak: null, // (t, count) => {} gọi mỗi khi đếm thêm một lần ép, t là thời điểm của đỉnh
  maxGapS: 0.5, // mất cổ tay lâu hơn chừng này thì cắt cửa sổ
  // độ trễ đổi trạng thái (lần/phút), theo spec UI v2
  slowIn: 100,
  slowOut: 103,
  fastIn: 120,
  fastOut: 117,
};

const median = (a) => {
  const s = [...a].sort((x, y) => x - y);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

export class RateMeter {
  constructor(opts = {}) {
    this.o = { ...DEFAULTS, ...opts };
    this.count = 0;
    this.reset();
  }

  // Xóa cửa sổ và lịch sử nhịp, giữ số lần ép (dùng khi mất khung).
  reset() {
    this.buf = []; // y lấy mẫu lại đều 15 Hz
    this.t0 = null; // thời điểm của buf[0]
    this.last = null; // mẫu thô gần nhất {t, y}
    this.nextUpdate = null;
    this.hist = [];
    this.lastPeakT = -Infinity;
    this.offT = [];
    this.zone = null;
    this.state = { active: false, rate_bpm: null, raw_bpm: null, count: this.count, zone: null };
  }

  // Đặt lại bộ đếm (ví dụ đầu mỗi chu kỳ 30 ép).
  resetCount() {
    this.count = 0;
    this.state = { ...this.state, count: 0 };
  }

  // handsOff = true: khung này người tập đã rời tư thế ép (vai nhô lên / đứng dậy, xem pose.js).
  // Vẫn đưa y vào cửa sổ để đo nhịp, nhưng không đếm đỉnh rơi vào lúc đó.
  push(t, y, handsOff = false) {
    const o = this.o;
    if (handsOff) this.offT.push(t);
    while (this.offT.length && this.offT[0] < t - o.windowS - 1) this.offT.shift();
    // Mất cổ tay ngắn (≤ maxGapS) thì bỏ qua, mẫu sau sẽ nội suy nối qua; lâu hơn thì cắt cửa sổ.
    if (this.last && t - this.last.t > o.maxGapS) this.reset();
    if (y == null) return this.state;
    if (!this.last) {
      this.buf = [y];
      this.t0 = t;
      this.last = { t, y };
      this.nextUpdate = t + o.minS;
      return this.state;
    }
    // nội suy tuyến tính lên lưới 1/FS
    const dt = 1 / FS;
    let tg = this.t0 + this.buf.length * dt;
    while (tg <= t) {
      const a = (tg - this.last.t) / (t - this.last.t);
      this.buf.push(this.last.y + a * (y - this.last.y));
      tg += dt;
    }
    this.last = { t, y };
    const maxLen = Math.round(o.windowS * FS);
    if (this.buf.length > maxLen) {
      const drop = this.buf.length - maxLen;
      this.buf.splice(0, drop);
      this.t0 += drop * dt;
    }
    if (t >= this.nextUpdate) {
      this.nextUpdate = t + o.everyS;
      this._update(o.edgeS);
    }
    return this.state;
  }

  // Gọi khi dừng ép (hết đoạn) để đếm nốt các đỉnh còn chờ ở mép cửa sổ.
  finish() {
    if (this.buf.length >= this.o.minS * FS) this._update(0);
    return this.state;
  }

  _update(edgeS) {
    const o = this.o;
    const x = this.buf;
    if (x.length < o.minS * FS) return;
    const active = periodicity(x, BAND) >= o.minPeriodicity && std(x) > o.minStd;
    if (!active) {
      this.state = { ...this.state, active: false, count: this.count };
      return;
    }
    const yb = bandpass(x);
    const raw = rateFft(yb);
    this.hist.push(raw);
    if (this.hist.length > o.medianN) this.hist.shift();

    // đếm các đỉnh mới (đã qua mép phải ít nhất edgeS giây)
    const tEnd = this.t0 + (x.length - 1) / FS;
    const minGap = Math.floor(FS / 3.2) / FS;
    const sb = std(yb);
    const peaks = findPeaks(yb, Math.floor(FS / 3.2), 0.4 * sb);
    // Chỉ đếm khi cổ tay ở gần chỗ ép quen thuộc (trung vị y của cửa sổ): lệch quá baseK lần
    // biên độ ép là đang quỳ xuống / đứng dậy, không phải ép (clip 09: 36 → 31, thật là 30).
    const xs = [...x].sort((a, b) => a - b);
    const base = xs[xs.length >> 1];
    const p2p = 2 * Math.SQRT2 * sb; // biên độ đỉnh-đỉnh của sóng ép
    // Vừa nhận ra đang ép thì đếm bù cả cửa sổ, nhưng chỉ nhận đỉnh mà y gốc (chưa lọc) cũng có
    // đỉnh thật quanh đó. Lúc quỳ xuống, y chỉ trôi một chiều; bộ lọc biến đoạn trôi đó thành
    // đỉnh giả (clip 09 trên Brave: 32 → 30).
    const catchUp = this.lastPeakT === -Infinity; // lần đầu thấy ép kể từ reset()
    const h = Math.round((0.5 * 60 * FS) / raw); // nửa nhịp, tính theo mẫu
    const realPeak = (i) => {
      const lo = (k0, k1) => Math.min(...x.slice(Math.max(0, k0), Math.max(0, k1)));
      const top = Math.max(...x.slice(Math.max(0, i - 2), i + 3));
      return Math.min(top - lo(i - h, i), top - lo(i + 1, i + h + 1)) >= o.rawPromK * p2p;
    };
    const cand = peaks.filter((i) => this.t0 + i / FS <= tEnd - edgeS && Math.abs(x[i] - base) <= o.baseK * p2p && (!catchUp || realPeak(i)));
    // Vừa chuyển sang đang ép: bỏ các đỉnh lẻ đứng tách hẳn khỏi chuỗi ép (cách lần ép kế tiếp quá
    // 2,5 nhịp), ví dụ một cử động lúc vào tư thế rồi mấy giây sau mới ép (iPhone 12/11: 32 → 31, thật 30).
    let from = 0;
    if (!this.state.active) {
      const gapMax = 2.5 * (60 / raw) * FS;
      from = cand.length - 1;
      while (from > 0 && cand[from] - cand[from - 1] <= gapMax) from--;
    }
    for (const i of cand.slice(Math.max(0, from))) {
      const tp = this.t0 + i / FS;
      if (this.offT.some((u) => Math.abs(u - tp) < 0.04)) continue; // khung gần đỉnh nhất (± nửa khung)
      if (tp - this.lastPeakT >= minGap) {
        this.count++;
        this.lastPeakT = tp;
        this.o.onPeak?.(tp, this.count);
      }
    }

    const rate = this.count >= o.warmup ? median(this.hist) : null;
    this.zone = nextZone(this.zone, rate, o);
    this.state = { active: true, rate_bpm: rate, raw_bpm: raw, count: this.count, zone: this.zone };
  }
}

// "slow" | "ok" | "fast" | null, có độ trễ để không nhấp nháy quanh ngưỡng.
export function nextZone(zone, rate, o = DEFAULTS) {
  if (rate == null) return null;
  if (zone === "slow") return rate > o.slowOut ? (rate > o.fastIn ? "fast" : "ok") : "slow";
  if (zone === "fast") return rate < o.fastOut ? (rate < o.slowIn ? "slow" : "ok") : "fast";
  if (rate < o.slowIn) return "slow";
  if (rate > o.fastIn) return "fast";
  return "ok";
}
