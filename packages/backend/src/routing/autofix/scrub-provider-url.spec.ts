import { scrubProviderUrl } from './scrub-provider-url';

describe('scrubProviderUrl', () => {
  it('keeps routing query parameters but removes credentials', () => {
    expect(scrubProviderUrl('https://provider.test/generate?alt=sse&key=secret-value')).toBe(
      'https://provider.test/generate?alt=sse&key=%5BREDACTED%5D',
    );
  });

  it('scrubs secrets even when the provider URL is malformed', () => {
    expect(scrubProviderUrl('not-a-url sk-ant-abcdefghijklmno')).toBe('not-a-url [REDACTED]');
  });
});
