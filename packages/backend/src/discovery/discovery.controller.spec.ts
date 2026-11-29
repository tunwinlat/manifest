import { DiscoveryController } from './discovery.controller';

it('lets older dashboards finish onboarding without submitting a survey', () => {
  const controller = new DiscoveryController();
  expect(controller.status()).toEqual({ required: false });
  expect(controller.complete()).toEqual({ ok: true });
});
