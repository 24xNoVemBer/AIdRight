export function createSafetyCallout(variant: 'full' | 'compact' | 'footer' = 'full'): HTMLElement {
  const callout = document.createElement(variant === 'full' ? 'aside' : 'footer');
  callout.className = variant === 'full' ? 'safety-callout' : variant === 'footer' ? 'screen-footer' : 'compact-safety';
  callout.setAttribute('role', 'note');
  callout.setAttribute('aria-label', 'Lưu ý an toàn');

  if (variant === 'full') {
    callout.innerHTML = `
      <p><strong>Đây là công cụ luyện tập.</strong> Không dùng trong lúc cấp cứu thật
      và không thay chứng chỉ sơ cứu. Gặp nạn nhân thật: gọi <strong>115</strong> ngay.</p>
    `;
  } else if (variant === 'footer') {
    callout.innerHTML = `
      <span>Công cụ luyện tập · Gặp thật gọi <strong>115</strong></span>
    `;
  } else {
    callout.innerHTML = `
      <p>Công cụ luyện tập · Gặp thật gọi <strong>115</strong></p>
    `;
  }
  return callout;
}
