import {
  el,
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
  createSessionHoldTimer,
  createSessionStatusIcon,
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
    appCell("Logo (90:238)", createLogo({ showMark: true })),
    appCell(
      "Logo · Phiên tập (nền tối) (90:238)",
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

  // 2. Button (74:19) — chữ nguyên văn Figma 74:3..74:17 & 76:15
  const buttonGrid = el("div", { className: "gallery-app-grid" }, [
    appCell(
      "Button · kind=primary, size=md (74:3)",
      createButton({ label: "Tập ngay", kind: "primary", size: "md", icon: "arrow-right" })
    ),
    appCell(
      "Button · kind=primary, size=lg (74:5)",
      createButton({ label: "Tập ngay", kind: "primary", size: "lg", icon: "arrow-right" })
    ),
    appCell(
      "Button · kind=secondary, size=md (74:7)",
      createButton({ label: "Về module", kind: "secondary", size: "md" })
    ),
    appCell(
      "Button · kind=secondary, size=lg (74:9)",
      createButton({ label: "Về module", kind: "secondary", size: "lg" })
    ),
    appCell(
      "Button · kind=text, size=md (74:11)",
      createButton({ label: "Để sau", kind: "text", size: "md" })
    ),
    appCell(
      "Button · kind=text, size=lg (74:13)",
      createButton({ label: "Để sau", kind: "text", size: "lg" })
    ),
    appCell(
      "Button · kind=danger, size=md (74:15)",
      createButton({ label: "Thoát trạm", kind: "danger", size: "md" })
    ),
    appCell(
      "Button · kind=danger, size=lg (74:17)",
      createButton({ label: "Thoát trạm", kind: "danger", size: "lg" })
    ),
    appCell(
      "Button · kind=inverse (76:114)",
      el(
        "div",
        {
          style: {
            backgroundColor: "var(--color-brand-cobalt)",
            padding: "var(--space-16)",
            borderRadius: "var(--radius-12)",
          },
        },
        createButton({ label: "Tập ngay", kind: "inverse", icon: "arrow-right" })
      )
    ),
    appCell(
      "Button · disabled (76:15)",
      createButton({ label: "Tiếp", kind: "primary", disabled: true })
    ),
  ]);

  // 3. ProgressBar (74:29)
  const progressVariants = [
    { pct: 0, node: "74:20" },
    { pct: 25, node: "74:21" },
    { pct: 50, node: "74:23" },
    { pct: 75, node: "74:25" },
    { pct: 100, node: "74:27" },
  ];
  const progressGrid = el(
    "div",
    { className: "gallery-app-grid" },
    progressVariants.map((item) =>
      appCell(
        `ProgressBar · pct=${item.pct} (${item.node})`,
        createProgressBar({
          value: item.pct,
          label: "Tiến độ CPR Cấp 2",
          surface: "card",
        })
      )
    )
  );

  // 4. Card/Hero (74:50) — chỉ giữ 2 trạng thái Đ1 (new 74:44, continue 74:36); bỏ review (Đ2)
  const heroGrid = el("div", { className: "gallery-app-grid" }, [
    appCell(
      "Card/Hero · type=new (74:44 · Trang chủ người mới 76:114)",
      createHeroCard({
        type: "new",
        title: "CPR · Cấp 1",
        meta: "Bắt đầu · Tập từng kỹ năng, khoảng 5 phút",
        ctaLabel: "Tập ngay",
        headingTag: "h4",
      })
    ),
    appCell(
      "Card/Hero · type=continue (74:36 · Trang chủ đang học 76:146)",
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

  // 6. LevelPath/Step (74:120) — nguyên văn Figma 74:66..74:114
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

  // 7. StatusChip (74:133) — nguyên văn Figma 74:121..74:131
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

  // 8. ListRow/History (74:134) — nguyên văn Figma A2 Tiến độ (77:162, 77:170, 77:178)
  const historyGrid = el("div", { className: "gallery-app-grid" }, [
    appCell(
      "ListRow/History · 77:162 (74:134)",
      createHistoryRow({
        title: "CPR · Cấp 2",
        meta: "6 phút · không có lỗi nguy hiểm",
        chipStatus: "ok",
        chipLabel: "Đạt",
        href: "#lich-su-1",
      })
    ),
    appCell(
      "ListRow/History · 77:170 (74:134)",
      createHistoryRow({
        title: "CPR · Cấp 2",
        meta: "5 phút · tay rời ngực 4 lần",
        chipStatus: "warn",
        chipLabel: "Chưa đạt",
        href: "#lich-su-2",
      })
    ),
    appCell(
      "ListRow/History · 77:178 (74:134)",
      createHistoryRow({
        title: "CPR · Cấp 1 · Ép đúng nhịp",
        meta: "2 phút · có cuộc gọi đến",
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
      createTabBar({ active: "tap", navLabel: "Điều hướng chính" }),
      "gallery-app-stage--flush"
    ),
    appCell(
      "TabBar · active=tiendo (74:151)",
      createTabBar({ active: "tiendo", navLabel: "Điều hướng chính" }),
      "gallery-app-stage--flush"
    ),
    appCell(
      "TabBar · active=canhan (74:161)",
      createTabBar({ active: "canhan", navLabel: "Điều hướng chính" }),
      "gallery-app-stage--flush"
    ),
  ]);

  // 10. FAB/Gọi 115 (177:774) & Dialog (74:186 / 177:778 / 91:724)
  const emergencyPair = createEmergency115({
    dialogProps: { headingTag: "h4" },
  });
  const fabStage = el(
    "div",
    {
      style: {
        position: "relative",
        minHeight: "204px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      },
    },
    [
      el(
        "div",
        {
          style: {
            padding: "var(--space-20) var(--space-20) var(--space-88)",
          },
        },
        [
          el("p", { className: "home-header__title" }, "Chào bạn"),
          el("p", { className: "home-header__subtitle" }, "Bắt đầu bằng 5 phút đầu tiên nhé"),
        ]
      ),
      emergencyPair.fab,
      emergencyPair.dialog,
      createTabBar({ active: "tap", navLabel: "Điều hướng chính" }),
    ]
  );

  const previewDialog115 = createEmergency115Dialog({ headingTag: "h4" });
  // Nguyên văn Figma A3.2 · xác nhận xoá (91:724)
  const previewDialogDelete = createDialog({
    title: "Xoá toàn bộ lịch sử?",
    description: "Không khôi phục được. Kết quả đã gửi về lớp không bị xoá.",
    cancelLabel: "Huỷ",
    confirmLabel: "Xoá",
    confirmKind: "danger",
    headingTag: "h4",
  });

  const dialogGrid = el("div", { className: "gallery-app-grid" }, [
    appCell(
      "FAB/Gọi 115 (177:774)",
      fabStage,
      "gallery-app-stage--flush"
    ),
    appCell(
      "Dialog · A3.3 hộp gọi 115 (74:186 / 177:778)",
      el("div", { className: "dialog-backdrop-layer" }, previewDialog115),
      "gallery-app-stage--dialog"
    ),
    appCell(
      "Dialog · A3.2 xác nhận xoá (74:186 / 91:724)",
      el("div", { className: "dialog-backdrop-layer" }, previewDialogDelete),
      "gallery-app-stage--dialog"
    ),
  ]);

  return el("section", { className: "gallery-section", id: "sec-app-core" }, [
    el("h2", { className: "gallery-section__title" }, "App học viên (390×844)"),
    componentGroup("Logo", "90:238", logoGrid),
    componentGroup("Button", "74:19", buttonGrid),
    componentGroup("ProgressBar", "74:29", progressGrid),
    componentGroup("Card/Hero", "74:50", heroGrid),
    componentGroup("Card/Module", "74:65", moduleGrid),
    componentGroup("LevelPath/Step", "74:120", levelGrid),
    componentGroup("StatusChip", "74:133", chipGrid),
    componentGroup("ListRow/History", "74:134", historyGrid),
    componentGroup("TabBar", "74:171", tabGrid),
    componentGroup("FAB/Gọi 115 · Dialog", "177:774 · 74:186", dialogGrid),
  ]);
}

function buildPictogramAndIllustrationSection() {
  // Chữ nguyên văn từ các màn A0 (76:6, 76:19, 76:32), A1.2 (111:818), A0c (76:71), A2 (77:207), B3 (79:113), Home & B7
  const pictoSpecs = [
    { kind: "đặt máy", node: "90:6", title: "Camera xem bạn tập" },
    { kind: "giọng nói", node: "90:8", title: "Sửa ngay bằng giọng nói" },
    { kind: "riêng tư", node: "90:10", title: "Video không rời máy" },
    { kind: "tay", node: "90:12", title: "Đặt tay đúng chỗ" },
    { kind: "camera", node: "90:14", title: "Cho phép dùng camera" },
    { kind: "trống", node: "90:16", title: "Chưa có buổi tập nào" },
    { kind: "xoay", node: "90:18", title: "Xoay ngang điện thoại" },
    { kind: "cpr", node: "76:114", title: "Hồi sinh tim phổi (CPR)" },
    { kind: "cầm máu", node: "76:114", title: "Cầm máu bằng ép trực tiếp" },
    { kind: "mở cấp 3", node: "79:143", title: "Đã mở cấp 3" },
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

  // Mô tả hình lấy nguyên văn từ Figma 76:394, 111:822, 111:909, 79:54
  const illuSpecs = [
    {
      caption: "Illustration/Ép tim · pha=lên (110:8)",
      props: { type: "ép tim", phase: "lên", label: "Hai tay chồng lên nhau ở giữa ngực, tay thẳng" },
    },
    {
      caption: "Illustration/Ép tim · pha=xuống (110:9)",
      props: { type: "ép tim", phase: "xuống", label: "Hai tay chồng lên nhau ở giữa ngực, tay thẳng" },
    },
    {
      caption: "Illustration/Đặt tay (110:921)",
      props: { type: "đặt tay", label: "Gót bàn tay đặt giữa ngực, tay kia chồng lên" },
    },
    {
      caption: "Illustration/Cầm máu (110:922)",
      props: { type: "cầm máu", label: "Khăn che kín dấu vết thương, lòng bàn tay ép thẳng xuống" },
    },
    {
      caption: "Illustration/Đặt máy CPR (110:923)",
      props: { type: "Đặt máy CPR", label: "Máy đặt chéo 45° so với gối, bên phải bạn, cách khoảng 2 m" },
    },
  ];

  // Tên đạo cụ nguyên văn từ Figma B1 (79:6 & 79:29)
  const propSpecs = [
    { propKind: "Búp bê tập CPR", node: "111:1049", title: "Búp bê tập CPR" },
    { propKind: "Gối", node: "111:1050", title: "Gối" },
    { propKind: "Thú bông", node: "111:1051", title: "Thú bông" },
    { propKind: "Khăn sạch", node: "111:1052", title: "Khăn sạch" },
    { propKind: "Áo hoặc vải sạch", node: "111:1053", title: "Áo hoặc vải sạch" },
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
    el("h2", { className: "gallery-section__title" }, "Pictogram · Illustration (390×844)"),
    componentGroup("Pictogram", "90:20", pictoGrid),
    componentGroup("Illustration/*", "110:53 · 110:921–923 · 111:1054", illuGrid),
  ]);
}

function buildFormsStationWebSection() {
  // Input (74:177, 82:36) & Select (74:181, 83:356)
  const formGrid = el("div", { className: "gallery-app-grid" }, [
    appCell(
      "Input (74:177)",
      createInput({
        label: "Tên lớp",
        placeholder: "Nhập tên lớp",
      })
    ),
    appCell(
      "Input · C1 Chọn trạm + PIN (82:36)",
      createInput({
        label: "Đặt mã PIN để thoát trạm",
        placeholder: "4 chữ số",
        inputMode: "numeric",
      })
    ),
    appCell(
      "Select (74:181 · 83:356)",
      createSelect({
        label: "Loại lớp",
        placeholder: "Chọn loại lớp",
        options: [
          { value: "thuong", label: "Thường" },
          { value: "can-thiep", label: "Thí điểm – can thiệp" },
          { value: "doi-chung", label: "Thí điểm – đối chứng" },
        ],
      })
    ),
  ]);

  // QR (90:21) — nguyên văn Figma D4 (83:596) & C1 (82:51)
  const qrGrid = el("div", { className: "gallery-app-grid" }, [
    appCell(
      "QR (90:21 · 83:596)",
      createQR({
        code: "CTĐ-07",
        label: "Quét mã của lớp",
        caption: "Quét bằng app để mở trạm. Mã hết hạn sau 10 phút.",
      })
    ),
    appCell(
      "QR · C1 QR hết hạn (90:21 · 82:47)",
      createQR({
        code: "CTĐ-07-EXPIRED",
        expired: true,
        label: "Mã QR đã hết hạn",
        caption: "Mã QR đã hết hạn",
      })
    ),
  ]);

  // Station/NameTile (75:78) — nguyên văn Figma 75:66..75:75 & C3 (92:696)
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
        name: "Trần Bình",
        statusText: "Đã xong",
        state: "done",
      })
    ),
    appCell(
      "Station/NameTile · state=busy (75:72)",
      createStationNameTile({
        name: "Lê Chi",
        statusText: "Đang tập ở trạm 3",
        state: "busy",
      })
    ),
    appCell(
      "Station/NameTile · state=consent-missing (75:75)",
      createStationNameTile({
        name: "Nguyễn An",
        statusText: "Chưa có phiếu đồng ý",
        state: "consent-missing",
      })
    ),
  ]);

  // Web/StationCard (75:97) — nguyên văn Figma 75:79..75:91 & D4 (83:602)
  const stationCardGrid = el("div", { className: "gallery-app-grid" }, [
    appCell(
      "Web/StationCard · state=online (75:79)",
      createWebStationCard({
        title: "Trạm 2",
        statusText: "Trực tuyến · Lan đang tập",
        state: "online",
      })
    ),
    appCell(
      "Web/StationCard · state=offline (75:85 · 83:602)",
      createWebStationCard({
        title: "Trạm 4",
        statusText: "Mất kết nối 2 phút",
        state: "offline",
      })
    ),
    appCell(
      "Web/StationCard · state=pending (75:91)",
      createWebStationCard({
        title: "Trạm 2",
        statusText: "3 kết quả chờ gửi",
        state: "pending",
      })
    ),
  ]);

  // Web/StudentCell (75:106) — nguyên văn Figma 75:98..75:104 & D4 (83:641)
  const studentCellGrid = el("div", { className: "gallery-app-grid" }, [
    appCell(
      "Web/StudentCell · state=notyet (75:98)",
      createWebStudentCell({
        name: "Phạm Dung",
        statusText: "Chưa tập",
        state: "notyet",
      })
    ),
    appCell(
      "Web/StudentCell · state=active (75:100)",
      createWebStudentCell({
        name: "Nguyễn An",
        statusText: "Đang tập",
        state: "active",
      })
    ),
    appCell(
      "Web/StudentCell · state=pass (75:102)",
      createWebStudentCell({
        name: "Trần Bình",
        statusText: "Đạt",
        state: "pass",
      })
    ),
    appCell(
      "Web/StudentCell · state=fail (75:104)",
      createWebStudentCell({
        name: "Hoàng Giang",
        statusText: "Chưa đạt",
        state: "fail",
      })
    ),
  ]);

  return el("section", { className: "gallery-section", id: "sec-station-web" }, [
    el("h2", { className: "gallery-section__title" }, "Chế độ trạm · Web giảng viên (390px)"),
    componentGroup("Input · Select", "74:177 · 74:181", formGrid),
    componentGroup("QR", "90:21", qrGrid),
    componentGroup("Station/NameTile", "75:78", tileGrid),
    componentGroup("Web/StationCard", "75:97", stationCardGrid),
    componentGroup("Web/StudentCell", "75:106", studentCellGrid),
  ]);
}

function buildSessionSection() {
  // 1. Setup/Condition (75:65) trong khung 844×390 B4 (80:59)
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

  // 2. Session/TopBar (75:6) + Session/RateRing (75:32) + Session/StatusBand (90:237)
  const rateMeasuringHud = createSessionHud({
    mode: "cpr",
    status: "measuring",
    contextText: "CPR · Cấp 2 · Ép tim",
    timerPrefix: "Đã tập",
    timerValue: "1:24",
    timerAriaLabel: "Thời gian đã tập 1 phút 24 giây",
    bpm: null,
    promptText: "Bắt đầu ép",
    progressCurrent: 1,
    progressValueText: "Chu kỳ 1/5",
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

  // Nguyên văn Figma B6 CPR · chậm (80:237): lời nhắc "Ép nhanh hơn", dải "NHỊP CHẬM"
  const rateSlowHud = createSessionHud({
    mode: "cpr",
    status: "warn",
    contextText: "CPR · Cấp 2 · Ép tim",
    timerPrefix: "Đã tập",
    timerValue: "1:24",
    timerAriaLabel: "Thời gian đã tập 1 phút 24 giây",
    bpm: 92,
    rateZone: "slow",
    promptText: "Ép nhanh hơn",
    warningLabel: "NHỊP CHẬM",
    progressCurrent: 2,
    progressValueText: "Chu kỳ 2 trên 5",
    headingTag: "h4",
  });

  // Quyết định Han chốt 18/11: lời nhắc "Ép chậm hơn" + dải "NHANH"
  const rateFastHud = createSessionHud({
    mode: "cpr",
    status: "warn",
    contextText: "CPR · Cấp 2 · Ép tim",
    timerPrefix: "Đã tập",
    timerValue: "1:24",
    timerAriaLabel: "Thời gian đã tập 1 phút 24 giây",
    bpm: 131,
    rateZone: "fast",
    promptText: "Ép chậm hơn",
    warningLabel: "NHANH",
    progressCurrent: 2,
    progressValueText: "Chu kỳ 2 trên 5",
    headingTag: "h4",
  });

  // Nguyên văn Figma B6 CPR · tay rời ngực (80:262)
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
      "Session/RateRing · state=measuring (75:12 · 80:187) + Session/TopBar (75:6) + Session/Progress (189:23)",
      rateMeasuringHud
    ),
    sessionCell(
      "Session/RateRing · state=ok (75:17 · 80:212) + Session/StatusIcon state=ok (189:6)",
      rateOkHud
    ),
    sessionCell(
      "Session/RateRing · state=slow (75:22 · 80:237) + Session/StatusBand state=warn (90:225)",
      rateSlowHud
    ),
    sessionCell(
      "Session/RateRing · state=fast (75:27 · Han chốt 18/11) + Session/StatusBand state=warn (90:225)",
      rateFastHud
    ),
    sessionCell(
      "Session/StatusBand · state=warn (90:237 · 80:262)",
      handsOffHud
    ),
  ]);

  // 3. Session/HoldTimer (75:43): state=ok (75:33 / 80:370) và state=lifted (75:38 / 80:384)
  // Cầm máu nhấc tay là LỖI NGUY HIỂM phủ đỏ toàn màn (80:384), tuyệt đối không dùng dải hổ phách
  const holdOkHud = createSessionHud({
    mode: "bleed",
    status: "ok",
    holdState: "ok",
    contextText: "Cầm máu · Cấp 1 · Giữ ép",
    timerPrefix: "Đã tập",
    timerValue: "0:42",
    holdElapsedText: "0:42",
    holdTargetText: "1:00",
    promptText: "Giữ chặt, đừng mở khăn",
    progressCurrent: 3,
    progressValueText: "Chu kỳ 2/5",
    headingTag: "h4",
  });

  const holdLiftedDangerHud = createSessionHud({
    mode: "bleed",
    holdState: "lifted",
    contextText: "Cầm máu · Cấp 1 · Giữ ép",
    timerPrefix: "Đã tập",
    timerValue: "0:17",
    holdElapsedText: "0:17",
    holdTargetText: "1:00",
    dangerCommand: "Ép lại ngay, đừng mở khăn!",
    dangerReason: "Máu chưa cầm thì chưa được buông tay",
    dangerNote: "Phiên tạm dừng cho đến khi sửa xong",
    dangerInteractive: false,
    progressCurrent: 3,
    progressValueText: "Chu kỳ 2/5",
    headingTag: "h4",
  });

  const holdRingsSpecimenFrame = el("div", { className: "session-frame" }, [
    sessionBackdrop(),
    createSessionTopBar({
      contextText: "Cầm máu · Cấp 1 · Giữ ép",
      timerPrefix: "Đã tập",
      timerValue: "0:42",
      headingTag: "h4",
    }),
    el("div", { className: "gallery-session-stage-center" }, [
      createSessionHoldTimer({
        state: "ok",
        elapsedText: "0:42",
        targetText: "1:00",
      }),
      createSessionHoldTimer({
        state: "lifted",
        elapsedText: "0:17",
        targetText: "1:00",
      }),
    ]),
    createSessionProgress({ current: 3, valueText: "Chu kỳ 2/5" }),
  ]);

  const holdStack = el("div", { className: "gallery-session-stack" }, [
    sessionCell(
      "Session/HoldTimer · state=ok (75:33) · B6 Cầm máu đang giữ (80:370)",
      holdOkHud
    ),
    sessionCell(
      "Session/HoldTimer · state=lifted (75:38) + Session/DangerOverlay · B6 Cầm máu nhấc tay (80:384)",
      holdLiftedDangerHud
    ),
    sessionCell(
      "Session/HoldTimer · state=ok (75:33) · state=lifted (75:38)",
      holdRingsSpecimenFrame
    ),
  ]);

  // 4. Session/StatusIcon (189:18) & B6 mất khung (80:333)
  const pausedHud = createSessionHud({
    mode: "step",
    status: "paused",
    contextText: "CPR · Cấp 2 · Ép tim",
    timerPrefix: "Tạm dừng",
    timerValue: "0:04",
    promptText: "Tôi không thấy bạn",
    progressCurrent: 2,
    progressValueText: "Chu kỳ 2/5",
    headingTag: "h4",
  });

  const iconSpecimenFrame = el("div", { className: "session-frame" }, [
    sessionBackdrop(),
    createSessionTopBar({
      contextText: "CPR · Cấp 2 · Ép tim",
      timerPrefix: "Đã tập",
      timerValue: "1:24",
      headingTag: "h4",
    }),
    el("div", { className: "gallery-session-stage-center" }, [
      el(
        "div",
        { style: { display: "flex", alignItems: "center", gap: "var(--space-12)" } },
        [
          createSessionStatusIcon({ state: "ok", ariaLabel: "Đúng" }),
          el("span", { style: { fontSize: "var(--font-size-session-bar)", fontWeight: "600" } }, "state=ok (189:6)"),
        ]
      ),
      el(
        "div",
        { style: { display: "flex", alignItems: "center", gap: "var(--space-12)" } },
        [
          createSessionStatusIcon({ state: "warn", ariaLabel: "Cảnh báo" }),
          el("span", { style: { fontSize: "var(--font-size-session-bar)", fontWeight: "600" } }, "state=warn (189:9)"),
        ]
      ),
      el(
        "div",
        { style: { display: "flex", alignItems: "center", gap: "var(--space-12)" } },
        [
          createSessionStatusIcon({ state: "paused", ariaLabel: "Tạm dừng" }),
          el("span", { style: { fontSize: "var(--font-size-session-bar)", fontWeight: "600" } }, "state=paused (189:14)"),
        ]
      ),
    ]),
    createSessionProgress({
      segments: ["done", "done", "current", "todo", "todo"],
      current: 3,
      valueText: "Chu kỳ 2/5",
    }),
  ]);

  const iconStack = el("div", { className: "gallery-session-stack" }, [
    sessionCell("Session/StatusIcon · state=paused (189:14 · 80:333)", pausedHud),
    sessionCell("Session/StatusIcon · state=ok, warn, paused (189:18)", iconSpecimenFrame),
  ]);

  // 5. Session/DangerOverlay (75:54 / 80:311) & Session/ProgressSeg (189:22)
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

  const segFrame = el("div", { className: "session-frame" }, [
    sessionBackdrop(),
    createSessionTopBar({
      contextText: "CPR · Cấp 2 · Ép tim",
      timerPrefix: "Đã tập",
      timerValue: "1:24",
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
    sessionCell("Session/DangerOverlay · B6 lỗi nguy hiểm (75:54 · 80:311)", dangerHud),
    sessionCell("Session/ProgressSeg (189:22) · Session/Progress (189:23)", segFrame),
  ]);

  return el("section", { className: "gallery-section", id: "sec-session" }, [
    el("h2", { className: "gallery-section__title" }, "Phiên tập (nền tối) (844×390)"),
    componentGroup("Setup/Condition", "75:65", setupStack),
    componentGroup("Session/TopBar · Session/RateRing · Session/StatusBand", "75:6 · 75:32 · 90:237", rateRingStack),
    componentGroup("Session/HoldTimer", "75:43", holdStack),
    componentGroup("Session/StatusIcon", "189:18", iconStack),
    componentGroup("Session/DangerOverlay · Session/Progress", "75:54 · 189:22 · 189:23", dangerAndProgressStack),
  ]);
}

export function mountGallery(root) {
  if (!root) {
    return;
  }

  const header = el("header", { className: "gallery-header" }, [
    createLogo({ showMark: true }),
    el("h1", { className: "gallery-header__title" }, "Design system (71:2)"),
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
