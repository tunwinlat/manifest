import { cleanup, fireEvent, render, waitFor } from '@solidjs/testing-library';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const getGodmode = vi.fn();
const updateGodmode = vi.fn();
vi.mock('../../src/services/api/godmode.js', () => ({
  getGodmode: (...args: unknown[]) => getGodmode(...args),
  updateGodmode: (...args: unknown[]) => updateGodmode(...args),
}));
vi.mock('../../src/services/toast-store.js', () => ({ toast: { success: vi.fn() } }));
import SettingsGodmodeSection from '../../src/pages/SettingsGodmodeSection';

describe('harness GODMOD3 settings', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    getGodmode.mockResolvedValue({ config: { enabled: false, mode: 'classic' }, routes: [] });
  });
  afterEach(cleanup);

  it('enables the harness and displays its automatic model pool', async () => {
    updateGodmode.mockResolvedValue({
      config: { enabled: true, mode: 'classic' },
      routes: [{ provider: 'openai', model: 'gpt', authType: 'subscription', keyLabel: 'Work' }],
    });
    const view = render(() => <SettingsGodmodeSection agentName={() => 'demo'} />);
    const toggle = view.getByRole('switch');
    await waitFor(() => expect(toggle.hasAttribute('disabled')).toBe(false));
    fireEvent.click(toggle);
    expect(updateGodmode).toHaveBeenCalledWith('demo', { enabled: true, mode: 'classic' });
    await waitFor(() => expect(view.container.textContent).toContain('gpt · openai · Work'));
    expect(toggle.getAttribute('aria-checked')).toBe('true');
  });

  it('persists the selected mode for this harness', async () => {
    updateGodmode.mockResolvedValue({ config: { enabled: false, mode: 'consortium' }, routes: [] });
    const view = render(() => <SettingsGodmodeSection agentName={() => 'demo'} />);
    const select = view.getByRole('combobox');
    await waitFor(() => expect(select.hasAttribute('disabled')).toBe(false));
    fireEvent.change(select, { target: { value: 'consortium' } });
    expect(updateGodmode).toHaveBeenCalledWith('demo', { enabled: false, mode: 'consortium' });
    await waitFor(() => expect(view.container.textContent).toContain('synthesize'));
  });

  it('shows an actionable empty pool message', async () => {
    getGodmode.mockResolvedValue({ config: { enabled: true, mode: 'classic' }, routes: [] });
    const view = render(() => <SettingsGodmodeSection agentName={() => 'demo'} />);
    await waitFor(() => expect(view.container.textContent).toContain('Add a subscription'));
  });

  it('keeps controls disabled after a load error and offers retry', async () => {
    getGodmode.mockRejectedValue(new Error('offline'));
    const view = render(() => <SettingsGodmodeSection agentName={() => 'demo'} />);
    await waitFor(() => expect(view.getByRole('alert')).toBeTruthy());
    expect(view.getByRole('switch').hasAttribute('disabled')).toBe(true);
    getGodmode.mockResolvedValue({ config: { enabled: true, mode: 'classic' }, routes: [] });
    fireEvent.click(view.getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(view.getByRole('switch').getAttribute('aria-checked')).toBe('true'));
  });
});
