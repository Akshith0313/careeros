import { useEffect, useRef, useState } from "react";
import { integrations } from "./public-data";
import {
  semanticRequest,
  workerMessage,
  type Ranked,
  type SemanticRequest,
} from "./semantic-core";

let worker: Worker | undefined;
let active = false;
const fallback =
  "Local model unavailable. Curated guidance is still available.";
export function requestRanking(
  input: SemanticRequest,
  signal: AbortSignal,
  onProgress: (percent: number) => void,
): Promise<Ranked[]> {
  const data = semanticRequest.parse(input);
  if (
    new Set(data.documents.map((item) => item.id)).size !==
    data.documents.length
  )
    return Promise.reject(new Error("Guidance identifiers must be unique."));
  if (active)
    return Promise.reject(new Error("Local matching is already running."));
  if (signal.aborted) return Promise.reject(signal.reason);
  const current = (worker ??= new Worker(
    new URL("./semantic.worker.ts", import.meta.url),
    { type: "module", name: "nextward-semantic" },
  ));
  active = true;
  return new Promise((resolve, reject) => {
    const timeout = window.setTimeout(
      () => fail(new Error("Local matching timed out.")),
      120_000,
    );
    function cleanup() {
      window.clearTimeout(timeout);
      current.removeEventListener("message", onMessage);
      current.removeEventListener("error", onError);
      signal.removeEventListener("abort", cancel);
      active = false;
    }
    function fail(error: unknown) {
      cleanup();
      current.terminate();
      worker = undefined;
      reject(error);
    }
    function cancel() {
      fail(signal.reason);
    }
    function onError(event: ErrorEvent) {
      event.preventDefault();
      fail(new Error("Model execution failed."));
    }
    function onMessage(event: MessageEvent<unknown>) {
      const output = workerMessage.safeParse(event.data);
      if (!output.success || output.data.type === "error") {
        fail(new Error("Model response unavailable."));
        return;
      }
      if (output.data.type === "progress") {
        onProgress(output.data.percent);
        return;
      }
      const allowed = new Set(data.documents.map((item) => item.id));
      if (
        output.data.ranked.length !== allowed.size ||
        output.data.ranked.some((item) => !allowed.delete(item.id))
      ) {
        fail(new Error("Unexpected model response."));
        return;
      }
      cleanup();
      resolve(output.data.ranked);
    }
    current.addEventListener("message", onMessage);
    current.addEventListener("error", onError);
    signal.addEventListener("abort", cancel, { once: true });
    try {
      current.postMessage(data);
    } catch (error) {
      fail(error);
    }
  });
}

export function useSemantic() {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  function cancel() {
    controller.current?.abort();
  }
  async function rank(query: string, documents: SemanticRequest["documents"]) {
    if (controller.current && !controller.current.signal.aborted) return null;
    const request = new AbortController();
    controller.current = request;
    setMessage("Loading the local semantic model…");
    setLoading(true);
    try {
      const result = await requestRanking(
        { query: query.slice(0, 1400), documents },
        request.signal,
        (percent) =>
          setMessage("Downloading local model · " + Math.round(percent) + "%"),
      );
      if (request.signal.aborted || controller.current !== request) return null;
      setMessage("Matched using the local semantic model.");
      integrations.set("semantic", true);
      return result;
    } catch {
      if (!request.signal.aborted) {
        setMessage(fallback);
        integrations.set("semantic", false, fallback);
      }
      return null;
    } finally {
      if (controller.current === request) {
        controller.current = null;
        if (!request.signal.aborted) setLoading(false);
      }
    }
  }
  return {
    rank,
    message,
    loading,
    cancel: () => {
      cancel();
      setLoading(false);
      setMessage("Local matching canceled. Curated guidance is available.");
    },
  };
}
