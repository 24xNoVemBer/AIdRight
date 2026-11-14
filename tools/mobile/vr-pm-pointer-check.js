async page => {
  const evidence = { scope: 'Independent browser-tool pilot on immutable VR07-r2 export, not current product acceptance', cases: [] };
  for (const item of [{ width: 390, height: 844, scale: 1 }, { width: 320, height: 740, scale: 1 }, { width: 320, height: 740, scale: 1.3 }]) {
    await page.setViewportSize({ width: item.width, height: item.height });
    const response = await page.goto('http://127.0.0.1:19007/');
    if (response.status() !== 200) throw new Error('QA export unavailable');
    await page.evaluate(() => {
      if (!navigator.mediaDevices) throw new Error('No browser media test surface');
      navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('QA denied fixture', 'NotAllowedError'); };
    });
    await page.getByRole('button', { name: /Bắt đầu/i }).click();
    await page.getByRole('button', { name: 'Cho phép camera', exact: true }).click();
    await page.getByText('Chưa có quyền camera', { exact: true }).waitFor();
    const growth = await page.evaluate(factor => {
      const rows = [];
      if (factor === 1) return rows;
      for (const el of document.querySelectorAll('div, span')) {
        if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
        const style = getComputedStyle(el);
        const before = parseFloat(style.fontSize);
        const line = parseFloat(style.lineHeight);
        if (!(before > 0)) continue;
        el.style.fontSize = `${before * factor}px`;
        if (Number.isFinite(line)) el.style.lineHeight = `${line * factor}px`;
        rows.push({ text: el.textContent.slice(0, 70), before, after: parseFloat(getComputedStyle(el).fontSize) });
      }
      return rows;
    }, item.scale);
    if (item.scale > 1 && (!growth.length || growth.some(r => r.after / r.before < 1.29))) throw new Error('Text stress was not applied');
    const target = page.getByRole('button', { name: 'Demo không cần camera', exact: true });
    const beforeRect = await target.boundingBox();
    await target.scrollIntoViewIfNeeded();
    const geometry = await target.evaluate(el => {
      const rect = el.getBoundingClientRect();
      const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
      const hit = document.elementFromPoint(x, y);
      const ancestors = [];
      let parent = el.parentElement;
      while (parent) {
        const style = getComputedStyle(parent), r = parent.getBoundingClientRect();
        if (/(auto|scroll|hidden|clip)/.test(`${style.overflowX} ${style.overflowY}`)) ancestors.push({ top: r.top, bottom: r.bottom, scrollTop: parent.scrollTop, height: parent.clientHeight, scrollHeight: parent.scrollHeight });
        parent = parent.parentElement;
      }
      return { rect: rect.toJSON(), x, y, hit: el === hit || el.contains(hit), viewport: { width: innerWidth, height: innerHeight }, ancestors };
    });
    if (!geometry.hit || geometry.rect.top < 0 || geometry.rect.bottom > item.height || geometry.rect.width < 44 || geometry.rect.height < 44) throw new Error('Denied action fails visible hit/target bounds');
    await page.evaluate(() => {
      window.__qaPointerEvents = [];
      for (const type of ['pointerdown', 'pointerup', 'click']) document.addEventListener(type, event => {
        const button = event.target.closest('[role=button],button');
        window.__qaPointerEvents.push({ type, trusted: event.isTrusted, x: event.clientX, y: event.clientY, button: button?.textContent.trim() || null });
      }, { capture: true });
    });
    const suffix = `${item.width}x${item.height}-${item.scale}`;
    await page.screenshot({ path: `docs/mobile/evidence/visual-recovery/vr07-pm-pointer/denied-${suffix}.png`, fullPage: true });
    await target.click();
    await page.getByText('Hôm nay tập tình huống nào?', { exact: true }).waitFor();
    const events = await page.evaluate(() => window.__qaPointerEvents);
    if (!events.some(e => e.type === 'pointerdown' && e.trusted && e.button === 'Demo không cần camera') ||
        !events.some(e => e.type === 'click' && e.trusted && e.button === 'Demo không cần camera')) throw new Error('Missing actual trusted target events');
    await page.screenshot({ path: `docs/mobile/evidence/visual-recovery/vr07-pm-pointer/selection-${suffix}.png`, fullPage: true });
    evidence.cases.push({ ...item, beforeRect, geometry, growth, events, destination: 'UI-03 scenario selection', method: 'Playwright locator.click; no force, DOM click, coordinate compensation or permission grant', passed: true });
  }
  return evidence;
}
