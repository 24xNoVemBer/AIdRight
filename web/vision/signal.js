// Xử lý tín hiệu cổ tay để đo nhịp ép tim. Bản JS của kill_test_1/cpr_rate.py, cho kết quả khớp với Python.
// Không phụ thuộc thư viện; chạy được trong trình duyệt và Node (để test).

export const FS = 15; // Hz, tần số xử lý cố định (camera ~30 fps, lấy 1 khung bỏ 1)
export const BAND = [1.0, 3.0]; // Hz, tương ứng 60–180 lần/phút

// Hệ số bộ lọc Butterworth bậc 3, dải thông 1–3 Hz, fs = 15 Hz.
// Sinh bằng scipy: butter(3, [1, 3], btype="bandpass", fs=15, output="sos") và sosfilt_zi(sos).
// Đổi FS hay BAND thì phải sinh lại (kill_test_1/export_fixtures.py in ra các số này).
const SOS = [
  [0.037158179042343024, 0.07431635808468605, 0.037158179042343024, 1.0, -1.0136176291336014, 0.38386403503541583],
  [1.0, 0.0, -1.0, 1.0, -0.5654865518013699, 0.5835023914965964],
  [1.0, -2.0, 1.0, 1.0, -1.614088328452495, 0.7852245334332524],
];
const ZI = [
  [0.3642845191179411, -0.11694123490896813],
  [-0.40144269816028405, -0.40144269816028405],
  [0, 0],
];
const PADLEN = 21; // như scipy.signal.sosfiltfilt mặc định

const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
export const std = (a) => {
  const m = mean(a);
  return Math.sqrt(a.reduce((s, v) => s + (v - m) * (v - m), 0) / a.length);
};

// Lọc một chiều, dạng chuyển vị trực tiếp II, giống scipy.signal.sosfilt với trạng thái đầu zi.
function sosfilt(x, zi) {
  let y = Float64Array.from(x);
  for (let s = 0; s < SOS.length; s++) {
    const [b0, b1, b2, , a1, a2] = SOS[s];
    let z0 = zi[s][0];
    let z1 = zi[s][1];
    const out = new Float64Array(y.length);
    for (let n = 0; n < y.length; n++) {
      const xn = y[n];
      const yn = b0 * xn + z0;
      z0 = b1 * xn - a1 * yn + z1;
      z1 = b2 * xn - a2 * yn;
      out[n] = yn;
    }
    y = out;
  }
  return y;
}

// Lọc thuận rồi ngược (không lệch pha), giống scipy.signal.sosfiltfilt (padtype="odd").
export function bandpass(x) {
  const n = x.length;
  if (n <= PADLEN) throw new Error(`Cần hơn ${PADLEN} mẫu để lọc, đang có ${n}`);
  const m = mean(x);
  const v = x.map((a) => a - m);
  const ext = new Float64Array(n + 2 * PADLEN);
  for (let i = 0; i < PADLEN; i++) ext[i] = 2 * v[0] - v[PADLEN - i];
  for (let i = 0; i < n; i++) ext[PADLEN + i] = v[i];
  for (let i = 0; i < PADLEN; i++) ext[PADLEN + n + i] = 2 * v[n - 1] - v[n - 2 - i];
  const x0 = ext[0];
  let y = sosfilt(ext, ZI.map((z) => z.map((c) => c * x0)));
  y.reverse();
  const y0 = y[0];
  y = sosfilt(y, ZI.map((z) => z.map((c) => c * y0)));
  y.reverse();
  return Array.from(y.subarray(PADLEN, PADLEN + n));
}

// Tìm đỉnh như scipy.signal.find_peaks(x, distance, prominence): lọc khoảng cách trước, rồi độ nổi.
export function findPeaks(x, distance, minProminence) {
  let peaks = [];
  for (let i = 1; i < x.length - 1; i++) {
    if (x[i] > x[i - 1]) {
      // xử lý đỉnh bằng phẳng: lấy điểm giữa
      let j = i;
      while (j + 1 < x.length && x[j + 1] === x[i]) j++;
      if (j + 1 < x.length && x[j + 1] < x[i]) peaks.push(Math.floor((i + j) / 2));
      i = j;
    }
  }
  if (distance > 1 && peaks.length > 1) {
    const keep = new Array(peaks.length).fill(true);
    const order = peaks.map((_, k) => k).sort((a, b) => x[peaks[b]] - x[peaks[a]] || b - a);
    for (const k of order) {
      if (!keep[k]) continue;
      for (let j = k - 1; j >= 0 && peaks[k] - peaks[j] < distance; j--) keep[j] = false;
      for (let j = k + 1; j < peaks.length && peaks[j] - peaks[k] < distance; j++) keep[j] = false;
    }
    peaks = peaks.filter((_, k) => keep[k]);
  }
  return peaks.filter((p) => prominence(x, p) >= minProminence);
}

function prominence(x, p) {
  const h = x[p];
  let leftMin = h;
  for (let i = p - 1; i >= 0 && x[i] <= h; i--) leftMin = Math.min(leftMin, x[i]);
  let rightMin = h;
  for (let i = p + 1; i < x.length && x[i] <= h; i++) rightMin = Math.min(rightMin, x[i]);
  return h - Math.max(leftMin, rightMin);
}

// Nhịp bằng đếm đỉnh trên tín hiệu đã lọc. Trả { bpm, peaks } hoặc bpm = null khi chưa đủ 4 đỉnh.
export function ratePeaks(y) {
  const s = std(y);
  if (s < 1e-6) return { bpm: null, peaks: [] };
  const peaks = findPeaks(y, Math.floor(FS / 3.2), 0.4 * s);
  if (peaks.length < 4) return { bpm: null, peaks };
  const bpm = ((peaks.length - 1) / ((peaks[peaks.length - 1] - peaks[0]) / FS)) * 60;
  return { bpm, peaks };
}

// Nhịp bằng phổ: cửa sổ Hanning, độn 0 tới 2^14 điểm, lấy tần số mạnh nhất trong dải 1–3 Hz.
// Chỉ tính DFT ở các bin trong dải, cho kết quả như numpy.fft.rfft rồi argmax.
const NFFT = 1 << 14;
export function rateFft(y) {
  const n = y.length;
  const w = y.map((v, i) => v * (n > 1 ? 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1)) : 1));
  const k0 = Math.ceil((BAND[0] * NFFT) / FS);
  const k1 = Math.floor((BAND[1] * NFFT) / FS);
  let best = -1;
  let bestK = k0;
  for (let k = k0; k <= k1; k++) {
    const step = (-2 * Math.PI * k) / NFFT;
    let re = 0;
    let im = 0;
    for (let i = 0; i < n; i++) {
      re += w[i] * Math.cos(step * i);
      im += w[i] * Math.sin(step * i);
    }
    const mag = re * re + im * im;
    if (mag > best) {
      best = mag;
      bestK = k;
    }
  }
  return ((bestK * FS) / NFFT) * 60;
}

// Tỉ lệ năng lượng trong dải [lo, hi] Hz trên tổng năng lượng (bỏ dưới 0,3 Hz). Gần 1 = đang ép đều.
// Mặc định 1,3–2,7 Hz như kill_test_1/scan.py; bộ đo thời gian thực dùng cả dải 1–3 Hz để không lỡ nhịp nhanh.
export function periodicity(x, [lo, hi] = [1.3, 2.7]) {
  const n = x.length;
  const m = mean(x);
  const w = x.map((v, i) => (v - m) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1))));
  let tot = 0;
  let band = 0;
  for (let k = 1; k <= Math.floor(n / 2); k++) {
    const f = (k * FS) / n;
    if (f <= 0.3) continue;
    let re = 0;
    let im = 0;
    const step = (-2 * Math.PI * k) / n;
    for (let i = 0; i < n; i++) {
      re += w[i] * Math.cos(step * i);
      im += w[i] * Math.sin(step * i);
    }
    const p = re * re + im * im;
    tot += p;
    if (f >= lo && f <= hi) band += p;
  }
  return tot > 0 ? band / tot : 0;
}
