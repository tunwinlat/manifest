import { createResource, createSignal, For, Show, type Component } from 'solid-js';
import {
  GODMODE_MODES,
  GODMODE_LABELS,
  GODMODE_DESCRIPTIONS,
  type GodmodeConfig,
} from 'manifest-shared';
import { getGodmode, updateGodmode } from '../services/api/godmode.js';
import { toast } from '../services/toast-store.js';

const SettingsGodmodeSection: Component<{ agentName: () => string }> = (props) => {
  const [plan, { mutate, refetch }] = createResource(() => props.agentName(), getGodmode);
  const [saving, setSaving] = createSignal(false);
  const config = (): GodmodeConfig =>
    (!plan.error ? plan()?.config : undefined) ?? { enabled: false, mode: 'classic' };
  const busy = () => saving() || plan.loading || Boolean(plan.error);

  const save = async (patch: Partial<GodmodeConfig>) => {
    if (busy()) return;
    const name = props.agentName();
    setSaving(true);
    try {
      const next = await updateGodmode(name, { ...config(), ...patch });
      if (name === props.agentName()) {
        mutate(next);
        toast.success('GODMOD3 settings saved');
      }
    } catch {
      /* fetchMutate displays the backend error. */
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <h2 class="settings-section__title">GODMOD3</h2>
      <div class="settings-card">
        <div class="settings-card__row">
          <div class="settings-card__label">
            <span class="settings-card__label-title">Enable GODMOD3</span>
            <span class="settings-card__label-desc">
              Automatically route this harness through models from its enabled subscriptions. The
              model pool follows subscription changes. Each model call uses subscription quota.
            </span>
          </div>
          <div class="settings-card__control settings-card__control--end">
            <button
              type="button"
              role="switch"
              aria-checked={config().enabled}
              aria-label="Enable GODMOD3"
              class="settings-switch"
              classList={{ 'settings-switch--on': config().enabled }}
              disabled={busy()}
              onClick={() => void save({ enabled: !config().enabled })}
            >
              <span class="settings-switch__track">
                <span class="settings-switch__thumb" />
              </span>
            </button>
          </div>
        </div>
        <div class="settings-card__row">
          <div class="settings-card__label">
            <label for="godmode-mode" class="settings-card__label-title">
              Harness mode
            </label>
            <span class="settings-card__label-desc">{GODMODE_DESCRIPTIONS[config().mode]}</span>
          </div>
          <div class="settings-card__control">
            <select
              id="godmode-mode"
              class="settings-card__input"
              value={config().mode}
              disabled={busy()}
              onChange={(e) => void save({ mode: e.currentTarget.value as GodmodeConfig['mode'] })}
            >
              <For each={GODMODE_MODES}>
                {(mode) => <option value={mode}>{GODMODE_LABELS[mode]}</option>}
              </For>
            </select>
          </div>
        </div>
        <Show when={plan.error}>
          <div class="settings-card__footer" role="alert">
            Could not load GODMOD3 settings.{' '}
            <button class="btn btn--ghost btn--sm" onClick={() => void refetch()}>
              Retry
            </button>
          </div>
        </Show>
        <Show when={config().enabled && !plan.error}>
          <div class="settings-card__footer" aria-live="polite" style="display: block;">
            <Show
              when={(plan()?.routes.length ?? 0) > 0}
              fallback={
                <p>
                  Add a subscription in this harness’s Providers tab to start routing. Connections
                  with exhausted quota are skipped.
                </p>
              }
            >
              <p style="margin-top: 0;">
                {plan()?.routes.length} models available for {GODMODE_LABELS[config().mode]}.
                GODMOD3 takes precedence over manual routing while enabled.
              </p>
              <ul>
                <For each={plan()?.routes}>
                  {(route) => (
                    <li>
                      {route.model} · {route.provider} · {route.keyLabel}
                    </li>
                  )}
                </For>
              </ul>
              <p style="margin-bottom: 0;">
                Responses are buffered during selection. Consortium returns a single model’s tool
                calls directly.
              </p>
            </Show>
          </div>
        </Show>
      </div>
    </>
  );
};

export default SettingsGodmodeSection;
