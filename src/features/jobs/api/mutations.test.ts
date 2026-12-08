import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query';
import { mount } from '@vue/test-utils';
import { expect, it, vi } from 'vitest';
import { defineComponent, h } from 'vue';

import { jobFixture } from '../../../../tests/mocks/fixtures/jobs';
import { useSuggestJobMutation } from './mutations';

it('JD建议等待超过普通请求期限的模型响应且不自动重复提交', async () => {
  vi.useFakeTimers();
  vi.spyOn(AbortSignal, 'timeout').mockImplementation((milliseconds) => {
    const controller = new AbortController();
    setTimeout(() => controller.abort(), milliseconds);
    return controller.signal;
  });
  const fetcher = vi.fn<typeof fetch>().mockImplementation(
    (_input, options) =>
      new Promise((resolve, reject) => {
        options?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
        setTimeout(
          () =>
            resolve(
              Response.json({
                schemaVersion: 1,
                jobVersionId: jobFixture.id,
                inputHash: 'a'.repeat(64),
                promptVersion: 'jd-extract-v2',
                modelConfigVersion: 'synthetic-v1',
                suggestions: { requirements: [] },
                attempts: 1,
                usage: null,
              }),
            ),
          20000,
        );
      }),
  );
  vi.stubGlobal('fetch', fetcher);
  const client = new QueryClient();
  const wrapper = mount(
    defineComponent({
      setup() {
        const mutation = useSuggestJobMutation();
        return () =>
          h(
            'button',
            { onClick: () => mutation.mutate(jobFixture) },
            mutation.isSuccess.value ? '完成' : '请求',
          );
      },
    }),
    { global: { plugins: [[VueQueryPlugin, { queryClient: client }]] } },
  );
  try {
    await wrapper.get('button').trigger('click');
    await vi.advanceTimersByTimeAsync(21000);
    expect(wrapper.text()).toBe('完成');
    expect(fetcher).toHaveBeenCalledTimes(1);
  } finally {
    wrapper.unmount();
    client.clear();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  }
});
