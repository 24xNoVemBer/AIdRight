import {
  el,
  tnum,
  createLogo,
  createButton,
  createProgressBar,
  createHeroCard,
  createModuleCard,
  createLevelStep,
  createStatusChip,
  createHistoryRow,
  createTabBar,
  createInput,
  createSelect,
  createDialog,
  createEmergency115,
  createEmergency115Dialog,
  createPictogram,
  createQR,
  createSetupCondition,
  createSessionTopBar,
  createSessionRateRing,
  createSessionHoldTimer,
  createSessionStatusIcon,
  createSessionStatusBand,
  createSessionDangerOverlay,
  createSessionProgressSeg,
  createSessionProgress,
  createSessionHud,
  createStationNameTile,
  createWebStationCard,
  createWebStudentCell,
  createIllustration,
} from "./components/index.js";

function appCell(variantLabel, content, stageModifier = "") {
  const stageClass = stageModifier
    ? `gallery-app-stage ${stageModifier}`
    : "gallery-app-stage";
  return el("div", { className: "gallery-app-cell" }, [
    el("div", { className: stageClass }, content),
    el("p", { className: "gallery-caption" }, variantLabel),
  ]);
}

function sessionBackdrop() {
  return el("div", { className: "session-camera", "aria-hidden": "true" }, [
    el("img", {
      className: "session-camera__scene",
      src: "./assets/scene/camera-room-neutral.svg",
      width: "844",
      height: "390",
      alt: "",
    }),
    el("div", { className: "session-camera__scrim" }),
  ]);
}

function sessionCell(variantLabel, frameNode) {
  return el("div", { className: "gallery-session-cell" }, [
    frameNode,
    el("p", { className: "gallery-caption" }, variantLabel),
  ]);
}

function componentGroup(name, nodeId, bodyNode) {
  return el("section", { className: "gallery-group" }, [
    el("h3", { className: "gallery-group__title" }, [
      name,
      el("span", { className: "gallery-node" }, nodeId),
    ]),
    bodyNode,
  ]);
}

function buildAppCoreSection() {
  // 1. Logo (90:238)
  const logoGrid = el("div", { className: "gallery-app-grid" }, [
    appCell("Logo · nền sáng (90:238)", createLogo({ showMark: true })),
    appCell(
      "Logo · nền tối phiên tập (90:238)",
      el(
        "div",
        {
          style: {
            backgroundColor: "var(--color-session-bg)",
            padding: "var(--space-16)",
            borderRadius: "var(--radius-12)",
          },
        },
        createLogo({ inverse: true, showMark: true })
      )
    ),
  ]);

  // 2. Button (74:19)
  const buttonGrid = el("div", { className: "gallery-app-grid" }, [
    appCell(
      "Button · kind=primary, size=md (74:3)",
      createButton({ label: "Tập ngay", kind: "primary", size: "md", icon: "arrow-right" })
    ),
    appCell(
      "Button · kind=primary, size=lg (74:5)",
      createButton({ label: "Tập tiếp cấp 2", kind: "primary", size: "lg", icon: "arrow-right" })
    ),
    appCell(
      "Button · kind=secondary, size=md (74:7)",
      createButton({ label: "Về module", kind: "secondary", size: "md" })
    ),
    appCell(
      "Button · kind=secondary, size=lg (74:9)",
      createButton({ label: "Tập lại kỹ năng này", kind: "secondary", size: "lg" })
    ),
    appCell(
      "Button · kind=text, size=md (74:11)",
      createButton({ label: "Để sau", kind: "text", size: "md" })
    ),
    appCell(
      "Button · kind=text, size=lg (74:13)",
      createButton({ label: "Xem hướng dẫn chi tiết", kind: "text", size: "lg" })
    ),
    appCell(
      "Button · kind=danger, size=md (74:15)",
      createButton({ label: "Gọi 115", kind: "danger", size: "md" })
    ),
    appCell(
      "Button · kind=danger, size=lg (74:17)",
      createButton({ label: "Xoá toàn bộ lịch sử", kind: "danger", size: "lg" })
    ),
    appCell(
      "Button · kind=inverse (hi-fi chốt · trên nền Cobalt)",
      el(
        "div",
        {
          style: {
            backgroundColor: "var(--color-brand-cobalt)",
            padding: "var(--space-16)",
            borderRadius: "var(--radius-12)",
          },
        },
        createButton({ label: "Bắt đầu phiên tập", kind: "inverse", icon: "arrow-right" })
      )
    ),
    appCell(
      "Button · disabled (trạng thái vô hiệu)",
      createButton({ label: "Đang tải dữ liệu", kind: "primary", disabled: true })
    ),
  ]);

  // 3. ProgressBar (74:29)
  const progressVariants = [
    { pct: 0, node: "74:20", label: "Tiến độ 0 phần trăm" },
    { pct: 25, node: "74:21", label: "Tiến độ 25 phần trăm" },
    { pct: 50, node: "74:23", label: "Tiến độ 50 phần trăm" },
    { pct: 75, node: "74:25", label: "Tiến độ 75 phần trăm" },
    { pct: 100, node: "74:27", label: "Tiến độ 100 phần trăm" },
  ];
  const progressGrid = el(
    "div",
    { className: "gallery-app-grid" },
    progressVariants.map((item) =>
      appCell(
        `ProgressBar · pct=${item.pct} (${item.node})`,
        createProgressBar({ value: item.pct, label: item.label, surface: "card" })
      )
    )
  );

  // 4. Card/Hero (74:50)
  const heroGrid = el("div", { className: "gallery-app-grid" }, [
    appCell(
      "Card/Hero · type=new (74:44 · Đ1 người mới)",
      createHeroCard({
        type: "new",
        title: "CPR · Cấp 1",
        meta: "Bắt đầu · Tập từng kỹ năng, khoảng 5 phút",
        ctaLabel: "Tập ngay",
        headingTag: "h4",
      })
    ),
    appCell(
      "Card/Hero · type=continue (74:36 · Đ1 đang học)",
      createHeroCard({
        type: "continue",
        title: "CPR · Cấp 2",
        meta: "Tiếp tục · khoảng 6 phút",
        progressPct: 60,
        progressPrefix: "Đã xong",
        progressSuffix: "cấp này",
        progressAriaLabel: "Tiến độ CPR Cấp 2",
        previousNote: "Lần trước chưa đạt: tay rời ngực 4 lần",
        ctaLabel: "Tập ngay",
        headingTag: "h4",
      })
    ),
    appCell(
      "Card/Hero · type=review (74:30 · biến thể hệ thiết kế)",
      createHeroCard({
        type: "review",
        title: "CPR · Cấp 3",
        meta: "Ôn nhanh · Bài ngắn khoảng 4 phút",
        previousNote: "Lần tập gần nhất cách đây 2 tuần",
        ctaLabel: "Ôn ngay",
        headingTag: "h4",
      })
    ),
  ]);

  // 5. Card/Module (74:65)
  const moduleGrid = el("div", { className: "gallery-app-grid" }, [
    appCell(
      "Card/Module · state=new (74:51)",
      createModuleCard({
        state: "new",
        title: "Cầm máu bằng ép trực tiếp",
        meta: "Chưa bắt đầu",
        pictogramKind: "cầm máu",
        href: "#cam-mau",
      })
    ),
    appCell(
      "Card/Module · state=progress (74:54)",
      createModuleCard({
        state: "progress",
        title: "Hồi sinh tim phổi (CPR)",
        levelProgress: "2/3",
        progressPct: 60,
        pictogramKind: "cpr",
        href: "#cpr",
      })
    ),
    appCell(
      "Card/Module · state=done (74:59)",
      createModuleCard({
        state: "done",
        title: "Hồi sinh tim phổi (CPR)",
        meta: "Đã đạt cả 3 cấp",
        pictogramKind: "cpr",
        href: "#cpr-done",
      })
    ),
    appCell(
      "Card/Module · state=soon (74:62)",
      createModuleCard({
        state: "soon",
        title: "Sắp có",
        meta: "Tư thế nằm nghiêng an toàn, Hóc dị vật",
        headingTag: "h4",
      })
    ),
  ]);

  // 6. LevelPath/Step (74:120)
  const levelSpecs = [
    { level: 1, state: "done", node: "74:66", title: "Cấp 1 · Từng kỹ năng", statusText: "Đã xong" },
    { level: 1, state: "current", node: "74:72", title: "Cấp 1 · Từng kỹ năng", statusText: "Đang tập" },
    { level: 1, state: "locked", node: "74:78", title: "Cấp 1 · Từng kỹ năng", statusText: "Khoá" },
    { level: 2, state: "done", node: "74:84", title: "Cấp 2 · Quy trình có nhắc", statusText: "Đã xong" },
    { level: 2, state: "current", node: "74:90", title: "Cấp 2 · Quy trình có nhắc", statusText: "Đang tập" },
    { level: 2, state: "locked", node: "74:96", title: "Cấp 2 · Quy trình có nhắc", statusText: "Khoá · Mở khi đạt hết kỹ năng cấp 1" },
    { level: 3, state: "done", node: "74:102", title: "Cấp 3 · Tình huống, có chấm điểm", statusText: "Đã xong" },
    { level: 3, state: "current", node: "74:108", title: "Cấp 3 · Tình huống, có chấm điểm", statusText: "Đang tập" },
    { level: 3, state: "locked", node: "74:114", title: "Cấp 3 · Tình huống, có chấm điểm", statusText: "Khoá · Mở khi đạt cấp 2 một lần" },
  ];
  const levelGrid = el(
    "div",
    { className: "gallery-app-grid" },
    levelSpecs.map((sp) =>
      appCell(
        `LevelPath/Step · level=${sp.level}, state=${sp.state} (${sp.node})`,
        createLevelStep(sp)
      )
    )
  );

  // 7. StatusChip (74:133)
  const chipSpecs = [
    { status: "ok", label: "Đúng", node: "74:121" },
    { status: "warn", label: "Cảnh báo", node: "74:123" },
    { status: "danger", label: "Lỗi nguy hiểm", node: "74:125" },
    { status: "unscored", label: "Chưa chấm", node: "74:127" },
    { status: "unseen", label: "Không thấy", node: "74:129" },
    { status: "interrupted", label: "Gián đoạn", node: "74:131" },
  ];
  const chipGrid = el(
    "div",
    { className: "gallery-app-grid" },
    chipSpecs.map((ch) =>
      appCell(
        `StatusChip · status=${ch.status} (${ch.node})`,
        createStatusChip({ status: ch.status, label: ch.label })
      )
    )
  );

  // 8. ListRow/History (74:134)
  const historyGrid = el("div", { className: "gallery-app-grid" }, [
    appCell(
      "ListRow/History · phiên đạt chuẩn (74:134)",
      createHistoryRow({
        title: "CPR · Cấp 2",
        meta: "Hôm nay · 6 phút · không có lỗi nguy hiểm",
        chipStatus: "ok",
        chipLabel: "Đạt",
        href: "#lich-su-1",
      })
    ),
    appCell(
      "ListRow/History · phiên có cảnh báo (74:134)",
      createHistoryRow({
        title: "Cầm máu · Cấp 1",
        meta: "Hôm qua · 4 phút · nhấc tay sớm 1 lần",
        chipStatus: "warn",
        chipLabel: "Chưa đạt",
        href: "#lich-su-2",
      })
    ),
    appCell(
      "ListRow/History · phiên bị gián đoạn (74:134)",
      createHistoryRow({
        title: "CPR · Cấp 1 · Ép đúng nhịp",
        meta: "2 ngày trước · 2 phút · có cuộc gọi đến",
        chipStatus: "interrupted",
        chipLabel: "Gián đoạn",
        href: "#lich-su-3",
      })
    ),
  ]);

  // 9. TabBar (74:171)
  const tabGrid = el("div", { className: "gallery-app-grid" }, [
    appCell(
      "TabBar · active=tap (74:141)",
      createTabBar({ active: "tap", navLabel: "Điều hướng mẫu tab Tập" }),
      "gallery-app-stage--flush"
    ),
    appCell(
      "TabBar · active=tiendo (74:151)",
      createTabBar({ active: "tiendo", navLabel: "Điều hướng mẫu tab Tiến độ" }),
      "gallery-app-stage--flush"
    ),
    appCell(
      "TabBar · active=canhan (74:161)",
      createTabBar({ active: "canhan", navLabel: "Điều hướng mẫu tab Cá nhân" }),
      "gallery-app-stage--flush"
    ),
  ]);

  // 10. FAB/Gọi 115 (177:774) & Dialog (74:186)
  const emergencyPair = createEmergency115({
    dialogProps: { headingTag: "h4" },
  });
  const fabStage = el(
    "div",
    {
      style: {
        position: "relative",
        minHeight: "196px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      },
    },
    [
      el(
        "p",
        {
          style: {
            padding: "var(--space-20) var(--space-20) var(--space-88)",
            fontSize: "var(--font-size-app-body)",
            color: "var(--color-text-secondary)",
          },
        },
        [
          "Vùng cuộn Trang chủ chừa đáy ",
          tnum("88px"),
          " để nút nổi không che nội dung. Bấm nút để mở hộp xác nhận.",
        ]
      ),
      emergencyPair.fab,
      emergencyPair.dialog,
      createTabBar({ active: "tap", navLabel: "Điều hướng đi kèm FAB 115" }),
    ]
  );

  const previewDialog115 = createEmergency115Dialog({ headingTag: "h4" });
  const previewDialogDelete = createDialog({
    title: "Xoá toàn bộ lịch sử tập?",
    description: "Các bản ghi luyện tập lưu trên máy này sẽ bị xoá vĩnh viễn.",
    cancelLabel: "Huỷ",
    confirmLabel: "Xoá dữ liệu",
    confirmKind: "danger",
    headingTag: "h4",
  });

  const dialogGrid = el("div", { className: "gallery-app-grid" }, [
    appCell(
      "FAB/Gọi 115 · chỉ có ở Trang chủ, bấm mở Dialog (177:774)",
      fabStage,
      "gallery-app-stage--flush"
    ),
    appCell(
      "Dialog · xác nhận Gọi 115, nút đỏ tel:115 (74:186 / 177:778)",
      el("div", { className: "dialog-backdrop-layer" }, previewDialog115),
      "gallery-app-stage--dialog"
    ),
    appCell(
      "Dialog · xác nhận xoá dữ liệu (74:186 / 91:707)",
      el("div", { className: "dialog-backdrop-layer" }, previewDialogDelete),
      "gallery-app-stage--dialog"
    ),
  ]);

  return el("section", { className: "gallery-section", id: "sec-app-core" }, [
    el("h2", { className: "gallery-section__title" }, "Thành phần ứng dụng cầm tay (khung 390px)"),
    el(
      "p",
      { className: "gallery-section__desc" },
      "Nhóm thành phần cốt lõi cho Trang chủ, chi tiết module, lịch sử tiến độ và luồng xác nhận khẩn cấp 115 trên nền giấy ấm (--color-bg-app)."
    ),
    componentGroup("Logo", "90:238", logoGrid),
    componentGroup("Button", "74:19", buttonGrid),
    componentGroup("ProgressBar", "74:29", progressGrid),
    componentGroup("Card/Hero", "74:50", heroGrid),
    componentGroup("Card/Module", "74:65", moduleGrid),
    componentGroup("LevelPath/Step", "74:120", levelGrid),
    componentGroup("StatusChip", "74:133", chipGrid),
    componentGroup("ListRow/History", "74:134", historyGrid),
    componentGroup("TabBar", "74:171", tabGrid),
    componentGroup("FAB/Gọi 115 & Dialog", "177:774 · 74:186", dialogGrid),
  ]);
}

function buildPictogramAndIllustrationSection() {
  const pictoSpecs = [
    { kind: "đặt máy", node: "90:6", title: "Đặt máy trên chân máy" },
    { kind: "giọng nói", node: "90:8", title: "Hướng dẫn giọng nói" },
    { kind: "riêng tư", node: "90:10", title: "Video không rời máy" },
    { kind: "tay", node: "90:12", title: "Đặt hai tay giữa ngực" },
    { kind: "camera", node: "90:14", title: "Quyền truy cập camera" },
    { kind: "trống", node: "90:16", title: "Chưa có buổi tập" },
    { kind: "xoay", node: "90:18", title: "Xoay ngang điện thoại" },
    { kind: "cpr", node: "hi-fi chốt", title: "Module Hồi sinh tim phổi" },
    { kind: "cầm máu", node: "hi-fi chốt", title: "Module Cầm máu trực tiếp" },
    { kind: "mở cấp 3", node: "hi-fi chốt", title: "Đã mở khoá cấp 3" },
  ];

  const pictoGrid = el(
    "div",
    { className: "gallery-app-grid" },
    pictoSpecs.map((p) =>
      appCell(
        `Pictogram · kind=${p.kind} (${p.node})`,
        el(
          "div",
          {
            style: {
              display: "flex",
              alignItems: "center",
              gap: "var(--space-12)",
            },
          },
          [
            createPictogram({ kind: p.kind, size: "lg", label: p.title }),
            el(
              "span",
              {
                style: {
                  fontSize: "var(--font-size-app-body)",
                  fontWeight: "600",
                },
              },
              p.title
            ),
          ]
        )
      )
    )
  );

  const illuSpecs = [
    {
      caption: "Illustration/Ép tim · pha=lên (110:8)",
      props: { type: "ép tim", phase: "lên", label: "Tư thế ép tim pha ngực nở hết" },
    },
    {
      caption: "Illustration/Ép tim · pha=xuống (110:9)",
      props: { type: "ép tim", phase: "xuống", label: "Tư thế ép tim pha ấn thẳng xuống" },
    },
    {
      caption: "Illustration/Đặt tay (110:921)",
      props: { type: "đặt tay", label: "Đặt gót bàn tay chính giữa xương ức" },
    },
    {
      caption: "Illustration/Cầm máu (110:922)",
      props: { type: "cầm máu", label: "Một lòng bàn tay ép thẳng lên khăn sạch" },
    },
    {
      caption: "Illustration/Đặt máy CPR (110:923)",
      props: { type: "đặt máy CPR", label: "Đặt điện thoại chéo 45 độ cách khoảng 2 mét" },
    },
  ];

  const propSpecs = [
    { propKind: "búp bê tập CPR", node: "111:1049", title: "Búp bê tập CPR" },
    { propKind: "gối", node: "111:1050", title: "Gối" },
    { propKind: "thú bông", node: "111:1051", title: "Thú bông" },
    { propKind: "khăn", node: "111:1052", title: "Khăn sạch" },
    { propKind: "áo", node: "111:1053", title: "Áo gấp gọn" },
  ];

  const illuGrid = el("div", { className: "gallery-app-grid" }, [
    ...illuSpecs.map((item) =>
      appCell(item.caption, createIllustration(item.props))
    ),
    ...propSpecs.map((pr) =>
      appCell(
        `Illustration/Đạo cụ · ${pr.title} (${pr.node})`,
        el(
          "div",
          {
            style: {
              display: "flex",
              alignItems: "center",
              gap: "var(--space-12)",
            },
          },
          [
            createIllustration({ type: "đạo cụ", propKind: pr.propKind, label: pr.title }),
            el(
              "span",
              {
                style: {
                  fontSize: "var(--font-size-app-body)",
                  fontWeight: "600",
                },
              },
              pr.title
            ),
          ]
        )
      )
    ),
  ]);

  return el("section", { className: "gallery-section", id: "sec-app-media" }, [
    el("h2", { className: "gallery-section__title" }, "Biểu tượng kỹ thuật & Hình hướng dẫn (khung 390px)"),
    el(
      "p",
      { className: "gallery-section__desc" },
      "Toàn bộ Pictogram nét đơn 2px và hình minh hoạ tư thế H1–H5 dùng biến màu trong tokens.css, không chứa ảnh người thật."
    ),
    componentGroup("Pictogram", "90:20", pictoGrid),
    componentGroup("Illustration/*", "110:53 · 110:921–923 · 111:1054", illuGrid),
  ]);
}

function buildFormsStationWebSection() {
  // Input (74:177) & Select (74:181)
  const formGrid = el("div", { className: "gallery-app-grid" }, [
    appCell(
      "Input · mặc định (74:177)",
      createInput({
        label: "Tên lớp học",
        placeholder: "Nhập tên lớp tập huấn",
      })
    ),
    appCell(
      "Input · trạng thái báo lỗi (74:177)",
      createInput({
        label: "Mã PIN thoát trạm",
        value: "12",
        inputMode: "numeric",
        error: "Mã PIN cần đủ 4 chữ số.",
      })
    ),
    appCell(
      "Select · mặc định (74:181)",
      createSelect({
        label: "Loại lớp học",
        placeholder: "Chọn loại lớp",
        options: [
          { value: "thuong", label: "Lớp thường" },
          { value: "can-thiep", label: "Thí điểm · can thiệp" },
          { value: "doi-chung", label: "Thí điểm · đối chứng" },
        ],
      })
    ),
  ]);

  // QR (90:21)
  const qrGrid = el("div", { className: "gallery-app-grid" }, [
    appCell(
      "QR · đang hiệu lực (90:21)",
      createQR({
        code: "FIRSTAIDE-LOP-10A1-TRAM-02",
        caption: "Hết hạn sau 04:30",
      })
    ),
    appCell(
      "QR · đã hết hạn (90:21 / 82:47)",
      createQR({
        code: "FIRSTAIDE-EXPIRED-00",
        expired: true,
        caption: "Xin mã mới từ giảng viên",
      })
    ),
  ]);

  // Station/NameTile (75:78)
  const tileGrid = el("div", { className: "gallery-app-grid" }, [
    appCell(
      "Station/NameTile · state=default (75:66)",
      createStationNameTile({
        name: "Nguyễn An",
        statusText: "Chưa tập",
        state: "default",
      })
    ),
    appCell(
      "Station/NameTile · state=done (75:69)",
      createStationNameTile({
        name: "Trần Minh",
        statusText: "Đã xong",
        state: "done",
      })
    ),
    appCell(
      "Station/NameTile · state=busy (75:72)",
      createStationNameTile({
        name: "Lê Thuỳ",
        statusText: "Đang tập ở trạm 3",
        state: "busy",
      })
    ),
    appCell(
      "Station/NameTile · state=consent-missing (75:75)",
      createStationNameTile({
        name: "HS-07",
        statusText: "Chưa có phiếu đồng ý",
        state: "consent-missing",
      })
    ),
  ]);

  // Web/StationCard (75:97)
  const stationCardGrid = el("div", { className: "gallery-app-grid" }, [
    appCell(
      "Web/StationCard · state=online (75:79)",
      createWebStationCard({
        title: "Trạm 1",
        statusText: "Trực tuyến · Lan đang tập",
        state: "online",
      })
    ),
    appCell(
      "Web/StationCard · state=offline (75:85)",
      createWebStationCard({
        title: "Trạm 2",
        statusText: "Mất kết nối 2 phút",
        state: "offline",
      })
    ),
    appCell(
      "Web/StationCard · state=pending (75:91)",
      createWebStationCard({
        title: "Trạm 3",
        statusText: "3 kết quả chờ gửi",
        state: "pending",
      })
    ),
  ]);

  // Web/StudentCell (75:106)
  const studentCellGrid = el("div", { className: "gallery-app-grid" }, [
    appCell(
      "Web/StudentCell · state=notyet (75:98)",
      createWebStudentCell({
        name: "HS-01",
        statusText: "Chưa tập",
        state: "notyet",
      })
    ),
    appCell(
      "Web/StudentCell · state=active (75:100)",
      createWebStudentCell({
        name: "HS-02",
        statusText: "Đang tập",
        state: "active",
      })
    ),
    appCell(
      "Web/StudentCell · state=pass (75:102)",
      createWebStudentCell({
        name: "HS-03",
        statusText: "Đạt",
        state: "pass",
      })
    ),
    appCell(
      "Web/StudentCell · state=fail (75:104)",
      createWebStudentCell({
        name: "HS-04",
        statusText: "Chưa đạt",
        state: "fail",
      })
    ),
  ]);

  return el("section", { className: "gallery-section", id: "sec-station-web" }, [
    el("h2", { className: "gallery-section__title" }, "Biểu mẫu, Chế độ trạm & Web giảng viên (khung 390px)"),
    el(
      "p",
      { className: "gallery-section__desc" },
      "Bản cơ bản đúng chuẩn biến màu cho các trường nhập liệu, mã QR vào trạm, lưới chọn học viên C3 và bảng giám sát lớp học D4."
    ),
    componentGroup("Input & Select", "74:177 · 74:181", formGrid),
    componentGroup("QR", "90:21", qrGrid),
    componentGroup("Station/NameTile", "75:78", tileGrid),
    componentGroup("Web/StationCard", "75:97", stationCardGrid),
    componentGroup("Web/StudentCell", "75:106", studentCellGrid),
  ]);
}

function buildSessionSection() {
  // 1. Setup/Condition (75:65) trong khung 844×390 B4
  const setupMetFrame = el("div", { className: "session-frame" }, [
    sessionBackdrop(),
    createSessionTopBar({
      contextText: "CPR · Chuẩn bị",
      timerText: "Căn chỉnh",
      headingTag: "h4",
    }),
    el("div", { className: "gallery-session-stage-center" }, [
      createSetupCondition({ met: true, label: "Thấy hai vai" }),
      createSetupCondition({ met: true, label: "Gối nằm trong khung" }),
      createSetupCondition({ met: true, label: "Đủ sáng" }),
    ]),
  ]);

  const setupUnmetFrame = el("div", { className: "session-frame" }, [
    sessionBackdrop(),
    createSessionTopBar({
      contextText: "CPR · Chuẩn bị",
      timerText: "Căn chỉnh",
      headingTag: "h4",
    }),
    el("div", { className: "gallery-session-stage-center" }, [
      createSetupCondition({ met: false, label: "Chưa thấy hai vai" }),
      createSetupCondition({ met: true, label: "Gối nằm trong khung" }),
    ]),
  ]);

  const setupStack = el("div", { className: "gallery-session-stack" }, [
    sessionCell("Setup/Condition · met=true (75:59)", setupMetFrame),
    sessionCell("Setup/Condition · met=false (75:62)", setupUnmetFrame),
  ]);

  // 2. Session/TopBar (75:6) + Session/RateRing (75:32) + Session/Progress (189:23)
  const rateMeasuringHud = createSessionHud({
    mode: "cpr",
    status: "measuring",
    contextText: "CPR · Cấp 2 · Ép tim",
    timerPrefix: "Đã tập",
    timerValue: "0:03",
    timerAriaLabel: "Thời gian đã tập 3 giây",
    bpm: null,
    promptText: "Bắt đầu ép",
    progressCurrent: 1,
    progressValueText: "Chu kỳ 1 trên 5",
    headingTag: "h4",
  });

  const rateOkHud = createSessionHud({
    mode: "cpr",
    status: "ok",
    contextText: "CPR · Cấp 2 · Ép tim",
    timerPrefix: "Đã tập",
    timerValue: "1:24",
    timerAriaLabel: "Thời gian đã tập 1 phút 24 giây",
    bpm: 112,
    rateZone: "ok",
    promptText: "Tốt, giữ nhịp",
    progressCurrent: 2,
    progressValueText: "Chu kỳ 2 trên 5",
    headingTag: "h4",
  });

  const rateSlowHud = createSessionHud({
    mode: "cpr",
    status: "warn",
    contextText: "CPR · Cấp 2 · Ép tim",
    timerPrefix: "Đã tập",
    timerValue: "1:38",
    timerAriaLabel: "Thời gian đã tập 1 phút 38 giây",
    bpm: 92,
    rateZone: "slow",
    promptText: "Ép nhanh hơn",
    warningLabel: "CHẬM",
    progressCurrent: 2,
    progressValueText: "Chu kỳ 2 trên 5",
    headingTag: "h4",
  });

  const rateFastHud = createSessionHud({
    mode: "cpr",
    status: "warn",
    contextText: "CPR · Cấp 2 · Ép tim",
    timerPrefix: "Đã tập",
    timerValue: "1:52",
    timerAriaLabel: "Thời gian đã tập 1 phút 52 giây",
    bpm: 131,
    rateZone: "fast",
    promptText: "Ép chậm lại một chút",
    warningLabel: "NHANH",
    progressCurrent: 3,
    progressValueText: "Chu kỳ 3 trên 5",
    headingTag: "h4",
  });

  const handsOffHud = createSessionHud({
    mode: "cpr",
    status: "warn",
    contextText: "CPR · Cấp 2 · Ép tim",
    timerPrefix: "Đã tập",
    timerValue: "1:24",
    timerAriaLabel: "Thời gian đã tập 1 phút 24 giây",
    bpm: 112,
    rateZone: "ok",
    promptText: "Giữ tay trên ngực",
    warningLabel: "TAY RỜI NGỰC",
    progressCurrent: 2,
    progressValueText: "Chu kỳ 2 trên 5",
    headingTag: "h4",
  });

  const rateRingStack = el("div", { className: "gallery-session-stack" }, [
    sessionCell(
      "Session/RateRing · state=measuring (75:12) + Session/TopBar (75:6) + Session/Progress (189:23)",
      rateMeasuringHud
    ),
    sessionCell(
      "Session/RateRing · state=ok (75:17) + Session/StatusIcon ok (189:6)",
      rateOkHud
    ),
    sessionCell(
      "Session/RateRing · state=slow (75:22) + Session/StatusBand warn (90:225)",
      rateSlowHud
    ),
    sessionCell(
      "Session/RateRing · state=fast (75:27) + Session/StatusBand warn (90:225)",
      rateFastHud
    ),
    sessionCell(
      "Session/StatusBand · cảnh báo TAY RỜI NGỰC trên B6 (90:237 / 80:262)",
      handsOffHud
    ),
  ]);

  // 3. Session/HoldTimer (75:43)
  const holdOkHud = createSessionHud({
    mode: "bleed",
    status: "ok",
    contextText: "Cầm máu · Cấp 1 · Giữ ép",
    timerPrefix: "Đã tập",
    timerValue: "0:42",
    holdElapsedText: "0:42",
    holdTargetText: "1:00",
    promptText: "Giữ chặt, đừng mở khăn",
    progressCurrent: 3,
    progressValueText: "Bước 3 trên 5",
    headingTag: "h4",
  });

  const holdLiftedFrame = el("div", { className: "session-frame" }, [
    sessionBackdrop(),
    createSessionTopBar({
      contextText: "Cầm máu · Cấp 1 · Giữ ép",
      timerPrefix: "Đã tập",
      timerValue: "0:17",
      headingTag: "h4",
    }),
    el("div", { className: "session-stage" }, [
      createSessionHoldTimer({
        state: "lifted",
        elapsedText: "0:17",
        targetText: "1:00",
      }),
      el("div", { className: "session-prompt" }, [
        el("p", { className: "session-prompt__text" }, "Đặt tay ép lại lên khăn"),
      ]),
    ]),
    createSessionStatusBand({
      state: "warn",
      label: "ĐÃ NHẤC TAY",
    }),
    createSessionProgress({ current: 3, valueText: "Bước 3 trên 5" }),
  ]);

  const holdStack = el("div", { className: "gallery-session-stack" }, [
    sessionCell("Session/HoldTimer · state=ok (75:33)", holdOkHud),
    sessionCell("Session/HoldTimer · state=lifted (75:38)", holdLiftedFrame),
  ]);

  // 4. Session/StatusIcon (189:18) & Tạm dừng B6
  const pausedHud = createSessionHud({
    mode: "step",
    status: "paused",
    contextText: "CPR · Cấp 2 · Ép tim",
    timerPrefix: "Tạm dừng",
    timerValue: "0:04",
    promptText: "Tôi không thấy bạn",
    progressCurrent: 2,
    progressValueText: "Chu kỳ 2 trên 5",
    headingTag: "h4",
  });

  const iconSpecimenFrame = el("div", { className: "session-frame" }, [
    sessionBackdrop(),
    createSessionTopBar({
      contextText: "Session/StatusIcon · 3 biến thể (189:18)",
      timerText: "Đối chiếu Figma",
      headingTag: "h4",
    }),
    el("div", { className: "gallery-session-stage-center" }, [
      el(
        "div",
        { style: { display: "flex", alignItems: "center", gap: "var(--space-12)" } },
        [
          createSessionStatusIcon({ state: "ok", ariaLabel: "Trạng thái đúng" }),
          el("span", { style: { fontSize: "var(--font-size-session-bar)", fontWeight: "600" } }, "state=ok (189:6)"),
        ]
      ),
      el(
        "div",
        { style: { display: "flex", alignItems: "center", gap: "var(--space-12)" } },
        [
          createSessionStatusIcon({ state: "warn", ariaLabel: "Trạng thái cảnh báo" }),
          el("span", { style: { fontSize: "var(--font-size-session-bar)", fontWeight: "600" } }, "state=warn (189:9)"),
        ]
      ),
      el(
        "div",
        { style: { display: "flex", alignItems: "center", gap: "var(--space-12)" } },
        [
          createSessionStatusIcon({ state: "paused", ariaLabel: "Trạng thái tạm dừng" }),
          el("span", { style: { fontSize: "var(--font-size-session-bar)", fontWeight: "600" } }, "state=paused (189:14)"),
        ]
      ),
    ]),
    createSessionProgress({
      segments: ["done", "done", "current", "todo", "todo"],
      current: 3,
      valueText: "Chu kỳ 3 trên 5",
    }),
  ]);

  const iconStack = el("div", { className: "gallery-session-stack" }, [
    sessionCell("Session/StatusIcon · state=paused trên B6 mất khung (189:14 / 80:333)", pausedHud),
    sessionCell("Session/StatusIcon · đủ 3 biến thể ok, warn, paused (189:18) & Session/ProgressSeg done, current, todo (189:22)", iconSpecimenFrame),
  ]);

  // 5. Session/DangerOverlay (75:54)
  const dangerHud = createSessionHud({
    mode: "cpr",
    status: "danger",
    contextText: "CPR · Cấp 2 · Ép tim",
    timerPrefix: "Đã tập",
    timerValue: "1:24",
    dangerCommand: "Đặt nạn nhân nằm xuống!",
    dangerReason: "Bé cần được ép tim ngay",
    dangerNote: "Phiên tạm dừng cho đến khi sửa xong",
    progressCurrent: 2,
    progressValueText: "Chu kỳ 2 trên 5",
    headingTag: "h4",
  });

  // 6. Session/ProgressSeg (189:22) đối chiếu độc lập
  const segFrame = el("div", { className: "session-frame" }, [
    sessionBackdrop(),
    createSessionTopBar({
      contextText: "Đối chiếu đoạn tiến độ",
      timerText: "Không có chữ trên viền",
      headingTag: "h4",
    }),
    el("div", { className: "gallery-session-stage-center" }, [
      el(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "var(--space-8)" } },
        [
          createSessionProgressSeg({ state: "done", standalone: true }),
          el("span", { style: { fontSize: "var(--font-size-session-bar)" } }, "state=done (189:19)"),
        ]
      ),
      el(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "var(--space-8)" } },
        [
          createSessionProgressSeg({ state: "current", standalone: true }),
          el("span", { style: { fontSize: "var(--font-size-session-bar)" } }, "state=current (189:20)"),
        ]
      ),
      el(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: "var(--space-8)" } },
        [
          createSessionProgressSeg({ state: "todo", standalone: true }),
          el("span", { style: { fontSize: "var(--font-size-session-bar)" } }, "state=todo (189:21)"),
        ]
      ),
    ]),
    createSessionProgress({
      segments: ["done", "current", "todo", "todo", "todo"],
      current: 2,
      valueText: "Chu kỳ 2 trên 5",
    }),
  ]);

  const dangerAndProgressStack = el("div", { className: "gallery-session-stack" }, [
    sessionCell("Session/DangerOverlay · phủ đỏ toàn màn dừng phiên (75:54 / 80:311)", dangerHud),
    sessionCell("Session/ProgressSeg (189:22) & Session/Progress 5 đoạn 6px (189:23)", segFrame),
  ]);

  return el("section", { className: "gallery-section", id: "sec-session" }, [
    el("h2", { className: "gallery-section__title" }, "Thành phần phiên tập & căn chỉnh (khung 844×390 nền tối)"),
    el(
      "p",
      { className: "gallery-section__desc" },
      "Đặt trên nền cảnh phòng sáng trung tính phủ tối 74% theo đúng AGENTS.md: không hiện số lần ép hay hơi thổi, cảnh báo đáy ẩn ngay khi sửa xong, chữ và ký hiệu đọc rõ từ khoảng cách 2 mét."
    ),
    componentGroup("Setup/Condition", "75:65", setupStack),
    componentGroup("Session/TopBar · Session/RateRing · Session/StatusBand", "75:6 · 75:32 · 90:237", rateRingStack),
    componentGroup("Session/HoldTimer", "75:43", holdStack),
    componentGroup("Session/StatusIcon", "189:18", iconStack),
    componentGroup("Session/DangerOverlay & Session/Progress", "75:54 · 189:22 · 189:23", dangerAndProgressStack),
  ]);
}

export function mountGallery(root) {
  if (!root) {
    return;
  }

  const header = el("header", { className: "gallery-header" }, [
    createLogo({ showMark: true }),
    el("h1", { className: "gallery-header__title" }, "Thư viện thành phần giao diện Đợt 1"),
    el(
      "p",
      { className: "gallery-header__desc" },
      "Trưng bày toàn bộ 28 nhóm thành phần dùng chung của First AIde (đã loại bỏ Session/Counter 75:53 và BadgeĐợt 74:176 theo quyết định chốt Gói 0). Mọi thành phần dựng bằng hàm ES module nhận dữ liệu qua tham số, dùng 100% biến từ tokens.css."
    ),
  ]);

  root.replaceChildren(
    header,
    buildAppCoreSection(),
    buildPictogramAndIllustrationSection(),
    buildFormsStationWebSection(),
    buildSessionSection()
  );
}

if (typeof document !== "undefined") {
  mountGallery(document.getElementById("gallery-root"));
}
