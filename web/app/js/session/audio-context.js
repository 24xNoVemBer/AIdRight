/**
 * Một AudioContext dùng chung cho cả app.
 * iPhone chỉ mở khoá tiếng cho AudioContext được resume() trong lúc người dùng chạm, nên phiên tập
 * phải dùng lại đúng cái đã mở khoá. Clip giọng nhắc tải bằng fetch rồi giải mã, không cần Range/206
 * như thẻ <audio> trên Safari.
 */

let shared = null;
let playbackUsers = 0;
const clipBuffers = new Map();

export function getSharedAudioContext() {
  const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (typeof Ctx !== "function") return null;
  if (!shared || shared.state === "closed" || !(shared instanceof Ctx)) {
    try {
      shared = new Ctx();
    } catch {
      shared = null;
    }
  }
  return shared;
}

/** Mở khoá ở mọi lần chạm: iPhone khoá lại sau cuộc gọi hoặc khi app xuống nền. */
export function installAudioUnlock(doc) {
  const unlock = () => {
    const ctx = getSharedAudioContext();
    if (!ctx || ctx.state === "running") return;
    try {
      Promise.resolve(ctx.resume()).catch(() => {});
    } catch {
      // Lần chạm sau thử lại
    }
  };
  const types = ["touchend", "click", "keydown"];
  const options = { capture: true, passive: true };
  types.forEach((type) => doc.addEventListener(type, unlock, options));
  return () => types.forEach((type) => doc.removeEventListener(type, unlock, options));
}

/** "playback": giọng nhắc vẫn phát khi iPhone gạt im lặng (Safari 16.4+). Trả hàm nhả. */
export function holdPlaybackSession() {
  const setType = (type) => {
    try {
      const session = globalThis.navigator?.audioSession;
      if (session) session.type = type;
    } catch {
      // Trình duyệt không hỗ trợ
    }
  };
  playbackUsers += 1;
  setType("playback");
  let released = false;
  return () => {
    if (released) return;
    released = true;
    playbackUsers -= 1;
    if (playbackUsers === 0) setType("auto");
  };
}

/** Tải và giải mã clip, nhớ lại cho lần sau; lỗi thì lần sau tải lại. */
export function loadClipBuffer(ctx, url) {
  if (!clipBuffers.has(url)) {
    const loading = Promise.resolve()
      .then(() => fetch(url))
      .then((res) => {
        if (!res.ok) throw new Error(`Không tải được ${url}`);
        return res.arrayBuffer();
      })
      .then((data) => ctx.decodeAudioData(data));
    loading.catch(() => clipBuffers.delete(url));
    clipBuffers.set(url, loading);
  }
  return clipBuffers.get(url);
}
