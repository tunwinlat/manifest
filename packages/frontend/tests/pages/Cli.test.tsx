import { describe, it, expect, vi } from 'vitest';
import { render } from '@solidjs/testing-library';

vi.mock('@solidjs/meta', () => ({
  Title: (props: { children?: unknown }) => <title>{String(props.children ?? '')}</title>,
  Meta: () => null,
}));

import Cli from '../../src/pages/integrations/Cli';

it('installs the local CLI and pins login to the current dashboard', () => {
  const { container } = render(() => <Cli />);
  expect(container.textContent).toContain('npm link ./packages/cli');
  expect(container.textContent).toContain(`mnfst login --url ${window.location.origin}`);
});
