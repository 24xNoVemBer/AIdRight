/**
 * Giọng thu sẵn cho lời nhắc phiên tập (ElevenLabs, giọng "Mai Anh", model eleven_v3).
 * Khoá là NGUYÊN VĂN câu app đọc (SESSION_COPY, lời nhắc bước trong steps.js, "Tốt. Tiếp tục …" trong engine.js).
 * Câu không có trong bảng sẽ đọc bằng speechSynthesis như cũ.
 */

const CLIP_SLUGS = Object.freeze({
  "Bắt đầu ép": "cpr-bat-dau-ep",
  "Tốt, giữ nhịp": "cpr-tot-giu-nhip",
  "Ép nhanh hơn": "cpr-ep-nhanh-hon",
  "Ép chậm hơn": "cpr-ep-cham-hon",
  "Giữ tay trên ngực": "cpr-giu-tay-tren-nguc",
  "Đặt tay đúng chỗ": "cpr-dat-tay-dung-cho",
  "Thổi 2 hơi": "cpr-thoi-2-hoi",
  "Thổi 5 hơi": "cpr-thoi-5-hoi",
  "Kiểm tra phản ứng và nhịp thở": "buoc-kiem-tra-phan-ung",
  "Gọi 115": "buoc-goi-115",
  "Ngửa đầu, nâng cằm": "buoc-ngua-dau-nang-cam",
  "Tốt. Tiếp tục ép tim": "tiep-tuc-ep-tim",
  "Tốt. Tiếp tục giữ ép": "tiep-tuc-giu-ep",
  "Đặt khăn đúng lên vết thương": "cm-dat-khan",
  "Ép bằng cả lòng bàn tay": "cm-ep-long-ban-tay",
  "Giữ chặt, đừng mở khăn": "cm-giu-chat",
  "Khăn thấm thì đặt thêm khăn": "cm-dat-them-khan",
  "Đặt nạn nhân nằm xuống!": "nguy-hiem-dat-nan-nhan-nam",
  "Ép lại ngay, đừng mở khăn!": "nguy-hiem-ep-lai-ngay",
  "Tôi không thấy bạn": "mat-khung",
  "Phiên đã dừng": "phien-da-dung",
  "Phiên bị gián đoạn": "phien-gian-doan",
  "Tạm dừng một chút": "may-nong",
});

const BY_TEXT = new Map(
  Object.entries(CLIP_SLUGS).map(([text, slug]) => [text.normalize("NFC"), slug])
);

/** Danh sách slug (dùng cho test kiểm tra file tồn tại). */
export const VOICE_CLIP_SLUGS = Object.freeze([...new Set(Object.values(CLIP_SLUGS))]);

const clipUrl = (slug) => new URL(`../../audio/vi/${slug}.mp3`, import.meta.url).href;

/** Mọi URL clip, để phiên tập giải mã sẵn. */
export const VOICE_CLIP_URLS = Object.freeze(VOICE_CLIP_SLUGS.map(clipUrl));

/**
 * Trả URL file mp3 cho câu nhắc, hoặc null nếu câu chưa được thu.
 * @param {string} text
 * @returns {string | null}
 */
export function voiceClipUrl(text) {
  const slug = BY_TEXT.get(String(text || "").trim().normalize("NFC"));
  return slug ? clipUrl(slug) : null;
}
