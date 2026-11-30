import React from 'react';
import { expect, it, vi } from 'vitest';
const m = vi.hoisted(() => ({ render: vi.fn(), createRoot: vi.fn() }));
vi.mock('react-dom/client', () => ({ default: { createRoot: m.createRoot } }));
vi.mock('../App.jsx', () => ({ default: () => <p>Aplicación</p> }));
it('monta la aplicación en root dentro de StrictMode', async () => {
  const root = document.createElement('div'); root.id = 'root'; document.body.append(root);
  m.createRoot.mockReturnValue({ render: m.render });
  await import('../main.jsx');
  expect(m.createRoot).toHaveBeenCalledExactlyOnceWith(root);
  expect(m.render).toHaveBeenCalledTimes(1);
  expect(m.render.mock.calls[0][0].type).toBe(React.StrictMode);
  expect(m.render.mock.calls[0][0].props.children).toBeTruthy();
  root.remove();
});
