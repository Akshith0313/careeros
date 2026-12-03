import {
  env,
  pipeline,
  type FeatureExtractionPipeline,
} from "@huggingface/transformers";
import onnxGlue from "onnxruntime-web/ort-wasm-simd-threaded.asyncify.mjs?url";
import onnxWasm from "onnxruntime-web/ort-wasm-simd-threaded.asyncify.wasm?url";
import { rankVectors, semanticRequest } from "./semantic-core";

env.allowLocalModels = false;
// Load the same-origin runtime directly so it can run under the worker's script policy.
env.useWasmCache = false;
if (env.backends.onnx.wasm) {
  env.backends.onnx.wasm.numThreads = 1;
  env.backends.onnx.wasm.wasmPaths = {
    mjs: new URL(onnxGlue, self.location.href).href,
    wasm: new URL(onnxWasm, self.location.href).href,
  };
}

let model: FeatureExtractionPipeline | undefined;
const cache = new Map<string, number[]>();
const scope = self as unknown as DedicatedWorkerGlobalScope;

scope.addEventListener("message", async (event: MessageEvent<unknown>) => {
  const parsed = semanticRequest.safeParse(event.data);
  if (!parsed.success) {
    scope.postMessage({ type: "error" });
    return;
  }
  const { query, documents } = parsed.data;
  try {
    model ??= await pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2", {
      revision: "751bff37182d3f1213fa05d7196b954e230abad9",
      dtype: "q8",
      device: "wasm",
      progress_callback: (event) => {
        if (event.status === "progress" && event.file.endsWith(".onnx"))
          scope.postMessage({
            type: "progress",
            percent: Math.max(0, Math.min(100, event.progress)),
          });
      },
    });
    const missing = [...new Set(documents.map((item) => item.text))].filter(
      (text) => !cache.has(text),
    );
    const response = await model([query, ...missing], {
      pooling: "mean",
      normalize: true,
    });
    const [queryVector, ...vectors] = response.tolist() as number[][];
    if (!queryVector || vectors.length !== missing.length)
      throw new Error("Unexpected model output.");
    if (cache.size + missing.length > 120) {
      const required = new Set(documents.map((item) => item.text));
      for (const key of cache.keys()) if (!required.has(key)) cache.delete(key);
    }
    missing.forEach((text, index) => {
      const vector = vectors[index];
      if (vector) cache.set(text, vector);
    });
    const ranked = rankVectors(
      queryVector,
      documents.map((item) => ({
        id: item.id,
        vector: cache.get(item.text) ?? [],
      })),
    );
    scope.postMessage({ type: "result", ranked });
  } catch {
    scope.postMessage({ type: "error" });
  }
});
