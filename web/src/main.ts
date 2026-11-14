import { mountApp } from './app';
import './styles/tokens.css';
import './styles/base.css';
import './styles/screens.css';

const root = document.querySelector<HTMLElement>('#app');
if (!root) throw new Error('Không tìm thấy vùng hiển thị ứng dụng.');

const dispose = mountApp(root);
if (import.meta.hot) import.meta.hot.dispose(dispose);
