import { POST as create } from '@/app/api/payments/paypal/create-order/route';
import { POST as capture } from '@/app/api/payments/paypal/capture-order/route';

it.each([create, capture])('retires legacy BizFlow checkout without contacting PayPal', async handler => {
  const original = globalThis.Response;
  const originalFetch = globalThis.fetch;
  globalThis.Response = { json: (body: unknown, init: ResponseInit) => ({ body, ...init }) } as unknown as typeof Response;
  globalThis.fetch = jest.fn();
  try {
    expect(await handler()).toMatchObject({ status: 410 });
    expect(globalThis.fetch).not.toHaveBeenCalled();
  } finally {
    globalThis.Response = original;
    globalThis.fetch = originalFetch;
  }
});
