/**
 * Bộ tạo file CSV thật trên trình duyệt từ dữ liệu lớp & nghiên cứu (màn D6 Xuất).
 * - Có BOM UTF-8 (\uFEFF) để Microsoft Excel đọc đúng tiếng Việt có dấu.
 * - Bản ghi luyện tập (Thông tư 19): mỗi dòng một học viên; lớp dưới 18 tuổi chỉ xuất cột "Mã số" (HS-xx), tuyệt đối không xuất tên.
 * - Dữ liệu nghiên cứu: ẩn danh hoàn toàn (không có tên người), chia theo nhóm can thiệp và đối chứng, chỉ gồm người đã có đủ phiếu đồng ý.
 */

export function escapeCsvCell(value) {
  let str = value === null || value === undefined ? "" : String(value);
  // Spreadsheet applications may evaluate text cells as formulas, even after whitespace.
  if (typeof value !== "number" && /^\s*[=+@＝＋＠－-]|^[\t\r\n]/u.test(str)) {
    str = "'" + str;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvDocument(headers, rows) {
  const lines = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((row) => row.map(escapeCsvCell).join(",")),
  ];
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}

export function hasValidResearchConsent(classItem, student) {
  if (!student || !student.consent) {
    return false;
  }
  if (classItem?.under18) {
    return Boolean(
      student.consent.schoolSubmitted && student.consent.parentSubmitted
    );
  }
  return Boolean(student.consent.submitted);
}

/**
 * Bản ghi luyện tập (Excel / CSV) — khớp mô tả Figma 83:936:
 * "Mỗi dòng một học viên: ngày tập, module, cấp đã đạt, các lỗi còn mắc. Dùng cho hồ sơ huấn luyện theo Thông tư 19."
 */
export function generatePracticeRecordCsv(classItem) {
  if (!classItem) {
    throw new Error("Không tìm thấy lớp để xuất bản ghi luyện tập.");
  }

  const isUnder18 = Boolean(classItem.under18);
  const headers = [
    "Lớp",
    isUnder18 ? "Mã số" : "Học viên",
    "Ngày tập",
    "Module",
    "Cấp đã đạt",
    "Các lỗi còn mắc",
  ];

  const rows = (classItem.students || []).map((st) => [
    classItem.name,
    isUnder18 ? st.code : st.displayName,
    st.practiceDate || classItem.date || "–",
    st.moduleName || classItem.assignment?.module || "CPR",
    st.achievedLevel || "–",
    st.remainingErrors || "–",
  ]);

  const slug = String(classItem.id || classItem.name || "lop")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-");

  return {
    filename: `ban-ghi-luyen-tap-${slug}.csv`,
    headers,
    rows,
    content: buildCsvDocument(headers, rows),
  };
}

/**
 * Dữ liệu nghiên cứu (đã ẩn danh) — khớp mô tả Figma 83:942:
 * "Chia theo nhóm can thiệp và đối chứng, gồm kiểm tra trước, sau và sau 2 tuần. Chỉ gồm người đã có phiếu đồng ý."
 */
export function generateResearchCsv(classes = []) {
  const headers = [
    "Mã ẩn danh",
    "Nhóm",
    "Lớp",
    "Kiểm tra trước",
    "Kiểm tra sau",
    "Kiểm tra sau 2 tuần",
  ];

  const rows = [];
  for (const cls of classes) {
    if (
      cls.type !== "Thí điểm – can thiệp" &&
      cls.type !== "Thí điểm – đối chứng" &&
      !cls.under18
    ) {
      continue;
    }
    for (const st of cls.students || []) {
      if (!hasValidResearchConsent(cls, st) || !st.research) {
        continue;
      }
      rows.push([
        st.anonId || st.code || st.id,
        cls.type,
        cls.name,
        st.research.preTest || "–",
        st.research.postTest || "–",
        st.research.delayedTest || "–",
      ]);
    }
  }

  return {
    filename: "du-lieu-nghien-cuu-an-danh.csv",
    headers,
    rows,
    content: buildCsvDocument(headers, rows),
  };
}

export function triggerBrowserDownload({
  filename,
  content,
  mimeType = "text/csv;charset=utf-8;",
  doc = globalThis.document,
}) {
  if (!doc || typeof Blob === "undefined" || typeof URL === "undefined" || typeof URL.createObjectURL !== "function") {
    return { downloaded: false, filename, content };
  }

  const blob = new Blob([content], { type: mimeType });
  const objectUrl = URL.createObjectURL(blob);
  const anchor = doc.createElement("a");
  anchor.setAttribute("href", objectUrl);
  anchor.setAttribute("download", filename);
  anchor.style.display = "none";
  if (doc.body) {
    doc.body.appendChild(anchor);
  }
  anchor.click();
  if (anchor.parentNode && typeof anchor.parentNode.removeChild === "function") {
    anchor.parentNode.removeChild(anchor);
  } else if (destructorSafeRemove(anchor)) {
    // removed
  }
  setTimeout(() => {
    try {
      URL.revokeObjectURL(objectUrl);
    } catch {
      // ignore
    }
  }, 0);

  return { downloaded: true, filename, content };
}

function destructorSafeRemove(node) {
  if (typeof node?.remove === "function") {
    node.remove();
    return true;
  }
  return false;
}
