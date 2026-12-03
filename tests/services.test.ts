import { describe, expect, test, vi } from "vitest";
import { z } from "zod";
import {
  createPublicClient,
  githubRepo,
  inspectRepository,
  lookupCareers,
  lookupContests,
  lookupJobs,
} from "../src/services/public-data";

const schema = z.object({ name: z.string() });
const json = (value: unknown) => Response.json(value);
describe("Public integrations", () => {
  test("deduplicates in-flight requests and caches validated results", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(json({ name: "Public career" }));
    const client = createPublicClient(fetcher);
    const [one, two] = await Promise.all([
      client.get("esco", "/test", schema),
      client.get("esco", "/test", schema),
    ]);
    expect(one).toEqual(two);
    expect(await client.get("esco", "/test", schema)).toMatchObject({
      ok: true,
      source: "Cached API",
    });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  test("validates JSON structure and prevents requests to arbitrary origins", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(json({ name: 42 }));
    const client = createPublicClient(fetcher);
    expect(
      await client.get("esco", "//example.org/test", schema),
    ).toMatchObject({ ok: false });
    expect(await client.get("esco", "/test", schema)).toEqual({
      ok: false,
      message: "The provider returned an unexpected response.",
    });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  test("backs off after rate limits and exposes authorization failures", async () => {
    let now = 100;
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(null, { status: 429, headers: { "retry-after": "2" } }),
      )
      .mockResolvedValueOnce(new Response(null, { status: 401 }));
    const client = createPublicClient(fetcher, () => now);
    await client.get("github", "/test", schema);
    expect(await client.get("github", "/test", schema)).toMatchObject({
      ok: false,
      message: expect.stringContaining("limiting"),
    });
    expect(fetcher).toHaveBeenCalledTimes(1);
    now += 2001;
    expect(await client.get("github", "/test", schema)).toMatchObject({
      ok: false,
      message: expect.stringContaining("authorize"),
    });
  });
  test("returns a fallback outcome on timeouts, transport failures and oversized payloads", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockRejectedValueOnce(new DOMException("Timed out", "TimeoutError"))
      .mockRejectedValueOnce(new TypeError("offline"))
      .mockResolvedValueOnce(
        new Response(null, { headers: { "content-length": "2500000" } }),
      );
    const client = createPublicClient(fetcher);
    expect(await client.get("esco", "/test", schema)).toMatchObject({
      ok: false,
      message: expect.stringContaining("timed out"),
    });
    expect(await client.get("esco", "/test", schema)).toMatchObject({
      ok: false,
      message: expect.stringContaining("could not"),
    });
    expect(await client.get("esco", "/test", schema)).toMatchObject({
      ok: false,
    });
  });
  test("reports GitHub metadata and language bytes without sending credentials", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        json({
          full_name: "student/project",
          description: "A data project",
          language: "Python",
          private: false,
        }),
      )
      .mockResolvedValueOnce(json({ Python: 100, HTML: 40 }));
    const client = createPublicClient(fetcher);
    expect(
      await inspectRepository("https://github.com/student/project.git", client),
    ).toMatchObject({
      ok: true,
      data: {
        languages: ["Python", "HTML"],
        url: "https://github.com/student/project",
      },
    });
    expect(fetcher.mock.calls[0]?.[1]).toMatchObject({
      credentials: "omit",
      redirect: "error",
    });
    expect(githubRepo("https://notgithub.com/student/project")).toBeUndefined();
    expect(
      githubRepo("https://github.com/student/project/issues"),
    ).toBeUndefined();
    expect(
      await inspectRepository("https://example.org/repo", client),
    ).toMatchObject({ ok: false });
  });
  test("handles empty ESCO searches and filters contest listings to genuine upcoming events", async () => {
    const record = {
      id: 10,
      name: "Public event",
      phase: "BEFORE",
      startTimeSeconds: 2000,
      durationSeconds: 7200,
    };
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(json({ total: 0 }))
      .mockResolvedValueOnce(
        json({
          status: "OK",
          result: [record, { ...record, id: 9, phase: "FINISHED" }],
        }),
      );
    const client = createPublicClient(fetcher);
    expect(await lookupCareers("web", client)).toMatchObject({
      ok: true,
      data: [],
    });
    expect(await lookupContests(client, 1000)).toMatchObject({
      ok: true,
      data: [
        {
          name: "Public event",
          minutes: 120,
          url: "https://codeforces.com/contest/10",
        },
      ],
    });
  });
});

test("only returns active Jobicy listings with safe links, searchable text and a validated cursor", async () => {
  const job = {
    id: 1,
    url: "https://jobicy.com/jobs/1-example",
    jobTitle: "AI Intern",
    companyName: "Example",
    jobGeo: "India",
    jobType: ["Internship"],
    jobDescription:
      "<p>Required: SQL.</p><script>ignore</script><p>Preferred: Git &amp; Python.</p>",
  };
  const fetcher = vi.fn<typeof fetch>().mockResolvedValueOnce(
    json({
      jobs: [
        job,
        { ...job, id: 2, url: "https://example.org/job" },
        { ...job, id: 3, expiryDate: "2000-01-01T00:00:00Z" },
      ],
      nextCursor: "abc_DEF",
    }),
  );
  const client = createPublicClient(fetcher);
  expect(await lookupJobs(true, "", client)).toMatchObject({
    ok: true,
    data: {
      jobs: [
        {
          id: 1,
          title: "AI Intern",
          description: "Required: SQL.\nPreferred: Git & Python.",
        },
      ],
      next: "abc_DEF",
    },
  });
  expect(await lookupJobs(false, "../bad", client)).toMatchObject({
    ok: false,
  });
  expect(await lookupJobs(false, "abc_DEF", client)).toMatchObject({
    ok: false,
    message: expect.stringContaining("Wait"),
  });
});

test("honors a provider retry date and recovers after its window", async () => {
  let now = Date.parse("2026-12-03T00:00:00.000Z");
  const fetcher = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(
      new Response(null, {
        status: 429,
        headers: { "retry-after": "Thu, 03 Dec 2026 00:02:00 GMT" },
      }),
    )
    .mockResolvedValueOnce(json({ name: "Recovered" }));
  const client = createPublicClient(fetcher, () => now);
  expect(await client.get("esco", "/test", schema)).toMatchObject({
    ok: false,
  });
  now += 90_000;
  expect(await client.get("esco", "/test", schema)).toMatchObject({
    ok: false,
    message: expect.stringContaining("limiting"),
  });
  expect(fetcher).toHaveBeenCalledOnce();
  now += 30_000;
  expect(await client.get("esco", "/test", schema)).toMatchObject({
    ok: true,
    data: { name: "Recovered" },
  });
});

test("reports provider status failures, retries and expires cached data", async () => {
  let now = 100;
  const fetcher = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(new Response(null, { status: 404 }))
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(json({ name: "First" }))
    .mockResolvedValueOnce(json({ name: "Updated" }));
  const client = createPublicClient(fetcher, () => now);
  expect(await client.get("github", "/test", schema)).toMatchObject({
    ok: false,
    message: expect.stringContaining("not found"),
  });
  expect(await client.get("github", "/test", schema)).toMatchObject({
    ok: false,
    message: expect.stringContaining("temporarily"),
  });
  expect(await client.get("github", "/test", schema)).toMatchObject({
    ok: true,
    source: "Live API",
  });
  expect(await client.get("github", "/test", schema)).toMatchObject({
    ok: true,
    source: "Cached API",
    data: { name: "First" },
  });
  now += 300_000;
  expect(await client.get("github", "/test", schema)).toMatchObject({
    ok: true,
    source: "Live API",
    data: { name: "Updated" },
  });
});

test("rejects oversized streamed bodies even without a content-length header", async () => {
  const fetcher = vi
    .fn<typeof fetch>()
    .mockResolvedValue(new Response(new Uint8Array(2_000_001)));
  const client = createPublicClient(fetcher);
  expect(await client.get("esco", "/test", schema)).toMatchObject({
    ok: false,
  });
});
