import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

class TestWorker extends EventTarget {
  static instances: TestWorker[] = [];
  postMessage = vi.fn();
  terminate = vi.fn();

  constructor() {
    super();
    TestWorker.instances.push(this);
  }

  publish(data: unknown) {
    this.dispatchEvent(new MessageEvent("message", { data }));
  }
}

const request = {
  query: "create an accessible website",
  documents: [{ id: "web", text: "Design and build a website" }],
};
const result = { type: "result", ranked: [{ id: "web", score: 0.9 }] };

beforeEach(() => {
  vi.resetModules();
  TestWorker.instances = [];
  vi.stubGlobal("Worker", TestWorker);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("loads the worker on demand, forwards progress and reuses it for completed rankings", async () => {
  const { requestRanking } = await import("../src/services/semantic");
  expect(TestWorker.instances).toHaveLength(0);
  const progress = vi.fn();
  const signal = new AbortController().signal;

  const first = requestRanking(request, signal, progress);
  const [worker] = TestWorker.instances;
  expect(worker?.postMessage).toHaveBeenCalledWith(request);
  worker?.publish({ type: "progress", percent: 37 });
  expect(progress).toHaveBeenCalledWith(37);
  worker?.publish(result);
  await expect(first).resolves.toEqual(result.ranked);

  const second = requestRanking(request, signal, progress);
  expect(TestWorker.instances).toHaveLength(1);
  worker?.publish(result);
  await expect(second).resolves.toEqual(result.ranked);
});

test("a canceled ranking releases the worker and ignores late replies", async () => {
  const { requestRanking } = await import("../src/services/semantic");
  const controller = new AbortController();
  const active = requestRanking(request, controller.signal, vi.fn());
  const rejection = expect(active).rejects.toHaveProperty("name", "AbortError");
  await expect(
    requestRanking(request, new AbortController().signal, vi.fn()),
  ).rejects.toThrow("already running");

  controller.abort();
  await rejection;
  expect(TestWorker.instances[0]?.terminate).toHaveBeenCalledOnce();
  const next = requestRanking(request, new AbortController().signal, vi.fn());
  TestWorker.instances[0]?.publish({ type: "error" });
  TestWorker.instances[1]?.publish(result);
  await expect(next).resolves.toEqual(result.ranked);
});

test.each([
  { type: "progress", percent: 101 },
  { type: "result", ranked: [{ id: "invented", score: 1 }] },
  { type: "error" },
])(
  "rejects unusable worker messages and terminates the worker (%j)",
  async (payload) => {
    const { requestRanking } = await import("../src/services/semantic");
    const active = requestRanking(
      request,
      new AbortController().signal,
      vi.fn(),
    );
    const rejection = expect(active).rejects.toThrow(
      /Model response|Unexpected model/,
    );
    TestWorker.instances[0]?.publish(payload);
    await rejection;
    expect(TestWorker.instances[0]?.terminate).toHaveBeenCalledOnce();
  },
);

test("rejects duplicate document identifiers without creating a worker", async () => {
  const { requestRanking } = await import("../src/services/semantic");
  await expect(
    requestRanking(
      { ...request, documents: [...request.documents, ...request.documents] },
      new AbortController().signal,
      vi.fn(),
    ),
  ).rejects.toThrow("unique");
  expect(TestWorker.instances).toHaveLength(0);
});

test("times out a stalled worker and releases it", async () => {
  const { requestRanking } = await import("../src/services/semantic");
  vi.useFakeTimers();
  const active = requestRanking(request, new AbortController().signal, vi.fn());
  const rejection = expect(active).rejects.toThrow("timed out");
  await vi.advanceTimersByTimeAsync(120_000);
  await rejection;
  expect(TestWorker.instances[0]?.terminate).toHaveBeenCalledOnce();
});

test("a cancellation before the result is applied keeps the cancellation state", async () => {
  const { useSemantic } = await import("../src/services/semantic");
  const { result: hook } = renderHook(useSemantic);
  await act(async () => {
    const pending = hook.current.rank(request.query, request.documents);
    TestWorker.instances[0]?.publish(result);
    hook.current.cancel();
    await expect(pending).resolves.toBeNull();
  });
  expect(hook.current.loading).toBe(false);
  expect(hook.current.message).toContain("canceled");
});

test("hook announces fallback when the worker cannot complete and aborts on unmount", async () => {
  const { useSemantic } = await import("../src/services/semantic");
  const { result: hook, unmount } = renderHook(useSemantic);
  await act(async () => {
    const pending = hook.current.rank(request.query, request.documents);
    TestWorker.instances[0]?.dispatchEvent(
      new ErrorEvent("error", { message: "worker failed" }),
    );
    await expect(pending).resolves.toBeNull();
  });
  expect(hook.current.message).toContain("Local model unavailable");
  let pending: Promise<unknown> | undefined;
  act(() => {
    pending = hook.current.rank(request.query, request.documents);
  });
  unmount();
  await expect(pending).resolves.toBeNull();
  expect(TestWorker.instances[1]?.terminate).toHaveBeenCalledOnce();
});
