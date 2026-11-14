import { createButton } from './components/Button';
import { createSafetyCallout } from './components/SafetyCallout';
import { createScenarioCard } from './components/ScenarioCard';
import heartUrl from './assets/heart.svg?no-inline';
import type { BatchViewModel, MockCheckId, UICallback } from './view-model';

// SVGs
const cameraIconSvg = `<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#0F9D8A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7h3l2-3h8l2 3h3v13H3z"/><circle cx="12" cy="13" r="4"/></svg>`;

const topDownPlacementDiagram = `<svg width="324" height="232" viewBox="0 0 324 232" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Điện thoại đặt chéo 45 độ với búp bê, cách 1,5 đến 2,5 mét">
  <text x="8" y="16" font-size="11" fill="#64748B">Nhìn từ trên xuống</text>
  <!-- búp bê nằm ngửa -->
  <rect x="170" y="40" width="44" height="96" rx="16" fill="#FDE68A"/>
  <circle cx="192" cy="28" r="16" fill="#FCD34D"/>
  <text x="222" y="92" font-size="12" fill="#92400E">Búp bê</text>
  <!-- người tập quỳ cạnh ngực, phía gần máy -->
  <ellipse cx="146" cy="96" rx="14" ry="26" fill="#0F9D8A"/>
  <circle cx="146" cy="96" r="10" fill="#0B7A6B"/>
  <text x="84" y="134" font-size="12" fill="#0F766E">Bạn quỳ ở đây</text>
  <!-- điện thoại nằm ngang trên chân máy -->
  <rect x="28" y="182" width="40" height="24" rx="5" fill="#0B1220" transform="rotate(-45 48 194)"/>
  <line x1="62" y1="180" x2="160" y2="98" stroke="#0F9D8A" stroke-width="2" stroke-dasharray="6 5"/>
  <path d="M 76 194 A 30 30 0 0 0 70 166" fill="none" stroke="#0F9D8A" stroke-width="2"/>
  <text x="80" y="180" font-size="13" font-weight="700" fill="#0F9D8A">45°</text>
  <text class="distance-label" x="104" y="160" font-size="12" fill="#475569">cách 1,5 – 2,5 m</text>
  <text x="8" y="226" font-size="12" fill="#475569">Điện thoại nằm ngang, cao ngang thắt lưng</text>
</svg>`;

const rotatePhoneSvg = `<svg width="180" height="180" viewBox="0 0 180 180" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Xoay ngang điện thoại">
  <rect x="62" y="30" width="56" height="100" rx="10" fill="none" stroke="#94A3B8" stroke-width="4"/>
  <rect x="40" y="96" width="100" height="56" rx="10" fill="none" stroke="#0F9D8A" stroke-width="5"/>
  <path d="M 132 52 A 48 48 0 0 1 150 92" fill="none" stroke="#0F9D8A" stroke-width="4"/>
  <path d="M 144 90 L 151 100 L 158 88" fill="none" stroke="#0F9D8A" stroke-width="4"/>
</svg>`;

const poseGuideSvg = `<svg class="calibration-pose-guide" width="220" height="300" viewBox="0 0 220 300" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <g stroke="#22D3EE" stroke-width="4" fill="none" stroke-linecap="round">
    <circle cx="70" cy="60" r="18"/>
    <line x1="70" y1="78" x2="70" y2="170"/>
    <line x1="40" y1="96" x2="100" y2="96"/>
    <line x1="100" y1="96" x2="130" y2="200"/>
    <line x1="40" y1="96" x2="122" y2="202"/>
    <line x1="70" y1="170" x2="40" y2="260"/>
    <line x1="70" y1="170" x2="110" y2="260"/>
  </g>
</svg>`;

export function renderScreen(vm: BatchViewModel, onAction: UICallback, video: HTMLVideoElement): HTMLElement {
  const main = document.createElement('main');
  const isLandscapeTheme = vm.screen === 'UI-04b' || vm.screen === 'UI-04c' || vm.screen === 'UI-05' || vm.screen === 'UI-05b' || vm.screen === 'UI-06';
  const isCameraScreen = vm.screen === 'UI-04c' || vm.screen === 'UI-05' || vm.screen === 'UI-05b' || vm.screen === 'UI-06';

  main.className = `app-shell ${isLandscapeTheme ? 'theme-dark' : 'theme-light'}${isCameraScreen ? ' camera-screen' : ''}`;
  main.dataset.screen = vm.screen;
  main.setAttribute('aria-labelledby', 'screen-title');

  // Status bar & Top header
  const top = document.createElement('header');
  top.className = 'screen-top';

  const statusTime = document.createElement('div');
  statusTime.className = 'status-bar';
  statusTime.innerHTML = '<span class="status-time">9:41</span><span class="status-battery">●●● 100%</span>';
  top.append(statusTime);

  const topControls = document.createElement('div');
  topControls.className = 'top-controls';

  const prototypeLabel = document.createElement('p');
  prototypeLabel.className = 'prototype-label';
  prototypeLabel.innerHTML = 'Bản mẫu nội bộ <span>Dữ liệu giả lập</span>';
  topControls.append(prototypeLabel);

  if (vm.screen !== 'UI-01') {
    const back = createButton('Quay lại', () => onAction({ type: 'back' }));
    back.classList.add('button-secondary', 'back-button');
    topControls.append(back);
  }
  top.append(topControls);
  main.append(top);

  // Screen content container
  const content = document.createElement('section');
  content.className = 'screen-content';

  const actions = document.createElement('footer');
  actions.className = 'screen-actions';

  const title = (text: string, level: 'h1' | 'h2' = 'h1') => {
    const heading = document.createElement(level);
    heading.id = 'screen-title';
    heading.tabIndex = -1;
    heading.textContent = text;
    content.append(heading);
    return heading;
  };

  const paragraph = (text: string, parent: HTMLElement = content) => {
    const el = document.createElement('p');
    el.textContent = text;
    parent.append(el);
    return el;
  };

  const button = (
    text: string,
    type: Exclude<Parameters<UICallback>[0]['type'], 'mock-check'>,
    disabled = false,
    className = 'button-primary'
  ) => {
    const btn = createButton(text, () => onAction({ type }));
    btn.disabled = disabled;
    if (className) btn.classList.add(className);
    actions.append(btn);
    return btn;
  };

  // -------------------------------------------------------------
  // UI-01: Chào và an toàn (Frame 16:2)
  // -------------------------------------------------------------
  if (vm.screen === 'UI-01') {
    const icon = document.createElement('div');
    icon.className = 'brand-icon';
    icon.setAttribute('aria-hidden', 'true');
    const heart = document.createElement('img');
    heart.src = heartUrl;
    heart.alt = '';
    heart.width = 34;
    heart.height = 34;
    icon.append(heart);
    content.append(icon);

    const wordmark = title('');
    wordmark.className = 'wordmark';
    wordmark.setAttribute('aria-label', 'First AIde');
    wordmark.innerHTML = 'First <span>AI</span>de';

    const intro = paragraph('Tập sơ cứu với búp bê. Camera nhìn bạn làm và nhắc ngay khi sai.');
    intro.className = 'welcome-intro muted';

    const steps = document.createElement('ol');
    steps.className = 'card welcome-steps';
    steps.setAttribute('aria-label', 'Cách luyện tập');
    steps.innerHTML = `
      <li><span class="step-num" aria-hidden="true">1</span><span>Đặt điện thoại trên chân máy</span></li>
      <li><span class="step-num" aria-hidden="true">2</span><span>Tập trên búp bê, nghe lời nhắc</span></li>
      <li><span class="step-num" aria-hidden="true">3</span><span>Xem lỗi và tập lại cho đúng</span></li>
    `;
    content.append(steps);

    const safety = createSafetyCallout('full');
    content.append(safety);

    button('Tôi đã hiểu, bắt đầu', 'start');
  }

  // -------------------------------------------------------------
  // UI-02: Quyền camera (Frame 17:2)
  // -------------------------------------------------------------
  else if (vm.screen === 'UI-02') {
    const icon = document.createElement('div');
    icon.className = 'icon-container icon-camera';
    icon.innerHTML = cameraIconSvg;
    content.append(icon);

    title('Cho phép dùng camera');

    const intro = paragraph('App cần camera để nhìn bạn tập trên búp bê. App không dùng micro.');
    intro.className = 'muted intro-paragraph';

    const card = document.createElement('div');
    card.className = 'card permission-card';
    card.innerHTML = `
      <div class="row align-start"><span class="chip chip-success">✓</span><span>Video được xử lý ngay trên điện thoại, <b>không tải lên</b>.</span></div>
      <div class="row align-start"><span class="chip chip-success">✓</span><span>App chỉ lưu tư thế dạng điểm và điểm số của bạn.</span></div>
      <div class="row align-start"><span class="chip chip-success">✓</span><span>Bạn có thể tắt quyền bất cứ lúc nào trong cài đặt trình duyệt.</span></div>
    `;
    content.append(card);

    if (vm.camera.message && vm.camera.status !== 'ready' && vm.camera.status !== 'idle') {
      const msg = paragraph(vm.camera.message);
      msg.className = 'camera-status';
      msg.setAttribute('role', 'status');
    }

    button(
      vm.camera.status === 'requesting' ? 'Đang yêu cầu camera…' : 'Cho phép camera',
      'request-camera',
      vm.camera.status === 'requesting'
    );

    const compactFooter = createSafetyCallout('compact');
    main.append(compactFooter);
  }

  // -------------------------------------------------------------
  // UI-02b: Chưa có quyền camera (Frame 18:2)
  // -------------------------------------------------------------
  else if (vm.screen === 'UI-02b') {
    const icon = document.createElement('div');
    icon.className = 'icon-container icon-warning';
    icon.textContent = '!';
    content.append(icon);

    title('Chưa có quyền camera');

    const intro = paragraph('Không có camera thì app không nhìn được bạn tập. Bật lại quyền theo hướng dẫn dưới đây.');
    intro.className = 'muted intro-paragraph';

    const cardAndroid = document.createElement('div');
    cardAndroid.className = 'card col';
    cardAndroid.innerHTML = `
      <h2 class="guide-heading">Android (Chrome)</h2>
      <p class="muted guide-text">Chạm biểu tượng bên trái địa chỉ trang → Quyền → Camera → Cho phép.</p>
    `;
    content.append(cardAndroid);

    const cardIPhone = document.createElement('div');
    cardIPhone.className = 'card col';
    cardIPhone.innerHTML = `
      <h2 class="guide-heading">iPhone (Safari)</h2>
      <p class="muted guide-text">Chạm "aA" trên thanh địa chỉ → Cài đặt trang web → Camera → Cho phép.</p>
    `;
    content.append(cardIPhone);

    const status = paragraph(vm.camera.message || 'Quyền camera bị từ chối.');
    status.className = 'camera-status warning-status';
    status.setAttribute('role', 'status');

    button(
      vm.camera.status === 'requesting' ? 'Đang yêu cầu camera…' : 'Thử lại camera',
      'retry-camera',
      vm.camera.status === 'requesting'
    );

    const compactFooter = createSafetyCallout('compact');
    main.append(compactFooter);
  }

  // -------------------------------------------------------------
  // UI-03: Chọn tình huống (Frame 19:2)
  // -------------------------------------------------------------
  else if (vm.screen === 'UI-03') {
    title('Hôm nay tập tình huống nào?');

    content.append(
      createScenarioCard({
        title: 'Đuối nước (trẻ em)',
        badge: 'Sẵn sàng',
        badgeType: 'primary',
        description: 'Kiểm tra phản ứng, gọi 115, ngửa đầu, 5 hơi thổi đầu, 5 chu kỳ 30 ép : 2 thổi. Bắt lỗi nhấc, dốc ngược, vác chạy.',
        detail: 'Khoảng 4 phút · Búp bê trẻ em',
        onSelect: () => onAction({ type: 'select-drowning' }),
      }),
      createScenarioCard({
        title: 'Co giật',
        badge: 'Bản demo',
        badgeType: 'warn',
        description: 'Bắt lỗi đưa thìa, đũa vào miệng. Cần một người đóng vai.',
      }),
      createScenarioCard({
        title: 'Hóc dị vật',
        badge: 'Sắp có',
        badgeType: 'soon',
      }),
      createScenarioCard({
        title: 'Chảy máu · Rắn cắn · Tai nạn',
        badge: 'Sắp có',
        badgeType: 'soon',
      })
    );

    const compactFooter = createSafetyCallout('compact');
    main.append(compactFooter);
  }

  // -------------------------------------------------------------
  // UI-04: Hướng dẫn đặt máy (Frame 20:2)
  // -------------------------------------------------------------
  else if (vm.screen === 'UI-04') {
    const eyebrow = paragraph('Chuẩn bị');
    eyebrow.className = 'eyebrow muted';

    title('Đặt búp bê và điện thoại');

    const diagram = document.createElement('div');
    diagram.className = 'card position-diagram';
    diagram.innerHTML = topDownPlacementDiagram;
    content.append(diagram);

    const steps = document.createElement('ol');
    steps.className = 'position-steps';
    steps.innerHTML = `
      <li><span class="step-chip" aria-hidden="true">1</span><span>Đặt búp bê nằm ngửa trên sàn</span></li>
      <li><span class="step-chip" aria-hidden="true">2</span><span>Quỳ cạnh ngực búp bê, phía gần máy</span></li>
      <li><span class="step-chip" aria-hidden="true">3</span><span>Chân máy chéo 45°, cách khoảng 3 bước chân (2 m)</span></li>
      <li><span class="step-chip" aria-hidden="true">4</span><span>Bật âm lượng to</span></li>
    `;
    content.append(steps);

    const note = paragraph('Chạm nút bên dưới, bạn sẽ nghe một tiếng bíp thử loa.');
    note.className = 'muted text-center instruction-note';

    button('Đã đặt xong · thử loa', 'positioned');
  }

  // -------------------------------------------------------------
  // UI-04b: Xoay ngang điện thoại (Frame 21:2)
  // -------------------------------------------------------------
  else if (vm.screen === 'UI-04b') {
    const icon = document.createElement('div');
    icon.className = 'rotate-phone-icon';
    icon.innerHTML = rotatePhoneSvg;
    content.append(icon);

    title('Xoay ngang điện thoại');

    const desc = paragraph('Màn hình tự chuyển khi máy đã nằm ngang trên chân máy.');
    desc.className = 'rotate-desc';

    // Fallback/continue button for desktop testing or manual trigger
    button('Đã xoay ngang', 'rotate-landscape', false, 'button-secondary');
  }

  // -------------------------------------------------------------
  // UI-04c: Đang tải bộ nhận diện (Frame 22:2)
  // -------------------------------------------------------------
  else if (vm.screen === 'UI-04c') {
    const container = document.createElement('div');
    container.className = 'loading-layout';

    const h = document.createElement('h1');
    h.id = 'screen-title';
    h.tabIndex = -1;
    h.textContent = 'Đang chuẩn bị bộ nhận diện…';
    container.append(h);

    const bar = document.createElement('div');
    bar.className = 'progress-bar-track';
    const fill = document.createElement('div');
    fill.className = 'progress-bar-fill';
    fill.style.width = `${vm.loadingProgress}%`;
    bar.append(fill);
    container.append(bar);

    const details = document.createElement('div');
    details.className = 'progress-details';
    details.innerHTML = `<span>Lần đầu cần mạng, khoảng 9 MB</span><b>${vm.loadingProgress}%</b>`;
    container.append(details);

    content.append(container);

    button('Tiếp tục vào căn chỉnh', 'model-loaded', false, 'button-primary');

    const footer = document.createElement('footer');
    footer.className = 'camera-footer';
    footer.innerHTML = '<span>Công cụ luyện tập · Gặp thật gọi 115</span><span>Video không rời khỏi máy</span>';
    main.append(footer);
  }

  // -------------------------------------------------------------
  // UI-05 & UI-05b: Căn chỉnh camera (Frames 23:2, 24:2)
  // -------------------------------------------------------------
  else if (vm.screen === 'UI-05' || vm.screen === 'UI-05b') {
    const preview = document.createElement('div');
    preview.className = 'camera-preview';
    if (vm.camera.status === 'ready') preview.append(video);
    main.prepend(preview);

    const isLocked = vm.screen === 'UI-05b' || vm.isLocked;

    // Calibration overlay elements
    const overlay = document.createElement('div');
    overlay.className = 'calibration-overlay';
    overlay.innerHTML = poseGuideSvg;

    // Target box for doll
    const targetBox = document.createElement('div');
    targetBox.className = `calibration-target-box ${isLocked ? 'target-locked' : 'target-searching'}`;
    targetBox.setAttribute('aria-label', 'Khung đặt búp bê');

    const dollPlaceholder = document.createElement('div');
    dollPlaceholder.className = 'doll-placeholder';
    targetBox.append(dollPlaceholder);
    overlay.append(targetBox);
    main.append(overlay);

    // Left Calibration Panel
    const panel = document.createElement('div');
    panel.className = 'calibration-panel';

    const h = title('Căn chỉnh', 'h1');
    panel.append(h);

    const checkListUl = document.createElement('ul');
    checkListUl.className = 'calibration-checklist';

    // Item 1: Shoulders
    const liShoulders = document.createElement('li');
    liShoulders.className = 'check-item';
    liShoulders.innerHTML = `
      <span class="dot ${vm.checklist.shoulders ? 'y' : 'n'}">${vm.checklist.shoulders ? '✓' : '!'}</span>
      <span>Thấy vai và nửa người trên</span>
    `;
    checkListUl.append(liShoulders);

    // Item 2: Doll in green frame
    const liDoll = document.createElement('li');
    liDoll.className = 'check-item';
    liDoll.innerHTML = `
      <span class="dot ${vm.checklist.doll ? 'y' : 'n'}">${vm.checklist.doll ? '✓' : '!'}</span>
      <span>Búp bê trong khung xanh</span>
    `;
    checkListUl.append(liDoll);

    // Item 3: Lighting
    const liLighting = document.createElement('li');
    liLighting.className = 'check-item';
    liLighting.innerHTML = `
      <span class="dot ${vm.checklist.lighting ? 'y' : 'n'}">${vm.checklist.lighting ? '✓' : '!'}</span>
      <span>Đủ sáng</span>
    `;
    checkListUl.append(liLighting);
    panel.append(checkListUl);

    // Mock checklist controls for testing/manual toggle
    const mockChecklist = document.createElement('fieldset');
    mockChecklist.className = 'mock-checklist';
    mockChecklist.innerHTML = '<legend>Checklist giả lập — bật/tắt thủ công</legend>';

    const checks: [MockCheckId, string][] = [
      ['shoulders', 'Thấy vai và nửa người trên (giả lập)'],
      ['doll', 'Thấy búp bê (giả lập)'],
      ['lighting', 'Đủ sáng (giả lập)'],
    ];

    for (const [id, labelText] of checks) {
      const row = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.id = `mock-${id}`;
      input.checked = vm.checklist[id];
      input.addEventListener('change', () => onAction({ type: 'mock-check', id, checked: input.checked }));
      row.append(input, document.createTextNode(labelText));
      mockChecklist.append(row);
    }
    panel.append(mockChecklist);

    if (vm.previewBlocked) {
      const retryBtn = createButton('Phát camera preview', () => onAction({ type: 'play-preview' }));
      retryBtn.className = 'button button-secondary';
      panel.append(retryBtn);
    }

    content.append(panel);

    // Top-Right Locked Ring on UI-05b
    if (isLocked) {
      const lockRing = document.createElement('div');
      lockRing.className = 'locked-ring';
      lockRing.innerHTML = 'Giữ<br>nguyên';
      content.append(lockRing);
    }

    // Voice prompt subtitle at bottom
    const subtitle = document.createElement('div');
    subtitle.className = `voice-subtitle ${isLocked ? 'subtitle-locked' : 'subtitle-warning'}`;
    subtitle.textContent = isLocked
      ? '“Giữ nguyên… Đã khóa vị trí búp bê. Đừng dịch máy trong lúc tập.”'
      : '“Lùi máy ra một chút, tôi chưa thấy vai bạn.”';
    content.append(subtitle);

    // Action button to allow test / manual jump
    button(
      isLocked ? 'Đang khóa vị trí (tiếp tục)' : 'Tiếp tục với checklist giả lập',
      'start-countdown',
      !vm.canStartCountdown
    );

    const footer = document.createElement('footer');
    footer.className = 'camera-footer';
    footer.innerHTML = isLocked
      ? '<span>Công cụ luyện tập · Gặp thật gọi 115</span><span>Đủ 3 điều kiện liên tục 2 giây thì tự chuyển</span>'
      : '<span>Công cụ luyện tập · Gặp thật gọi 115</span><span>Video không rời khỏi máy</span>';
    main.append(footer);
  }

  // -------------------------------------------------------------
  // UI-06: Kịch bản và đếm ngược (Frame 25:2)
  // -------------------------------------------------------------
  else if (vm.screen === 'UI-06') {
    const preview = document.createElement('div');
    preview.className = 'camera-preview opacity-60';
    if (vm.camera.status === 'ready') preview.append(video);
    main.prepend(preview);

    const layout = document.createElement('div');
    layout.className = 'countdown-layout';

    const scenario = document.createElement('div');
    scenario.className = 'scenario-intro col';
    scenario.innerHTML = `
      <span class="chip chip-warning scenario-badge">TÌNH HUỐNG</span>
      <h1 id="screen-title" tabindex="-1" class="scenario-prompt">Bé 5 tuổi vừa được kéo lên từ hồ bơi. Bé không phản ứng.</h1>
      <p class="audio-reading-note">Đang đọc to tình huống…</p>
    `;

    const count = document.createElement('div');
    count.className = 'countdown-ring';
    count.setAttribute('aria-label', 'Số đếm ngược');
    count.textContent = String(vm.countdown.value);

    layout.append(scenario, count);
    content.append(layout);

    const status = paragraph(
      vm.countdown.completed
        ? 'Đếm ngược hoàn tất. Batch 1 dừng tại đây; chưa bắt đầu phiên tập. Camera đã dừng.'
        : 'Đang đếm ngược giao diện: 3–2–1. Chưa bắt đầu phiên tập.'
    );
    status.setAttribute('role', 'status');
    status.className = 'countdown-status';

    const footer = document.createElement('footer');
    footer.className = 'camera-footer';
    footer.innerHTML = '<span>Công cụ luyện tập · Gặp thật gọi 115</span><span>Bắt đầu sau đếm ngược</span>';
    main.append(footer);
  }

  main.append(content);
  main.append(actions);
  return main;
}
