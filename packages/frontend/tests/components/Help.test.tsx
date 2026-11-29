import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@solidjs/testing-library";

vi.mock("@solidjs/router", () => ({
  A: (props: Record<string, unknown>) => {
    const { href, class: className, children, ...rest } = props;
    return <a href={href as string} class={className as string} {...rest}>{children}</a>;
  },
}));

vi.mock("@solidjs/meta", () => ({
  Title: (props: Record<string, unknown>) => <title>{props.children}</title>,
  Meta: () => null,
}));

import Help from "../../src/pages/Help";

describe('Help', () => {
  it('directs account questions to the administrator and issues to this repository', () => {
    const { container } = render(() => <Help />);
    expect(container.textContent).toContain('instance administrator');
    expect(container.querySelector('a[href="https://github.com/tunwinlat/manifest/issues"]')).not.toBeNull();
  });
});
