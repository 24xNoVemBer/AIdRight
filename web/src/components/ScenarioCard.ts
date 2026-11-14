import { createButton } from './Button';

export interface ScenarioCardOptions {
  title: string;
  badge: string;
  badgeType?: 'primary' | 'warn' | 'soon';
  description?: string;
  detail?: string;
  onSelect?: () => void;
}

export function createScenarioCard(options: {
  title: string;
  badge: string;
  badgeType?: 'primary' | 'warn' | 'soon';
  description?: string;
  detail?: string;
  onSelect?: () => void;
}): HTMLButtonElement {
  const card = createButton(options.title, options.onSelect ?? (() => {}));
  const isPrimary = Boolean(options.onSelect);
  card.className = `button scenario-card${isPrimary ? ' scenario-card-primary' : ''}`;
  card.disabled = !options.onSelect;
  card.setAttribute('aria-label', options.title);

  const header = document.createElement('div');
  header.className = 'scenario-card-heading';

  const title = document.createElement('h2');
  title.className = 'scenario-card-title';
  title.textContent = options.title;

  const badge = document.createElement('span');
  badge.className = `chip ${
    isPrimary
      ? 'chip-primary'
      : options.badgeType === 'warn' || options.badge === 'Bản demo'
      ? 'chip-warning'
      : 'chip-soon'
  }`;
  badge.textContent = options.badge;

  header.append(title, badge);
  card.replaceChildren(header);

  if (options.description) {
    const desc = document.createElement('p');
    desc.className = 'scenario-card-desc';
    desc.textContent = options.description;
    card.append(desc);
  }

  if (options.detail) {
    const detail = document.createElement('div');
    detail.className = 'scenario-card-detail';
    detail.textContent = options.detail;
    card.append(detail);
  }

  return card;
}
