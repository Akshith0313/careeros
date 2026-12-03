import { z } from "zod";
import { careerIds, careers, type CareerId } from "../domain/catalog";
import { safeUrl } from "../domain/model";

export const services = {
  github: {
    name: "GitHub",
    purpose: "Inspect public project repositories",
    mode: "Public API",
    fallback: "Attach and describe evidence manually.",
  },
  esco: {
    name: "European Commission ESCO",
    purpose: "Look up published occupation classifications",
    mode: "Public API",
    fallback: "Use NEXTWARD's curated career guides.",
  },
  codeforces: {
    name: "Codeforces",
    purpose: "Show upcoming public programming contests",
    mode: "Public API",
    fallback: "Explore the fictional Opportunity Radar.",
  },
  jobicy: {
    name: "Jobicy",
    purpose: "Browse public remote roles by published region",
    mode: "Public API",
    fallback: "Use demo roles or browse the official Indian career portals.",
  },
  semantic: {
    name: "MiniLM semantic model",
    purpose: "Compare meaning in career interests, skills, and NEXT questions",
    mode: "Local browser inference",
    fallback: "Use rules and curated career guidance.",
  },
} as const;
export type ServiceId = keyof typeof services;
type ServiceState = {
  connection: "Not checked" | "Available" | "Unavailable";
  lastSuccess?: number;
  detail?: string;
};
type Source = "Live API" | "Cached API";
export type RemoteResult<T> =
  { ok: true; data: T; source: Source } | { ok: false; message: string };
const serviceIds = Object.keys(services) as ServiceId[];
let status = Object.fromEntries(
  serviceIds.map((id) => [id, { connection: "Not checked" }]),
) as Record<ServiceId, ServiceState>;
const listeners = new Set<() => void>();
export const integrations = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  snapshot() {
    return status;
  },
  set(id: ServiceId, ok: boolean, detail?: string) {
    status = {
      ...status,
      [id]: {
        connection: ok ? "Available" : "Unavailable",
        lastSuccess: ok ? Date.now() : status[id].lastSuccess,
        detail,
      },
    };
    listeners.forEach((listener) => listener());
  },
};

const origins = {
  github: "https://api.github.com",
  esco: "https://ec.europa.eu",
  codeforces: "https://codeforces.com",
  jobicy: "https://jobicy.com",
} as const;
type ApiId = keyof typeof origins;
const maxBytes = 2_000_000;
const maxCacheEntries = 30;

function retryAt(headers: Headers, now: number) {
  const retry = headers.get("retry-after");
  const delay = retry && /^\d+$/.test(retry) ? Number(retry) * 1000 : NaN;
  const retryDate = retry ? Date.parse(retry) : NaN;
  const reset = Number(headers.get("x-ratelimit-reset")) * 1000;
  const providerTime = Math.max(
    Number.isFinite(delay)
      ? now + delay
      : Number.isFinite(retryDate)
        ? retryDate
        : 0,
    Number.isFinite(reset) ? reset : 0,
  );
  return providerTime > now ? providerTime : now + 60_000;
}

async function boundedJson(response: Response) {
  if (
    Number(response.headers.get("content-length")) > maxBytes ||
    !response.body
  )
    throw new Error("invalid body");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0;
  let content = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBytes) throw new Error("response too large");
      content += decoder.decode(value, { stream: true });
    }
    return JSON.parse(content + decoder.decode()) as unknown;
  } finally {
    await reader.cancel().catch(() => undefined);
  }
}

export function createPublicClient(
  fetcher: typeof fetch = fetch,
  now = Date.now,
  timeout = 8000,
) {
  const cache = new Map<string, { expires: number; data: unknown }>();
  const pending = new Map<string, Promise<RemoteResult<unknown>>>();
  const limited = new Map<ApiId, number>();
  const ttl = {
    github: 300_000,
    esco: 3_600_000,
    codeforces: 300_000,
    jobicy: 3_600_000,
  };
  let lastJobRequest = -Infinity;

  function error(service: ApiId, message: string): RemoteResult<never> {
    integrations.set(service, false, message);
    return { ok: false, message };
  }

  async function get<T>(
    service: ApiId,
    path: string,
    schema: z.ZodType<T>,
  ): Promise<RemoteResult<T>> {
    let url: URL;
    try {
      url = new URL(path, origins[service]);
    } catch {
      return { ok: false, message: "This lookup address is unsupported." };
    }
    if (
      url.origin !== origins[service] ||
      !path.startsWith("/") ||
      path.startsWith("//")
    )
      return { ok: false, message: "This lookup address is unsupported." };
    const key = url.href;
    const stored = cache.get(key);
    if (stored && stored.expires > now()) {
      const parsed = schema.safeParse(stored.data);
      if (parsed.success)
        return { ok: true, data: parsed.data, source: "Cached API" };
    }
    const existing = pending.get(key);
    if (existing) {
      const result = await existing;
      if (!result.ok) return result;
      const parsed = schema.safeParse(result.data);
      return parsed.success
        ? { ...result, data: parsed.data }
        : error(service, "The provider returned an unexpected response.");
    }
    if ((limited.get(service) ?? 0) > now())
      return error(
        service,
        "The provider is limiting requests. Try again later.",
      );
    if (pending.size >= 4)
      return {
        ok: false,
        message: "Finish one lookup before starting another.",
      };

    if (service === "jobicy") {
      if (now() - lastJobRequest < 1000)
        return {
          ok: false,
          message: "Wait a moment before checking another job feed.",
        };
      lastJobRequest = now();
    }

    async function request(): Promise<RemoteResult<T>> {
      try {
        const response = await fetcher(url, {
          signal: AbortSignal.timeout(timeout),
          credentials: "omit",
          redirect: "error",
          referrerPolicy: "no-referrer",
        });
        if (
          response.status === 429 ||
          (response.status === 403 &&
            response.headers.get("x-ratelimit-remaining") === "0")
        ) {
          limited.set(service, retryAt(response.headers, now()));
          return error(
            service,
            "The provider is limiting requests. Try again later.",
          );
        }
        if (response.status === 404)
          return error(service, "The public resource was not found.");
        if (response.status === 401 || response.status === 403)
          return error(
            service,
            "The provider did not authorize this public lookup.",
          );
        if (!response.ok)
          return error(service, "The provider is temporarily unavailable.");
        const parsed = schema.safeParse(await boundedJson(response));
        if (!parsed.success)
          return error(
            service,
            "The provider returned an unexpected response.",
          );
        if (cache.size >= maxCacheEntries) {
          const first = cache.keys().next().value;
          if (first) cache.delete(first);
        }
        cache.set(key, { expires: now() + ttl[service], data: parsed.data });
        integrations.set(service, true);
        return { ok: true, data: parsed.data, source: "Live API" };
      } catch (failure) {
        const message =
          typeof failure === "object" &&
          failure !== null &&
          "name" in failure &&
          failure.name === "TimeoutError"
            ? "The lookup timed out. You can try again."
            : "The lookup could not be completed. You can try again.";
        return error(service, message);
      }
    }
    const task = request().finally(() => {
      pending.delete(key);
    });
    pending.set(key, task);
    return task;
  }
  return { get };
}
type PublicClient = ReturnType<typeof createPublicClient>;
const client = createPublicClient();

const repoSchema = z.object({
  full_name: z.string().min(3).max(170),
  description: z.string().max(1000).nullable(),
  language: z.string().max(70).nullable(),
  private: z.literal(false),
});
const languagesSchema = z.record(
  z.string().max(80),
  z.number().int().nonnegative(),
);

export function githubRepo(value: string) {
  const url = safeUrl(value);
  if (!url) return;
  const parsed = new URL(url);
  const match =
    /^\/([a-zA-Z0-9][a-zA-Z0-9-]{0,38})\/([a-zA-Z0-9_.-]{1,100})\/?$/.exec(
      parsed.pathname,
    );
  if (
    parsed.hostname !== "github.com" ||
    !match?.[1] ||
    !match[2] ||
    parsed.search ||
    parsed.hash
  )
    return;
  const name = match[2].replace(/\.git$/i, "");
  if (!name || /^\.+$/.test(name)) return;
  return {
    owner: match[1],
    name,
    link: "https://github.com/" + match[1] + "/" + name,
  };
}
export async function inspectRepository(input: string, api = client) {
  const repo = githubRepo(input);
  if (!repo)
    return {
      ok: false,
      message: "Use the HTTPS URL of a public GitHub repository.",
    } as const;
  const path = "/repos/" + repo.owner + "/" + repo.name;
  const meta = await api.get("github", path, repoSchema);
  if (!meta.ok) return meta;
  const languages = await api.get(
    "github",
    path + "/languages",
    languagesSchema,
  );
  const names = languages.ok
    ? Object.entries(languages.data)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([name]) => name)
    : [];
  return {
    ok: true,
    source:
      meta.source === "Cached API" &&
      (!languages.ok || languages.source === "Cached API")
        ? "Cached API"
        : "Live API",
    data: {
      label: meta.data.full_name,
      url: repo.link,
      description: meta.data.description,
      languages: names.length
        ? names
        : meta.data.language
          ? [meta.data.language]
          : [],
      languagesAvailable: languages.ok,
    },
  } as const;
}

const escoSchema = z.object({
  _embedded: z
    .object({
      results: z
        .array(
          z.object({
            title: z.string().max(250),
            code: z.string().max(40),
            uri: z
              .string()
              .regex(
                /^https?:\/\/data\.europa\.eu\/esco\/occupation\/[a-f0-9-]{36}$/i,
              ),
          }),
        )
        .max(8),
    })
    .optional(),
});
export async function lookupCareers(
  career: CareerId,
  api: PublicClient = client,
) {
  if (!careerIds.includes(career))
    return { ok: false, message: "Choose a valid starting career." } as const;
  const query = new URLSearchParams({
    text: careers[career].esco,
    type: "occupation",
    language: "en",
    limit: "4",
  });
  const result = await api.get(
    "esco",
    "/esco/api/search?" + query.toString(),
    escoSchema,
  );
  if (!result.ok) return result;
  return {
    ...result,
    data:
      result.data._embedded?.results.map((item) => ({
        title: item.title,
        code: item.code,
        url:
          "https://esco.ec.europa.eu/en/classification/occupation?uri=" +
          encodeURIComponent(item.uri),
      })) ?? [],
  };
}

const contestSchema = z.object({
  status: z.literal("OK"),
  result: z
    .array(
      z.object({
        id: z.number().int().positive(),
        name: z.string().max(250),
        phase: z.string().max(32),
        startTimeSeconds: z.number().int().positive().optional(),
        durationSeconds: z.number().int().positive(),
      }),
    )
    .max(10000),
});
export async function lookupContests(
  api: PublicClient = client,
  now = Date.now(),
) {
  const result = await api.get(
    "codeforces",
    "/api/contest.list?gym=false",
    contestSchema,
  );
  if (!result.ok) return result;
  return {
    ...result,
    data: result.data.result
      .filter(
        (item) =>
          item.phase === "BEFORE" && (item.startTimeSeconds ?? 0) * 1000 > now,
      )
      .sort((a, b) => (a.startTimeSeconds ?? 0) - (b.startTimeSeconds ?? 0))
      .slice(0, 8)
      .map((item) => ({
        name: item.name,
        starts: (item.startTimeSeconds ?? 0) * 1000,
        minutes: Math.round(item.durationSeconds / 60),
        url: "https://codeforces.com/contest/" + item.id,
      })),
  };
}

const jobicySchema = z.object({
  jobs: z
    .array(
      z.object({
        id: z.number().int().positive(),
        url: z.string().max(2048),
        jobTitle: z.string().min(1).max(300),
        companyName: z.string().max(160),
        jobGeo: z.string().max(220),
        jobType: z.array(z.string().max(80)).max(10),
        jobExcerpt: z.string().max(2500).optional(),
        jobDescription: z.string().max(80_000).optional(),
        expiryDate: z.string().max(50).nullable().optional(),
      }),
    )
    .max(12),
  nextCursor: z.string().max(240).nullable().optional(),
  success: z.literal(true).optional(),
});

function jobPlainText(html: string) {
  return html
    .replace(/<(?:script|style)\b[^>]*>[\s\S]*?<\/(?:script|style)>/gi, " ")
    .replace(/<\/(?:p|li|h[1-6]|div)>|<br\s*\/?\s*>/gi, "\n")
    .replace(/<[^>]*>/g, " ")
    .replace(
      /&(?:nbsp|amp|quot|apos|hellip|lt|gt);/g,
      (entity) =>
        ({
          "&nbsp;": " ",
          "&amp;": "&",
          "&quot;": '"',
          "&apos;": "'",
          "&hellip;": "…",
          "&lt;": "<",
          "&gt;": ">",
        })[entity] ?? " ",
    )
    .replace(/[^\S\n]+/g, " ")
    .replace(/[^\S\n]*\n[^\S\n]*/g, "\n")
    .replace(/\n\s*\n/g, "\n")
    .trim()
    .slice(0, 5900);
}

export async function lookupJobs(
  internships = false,
  cursor = "",
  api: PublicClient = client,
  now = Date.now(),
) {
  if (cursor.length > 240 || !/^[a-zA-Z0-9_-]*$/.test(cursor))
    return {
      ok: false,
      message: "This page token is invalid. Start a new search.",
    } as const;
  const query = new URLSearchParams({ count: "12", geo: "apac" });
  if (internships) query.set("tag", "internship");
  if (cursor) query.set("cursor", cursor);
  const result = await api.get(
    "jobicy",
    "/api/jobs?" + query.toString(),
    jobicySchema,
  );
  if (!result.ok) return result;
  const jobs = result.data.jobs.flatMap((item) => {
    const url = safeUrl(item.url);
    const expires = item.expiryDate ? Date.parse(item.expiryDate) : NaN;
    if (
      !url ||
      new URL(url).hostname !== "jobicy.com" ||
      (Number.isFinite(expires) && expires <= now)
    )
      return [];
    if (
      internships &&
      !/\b(?:intern|internship|internships|interns)\b/i.test(
        item.jobTitle + " " + item.jobType.join(" "),
      )
    )
      return [];
    return [
      {
        id: item.id,
        url,
        title: item.jobTitle,
        company: item.companyName,
        geo: item.jobGeo,
        description: jobPlainText(item.jobDescription ?? item.jobExcerpt ?? ""),
      },
    ];
  });
  const next = result.data.nextCursor;
  return {
    ...result,
    data: {
      jobs,
      next: next && /^[a-zA-Z0-9_-]{1,240}$/.test(next) ? next : null,
    },
  };
}
