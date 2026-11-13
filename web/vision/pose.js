// Lớp nhận diện tư thế trên trình duyệt (MediaPipe Tasks Vision) và phát tín hiệu cho app theo hợp đồng JSON.
// Dùng:
//   const v = await createVision({ onFrame: (msg) => ... });
//   v.attach(videoElement);  // camera hoặc file video
//   v.stop();
// msg = { t, person_found, doll_found, signals: {...}, compression: { active, rate_bpm, count, zone },
//         debug: { wrists, shoulders_visible } }
import { RateMeter } from "./rate.js";

// Ghim phiên bản để bản demo không đổi khi thư viện cập nhật.
const TASKS_VERSION = "0.10.14";
const CDN = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${TASKS_VERSION}`;
const MODELS = {
  lite: "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
  full: "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task",
};

// Chỉ số điểm khớp MediaPipe Pose
const L_SHOULDER = 11;
const R_SHOULDER = 12;
const L_WRIST = 15;
const R_WRIST = 16;
const L_HIP = 23;
const R_HIP = 24;
const L_KNEE = 25;
const R_KNEE = 26;
const MIN_VIS = 0.5;

const PROCESS_FS = 15; // xử lý 15 khung/giây, đủ cho dải 1–3 Hz và nhẹ cho điện thoại

export async function createVision({ model = "full", onFrame = () => {}, rate = {} } = {}) {
  const { FilesetResolver, PoseLandmarker } = await import(`${CDN}/vision_bundle.mjs`);
  const fileset = await FilesetResolver.forVisionTasks(`${CDN}/wasm`);
  const make = (delegate) =>
    PoseLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: MODELS[model] ?? model, delegate },
      runningMode: "VIDEO",
      numPoses: 1,
    });
  async function create() {
    try {
      return await make("GPU");
    } catch {
      return await make("CPU"); // máy không có WebGL2
    }
  }
  let landmarker = await create();
  let used = false; // đã xử lý khung nào chưa
  let restarting = null;

  // Ở chế độ VIDEO, MediaPipe bám theo người từ khung trước. Đổi sang video khác hay tua lại
  // thì phải tạo bộ nhận diện mới, nếu không nó tiếp tục bám chỗ cũ và mất người.
  function restart() {
    if (!used) return Promise.resolve();
    restarting ??= (async () => {
      landmarker.close();
      landmarker = await create();
      used = false;
      restarting = null;
    })();
    return restarting;
  }

  const meter = new RateMeter(rate);
  // Hướng ép theo hướng cánh tay, để đo được cả khi ảnh bị xoay (khóa xoay màn hình bật nhưng cầm
  // máy ngang: iPhone vẫn gửi khung dọc, người nằm nghiêng 90° trong ảnh). Xem armSignal.
  const arm = { axis: 0, dirs: [], hist: [], offSince: null, liftSince: null, hips: [] };
  let video = null;
  let handle = 0;
  let lastT = -Infinity;
  let lastVideoTime = -1;
  // Có requestVideoFrameCallback thì chỉ xử lý khi có khung hình mới thật, với đúng thời điểm
  // của khung đó. Lấy mẫu theo video.currentTime mỗi 1/15 giây sẽ xử lý một khung hai lần khi
  // camera/file dưới 15 khung/giây (webcam tối: 10 khung/giây), làm méo trục thời gian và
  // sinh đỉnh giả (clip 09: đếm 34 thay vì 30).
  const HAS_RVFC = typeof HTMLVideoElement !== "undefined" && "requestVideoFrameCallback" in HTMLVideoElement.prototype;
  const schedule = () => {
    handle = HAS_RVFC ? video.requestVideoFrameCallback(onVideoFrame) : requestAnimationFrame((now) => onVideoFrame(now));
  };
  const cancel = () => {
    if (!video) return;
    if (HAS_RVFC) video.cancelVideoFrameCallback(handle);
    else cancelAnimationFrame(handle);
  };

  let liveT0 = null;
  function onVideoFrame(now, meta) {
    if (!video) return;
    schedule();
    if (restarting || video.readyState < 2 || video.paused) return;
    // Camera trực tiếp: Safari trên iPhone cho mediaTime/currentTime đứng yên với luồng camera,
    // nên mọi khung bị coi là trùng và không khung nào được xử lý. Dùng đồng hồ trình duyệt.
    let t;
    if (video.srcObject) {
      const s = (now ?? performance.now()) / 1000;
      liveT0 ??= s;
      t = s - liveT0;
    } else {
      t = meta?.mediaTime ?? video.currentTime;
    }
    if (t === lastVideoTime) return;
    lastVideoTime = t;
    if (t < lastT) {
      // tua lại video
      meter.reset();
      meter.resetCount();
      lastT = -Infinity;
      restart();
      return;
    }
    if (t - lastT < 1 / PROCESS_FS - 0.005) return;
    lastT = t;
    process(video, t);
  }

  // Mốc thời gian gửi MediaPipe theo giờ của video (như bản Python), vì bộ làm mượt điểm khớp
  // dựa vào khoảng cách giữa các mốc. Mốc phải tăng dần nên cộng thêm độ dời khi video tua lại.
  let lastTs = 0;
  let tsBase = 0;
  function process(el, t) {
    let ts = tsBase + t * 1000;
    if (ts <= lastTs) {
      tsBase = lastTs + 1 - t * 1000;
      ts = lastTs + 1;
    }
    lastTs = ts;
    used = true;
    const msg = toMessage(t, landmarker.detectForVideo(el, ts).landmarks?.[0], meter, arm, el.videoWidth / el.videoHeight || 1);
    onFrame(msg);
    return msg;
  }

  return {
    meter,
    // Xử lý đúng một khung ở thời điểm t (giây). Dùng để chạy lại video theo từng khung khi thử nghiệm.
    process,
    // Tạo lại bộ nhận diện (gọi khi đổi nguồn video mà không qua attach).
    restart,
    async attach(el) {
      cancel();
      video = el;
      lastT = -Infinity;
      lastVideoTime = -1;
      liveT0 = null;
      arm.axis = 0;
      arm.dirs = [];
      arm.hist = [];
      arm.offSince = null;
      arm.liftSince = null;
      arm.hips = [];
      meter.reset();
      meter.resetCount();
      await restart();
      schedule();
    },
    stop() {
      cancel();
      video = null;
    },
    close() {
      this.stop();
      landmarker.close();
    },
  };
}

// Hướng ép theo hướng cánh tay (vai → cổ tay), làm tròn về 1 trong 4 hướng thẳng của ảnh vì điện
// thoại chỉ xoay theo nấc 90°. Ảnh đứng thì vẫn là y cổ tay như cũ. Không chiếu theo đúng góc tay:
// góc tay đổi lúc người tập đi vào khung làm tín hiệu trôi mạnh, lấn mất nhịp ép (clip 09: 30 → 21).
// Đổi hướng khi hướng tay trung bình 3 giây gần nhất nằm trong 30° quanh một hướng thẳng khác.
const AXES = [[0, 1], [1, 0], [0, -1], [-1, 0]]; // xuống, phải, lên, trái (trong ảnh)
const ARM_WIN = 3;
function armSignal(t, lm, arm, aspect) {
  const wx = ((lm[L_WRIST].x + lm[R_WRIST].x) / 2) * aspect;
  const wy = (lm[L_WRIST].y + lm[R_WRIST].y) / 2;
  const dx = wx - ((lm[L_SHOULDER].x + lm[R_SHOULDER].x) / 2) * aspect;
  const dy = wy - (lm[L_SHOULDER].y + lm[R_SHOULDER].y) / 2;
  const n = Math.hypot(dx, dy);
  // Lúc đang ôm búp bê lên, tay chĩa ngang: không lấy làm hướng "xuống", kẻo dollLifted mất mốc.
  if (n > 0.02 && arm.liftSince == null) arm.dirs.push([t, dx / n, dy / n]);
  while (arm.dirs.length && arm.dirs[0][0] < t - ARM_WIN) arm.dirs.shift();
  if (arm.dirs.length) {
    const mx = arm.dirs.reduce((a, d) => a + d[1], 0) / arm.dirs.length;
    const my = arm.dirs.reduce((a, d) => a + d[2], 0) / arm.dirs.length;
    const m = Math.hypot(mx, my);
    const best = AXES.findIndex(([ax, ay]) => (mx * ax + my * ay) / m >= Math.cos(Math.PI / 6));
    if (m > 0.5 && best >= 0) arm.axis = best;
  }
  const [ax, ay] = AXES[arm.axis];
  return wx * ax + wy * ay;
}

// Tay còn trên ngực không. Lúc ép, vai và cổ tay chỉ nhún tại chỗ (≤ 0,3 lần chiều dài cánh tay).
// Rời tư thế ép thì một trong hai dịch xa khỏi vị trí trung vị 6 giây gần nhất quá 0,4 lần chiều dài
// cánh tay, theo bất kỳ hướng nào: quỳ thẳng lên, đứng dậy (clip 10: 0,6–0,85 lần), hay nghiêng người
// lên đầu búp bê để ngửa đầu, thổi ngạt (tay rời ngực ra trán và cằm). Chưa đủ 1 giây thì coi như còn.
const HANDS_K = 0.4;
const HANDS_WIN = 6;
const HANDS_HOLD = 0.2;
const med = (a) => {
  const s = [...a].sort((x, y) => x - y);
  return s[s.length >> 1];
};
function handsOnChest(t, lm, arm, aspect) {
  const sx = ((lm[L_SHOULDER].x + lm[R_SHOULDER].x) / 2) * aspect;
  const sy = (lm[L_SHOULDER].y + lm[R_SHOULDER].y) / 2;
  const wx = ((lm[L_WRIST].x + lm[R_WRIST].x) / 2) * aspect;
  const wy = (lm[L_WRIST].y + lm[R_WRIST].y) / 2;
  arm.hist.push([t, sx, sy, wx, wy, Math.hypot(wx - sx, wy - sy)]);
  while (arm.hist[0][0] < t - HANDS_WIN) arm.hist.shift();
  if (t - arm.hist[0][0] < 1) return true;
  const m = [1, 2, 3, 4, 5].map((k) => med(arm.hist.map((h) => h[k])));
  const lim = HANDS_K * m[4];
  const on = Math.hypot(sx - m[0], sy - m[1]) <= lim && Math.hypot(wx - m[2], wy - m[3]) <= lim;
  // Phải lệch liên tục ≥ 0,2 giây mới tính là rời tay: một khung lẻ lúc vừa vào ép từng bỏ mất
  // lần ép đầu (clip 10 trên trình duyệt: 29 thay vì 30).
  if (on) arm.offSince = null;
  else arm.offSince ??= t;
  return on || t - arm.offSince < HANDS_HOLD;
}

// Búp bê bị nhấc lên (lỗi chết người, màn 09): cả hai cổ tay lên cao hơn hông, trung bình cao hơn
// hông ≥ 0,1 lần chiều dài thân (hông → vai), giữ liên tục ≥ 0,4 giây. Lúc ép, chỉnh búp bê hay ngồi
// nghỉ tay đặt trên đùi, cổ tay luôn thấp hơn hông. Đo theo hướng "xuống" của cánh tay (arm.axis) để
// vẫn đúng khi ảnh bị xoay. Thử với video Han quay 13/11 (test/lift.json): 20/20 lần nhấc thật, 0 báo
// nhầm trong ~95 giây cử động giả. Ca giả gần ngưỡng nhất là dựng gối đứng trên sàn hai tay ôm hai
// bên (0,09); lần nhấc thấp nhất 0,13. Chỉ một tay lên cao (đưa tay lên mặt) thì không tính.
// Thêm: người phải đang quỳ thẳng hoặc đứng (hông cao hơn gối ≥ 0,4 lần chiều dài thân; lúc nhấc
// 0,52–0,94). Ngồi xuống gót mà giơ hai tay ra nói thì hông sát gối (clip 03 kill test 1: 0,09–0,26),
// trước đó báo nhầm là nhấc. Không thấy gối (quay cận) thì bỏ qua điều kiện này.
// Thêm: trong lúc chờ đủ 0,4 giây, hông phải đứng yên (lệch ≤ 0,2 lần chiều dài thân so với trung vị
// 6 giây; lúc nhấc tối đa 0,14). Đứng dậy đi tới điện thoại, giơ tay chạm máy thì hông dịch 0,2–0,5
// (video khong, giây 100–102; bản trình duyệt chưa có điều kiện quỳ thẳng đã báo nhầm ở đây). Với khớp
// từ Python, điều kiện quỳ thẳng đã chặn được đoạn này, nên đây là lớp chặn thứ hai, chưa có test riêng.
// Đã báo nhấc rồi thì đi đâu cũng giữ (nhấc rồi vác chạy).
// Chưa phân biệt được nhấc búp bê với ôm một vật khác lên ngực: cần vùng búp bê đã khóa ở màn 05.
const LIFT_MEAN = 0.1;
const LIFT_EACH = 0;
const LIFT_KNEE = 0.4;
const LIFT_STILL = 0.2;
const LIFT_WIN = 6;
const LIFT_HOLD = 0.4; // spec ghi 0,5 giây; 0,5 bỏ sót 1 lần nhấc nhanh (giữ 0,47 giây), 0,4 vẫn không báo nhầm
function dollLifted(t, lm, arm, aspect) {
  if (!((lm[L_HIP].visibility ?? 1) >= MIN_VIS || (lm[R_HIP].visibility ?? 1) >= MIN_VIS)) {
    arm.liftSince = null;
    return null; // không thấy hông thì không đo được
  }
  const [ax, ay] = AXES[arm.axis];
  const down = (i) => lm[i].x * aspect * ax + lm[i].y * ay;
  const hip = (down(L_HIP) + down(R_HIP)) / 2;
  const len = hip - (down(L_SHOULDER) + down(R_SHOULDER)) / 2;
  const hl = (hip - down(L_WRIST)) / len;
  const hr = (hip - down(R_WRIST)) / len;
  const knees = [L_KNEE, R_KNEE].filter((i) => (lm[i].visibility ?? 1) >= MIN_VIS);
  const upright = !knees.length || (knees.reduce((a, i) => a + down(i), 0) / knees.length - hip) / len >= LIFT_KNEE;
  const up = len > 0.02 && upright && Math.min(hl, hr) > LIFT_EACH && (hl + hr) / 2 > LIFT_MEAN;
  // vị trí hông (ảnh, đã nhân tỉ lệ khung) so với trung vị 6 giây gần nhất
  const hx = ((lm[L_HIP].x + lm[R_HIP].x) / 2) * aspect;
  const hy = (lm[L_HIP].y + lm[R_HIP].y) / 2;
  arm.hips.push([t, hx, hy]);
  while (arm.hips[0][0] < t - LIFT_WIN) arm.hips.shift();
  const moved = Math.hypot(hx - med(arm.hips.map((h) => h[1])), hy - med(arm.hips.map((h) => h[2]))) / len > LIFT_STILL;
  const latched = arm.liftSince != null && t - arm.liftSince >= LIFT_HOLD;
  if (!up || (moved && !latched)) {
    arm.liftSince = null;
    return false;
  }
  arm.liftSince ??= t;
  return t - arm.liftSince >= LIFT_HOLD;
}

function toMessage(t, lm, meter, arm, aspect) {
  const vis = (i) => lm && (lm[i].visibility ?? 1) >= MIN_VIS;
  // Luôn lấy cả hai cổ tay khi thấy người, như kill_test_1/cpr_rate.py. Không lọc theo độ tin:
  // lúc 1 tay lúc 2 tay làm trung bình nhảy bậc, phá tín hiệu (đã thử trên clip 08).
  const wrists = lm ? [L_WRIST, R_WRIST].map((i) => ({ x: lm[i].x, y: lm[i].y })) : [];
  const person = !!lm;
  const y = person ? armSignal(t, lm, arm, aspect) : null;
  const hands = person ? handsOnChest(t, lm, arm, aspect) : null;
  // Mất người lúc đang chờ thì bỏ; đã báo nhấc rồi thì giữ mốc (vác búp bê ra khỏi khung).
  if (!person && arm.liftSince != null && t - arm.liftSince < LIFT_HOLD) arm.liftSince = null;
  const lifted = person ? dollLifted(t, lm, arm, aspect) : null;
  const c = meter.push(t, y, hands === false);
  return {
    t,
    person_found: person,
    doll_found: null, // chưa làm: cần bộ nhận diện búp bê
    signals: {
      doll_lifted: lifted, // true: hai tay ôm lên cao hơn hông ≥ 0,4 giây; null: không thấy người/hông
      hands_on_chest: hands, // true: còn tư thế ép; false: vai nhô lên / đứng dậy; null: không thấy người
      head_tilted: null,
      mouth_to_mouth: null,
      object_in_mouth: null,
    },
    compression: { active: c.active, rate_bpm: c.rate_bpm, count: c.count, zone: c.zone },
    debug: {
      wrists,
      shoulders_visible: !!lm && vis(L_SHOULDER) && vis(R_SHOULDER),
      raw_bpm: c.raw_bpm,
      shoulders: lm ? [L_SHOULDER, R_SHOULDER].map((i) => ({ x: lm[i].x, y: lm[i].y })) : [],
      signal: y,
    },
  };
}
export { armSignal, handsOnChest, dollLifted }; // để test chạy lại log
