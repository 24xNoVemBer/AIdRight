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
  const arm = { axis: 0, dirs: [], hist: [], offSince: null };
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
  if (n > 0.02) arm.dirs.push([t, dx / n, dy / n]);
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

function toMessage(t, lm, meter, arm, aspect) {
  const vis = (i) => lm && (lm[i].visibility ?? 1) >= MIN_VIS;
  // Luôn lấy cả hai cổ tay khi thấy người, như kill_test_1/cpr_rate.py. Không lọc theo độ tin:
  // lúc 1 tay lúc 2 tay làm trung bình nhảy bậc, phá tín hiệu (đã thử trên clip 08).
  const wrists = lm ? [L_WRIST, R_WRIST].map((i) => ({ x: lm[i].x, y: lm[i].y })) : [];
  const person = !!lm;
  const y = person ? armSignal(t, lm, arm, aspect) : null;
  const hands = person ? handsOnChest(t, lm, arm, aspect) : null;
  const c = meter.push(t, y, hands === false);
  return {
    t,
    person_found: person,
    doll_found: null, // chưa làm: cần bộ nhận diện búp bê
    signals: {
      doll_lifted: null,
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
export { armSignal, handsOnChest }; // để test chạy lại log
