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
    const msg = toMessage(t, landmarker.detectForVideo(el, ts).landmarks?.[0], meter);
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

function toMessage(t, lm, meter) {
  const vis = (i) => lm && (lm[i].visibility ?? 1) >= MIN_VIS;
  // Luôn lấy cả hai cổ tay khi thấy người, như kill_test_1/cpr_rate.py. Không lọc theo độ tin:
  // lúc 1 tay lúc 2 tay làm trung bình nhảy bậc, phá tín hiệu (đã thử trên clip 08).
  const wrists = lm ? [L_WRIST, R_WRIST].map((i) => ({ x: lm[i].x, y: lm[i].y })) : [];
  const person = !!lm;
  const y = person ? (wrists[0].y + wrists[1].y) / 2 : null;
  const c = meter.push(t, y);
  return {
    t,
    person_found: person,
    doll_found: null, // chưa làm: cần bộ nhận diện búp bê
    signals: {
      doll_lifted: null,
      hands_on_chest: null,
      head_tilted: null,
      mouth_to_mouth: null,
      object_in_mouth: null,
    },
    compression: { active: c.active, rate_bpm: c.rate_bpm, count: c.count, zone: c.zone },
    debug: {
      wrists,
      shoulders_visible: !!lm && vis(L_SHOULDER) && vis(R_SHOULDER),
      raw_bpm: c.raw_bpm,
    },
  };
}
