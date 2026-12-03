import { afterEach, beforeEach, expect, test, vi } from "vitest";

const model = vi.hoisted(() => ({
  pipeline: vi.fn(),
  embed: vi.fn(),
  env: {
    allowLocalModels: true,
    useWasmCache: true,
    backends: { onnx: { wasm: {} } },
  },
}));
vi.mock("@huggingface/transformers", () => ({
  env: model.env,
  pipeline: model.pipeline,
}));

class TestScope extends EventTarget {
  location = new URL("https://nextward.example/assets/semantic.js");
  postMessage = vi.fn();
  request(data: unknown) {
    this.dispatchEvent(new MessageEvent("message", { data }));
  }
}

let scope: TestScope;
const query = "build websites";
const documents = [
  { id: "web", text: "design a web application" },
  { id: "data", text: "summarize a dataset" },
];

beforeEach(async () => {
  vi.resetModules();
  vi.resetAllMocks();
  scope = new TestScope();
  vi.stubGlobal("self", scope);
  model.pipeline.mockResolvedValue(model.embed);
  await import("../src/services/semantic.worker");
});

afterEach(() => vi.unstubAllGlobals());

test("worker validates requests before it downloads the model", () => {
  scope.request({ query: "", documents });
  expect(scope.postMessage).toHaveBeenCalledWith({ type: "error" });
  expect(model.pipeline).not.toHaveBeenCalled();
});

test("worker ranks mock embeddings and reuses document vectors on the next query", async () => {
  model.embed.mockResolvedValueOnce({
    tolist: () => [
      [1, 0],
      [1, 0],
      [0, 1],
    ],
  });
  scope.request({ query, documents });
  await vi.waitFor(() =>
    expect(scope.postMessage).toHaveBeenCalledWith({
      type: "result",
      ranked: [
        { id: "web", score: 1 },
        { id: "data", score: 0 },
      ],
    }),
  );
  expect(model.embed).toHaveBeenCalledWith(
    [query, ...documents.map(({ text }) => text)],
    { pooling: "mean", normalize: true },
  );

  model.embed.mockResolvedValueOnce({ tolist: () => [[0, 1]] });
  scope.request({ query: "explore data", documents });
  await vi.waitFor(() =>
    expect(scope.postMessage).toHaveBeenCalledWith({
      type: "result",
      ranked: [
        { id: "data", score: 1 },
        { id: "web", score: 0 },
      ],
    }),
  );
  expect(model.pipeline).toHaveBeenCalledOnce();
  expect(model.embed).toHaveBeenLastCalledWith(["explore data"], {
    pooling: "mean",
    normalize: true,
  });
});

test("worker recovers when model initialization fails", async () => {
  model.pipeline.mockRejectedValueOnce(new Error("offline"));
  scope.request({ query, documents });
  await vi.waitFor(() =>
    expect(scope.postMessage).toHaveBeenCalledWith({ type: "error" }),
  );

  model.embed.mockResolvedValueOnce({
    tolist: () => [
      [1, 0],
      [1, 0],
      [0, 1],
    ],
  });
  scope.request({ query, documents });
  await vi.waitFor(() =>
    expect(scope.postMessage).toHaveBeenLastCalledWith({
      type: "result",
      ranked: expect.any(Array),
    }),
  );
  expect(model.pipeline).toHaveBeenCalledTimes(2);
});
