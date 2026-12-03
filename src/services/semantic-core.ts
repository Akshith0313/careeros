import { z } from "zod";

export const semanticRequest = z.object({
  query: z.string().trim().min(1).max(1400),
  documents: z
    .array(
      z.object({
        id: z.string().min(1).max(100),
        text: z.string().trim().min(1).max(900),
      }),
    )
    .min(1)
    .max(30),
});
export type SemanticRequest = z.infer<typeof semanticRequest>;
export type Ranked = { id: string; score: number };
export const workerMessage = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("progress"),
    percent: z.number().finite().min(0).max(100),
  }),
  z.object({
    type: z.literal("result"),
    ranked: z
      .array(z.object({ id: z.string(), score: z.number().finite() }))
      .max(30),
  }),
  z.object({ type: z.literal("error") }),
]);

export function cosine(left: number[], right: number[]) {
  if (!left.length || left.length !== right.length) return 0;
  let product = 0;
  let leftNorm = 0;
  let rightNorm = 0;
  for (const [index, value] of left.entries()) {
    const other = right[index] ?? 0;
    product += value * other;
    leftNorm += value * value;
    rightNorm += other * other;
  }
  const norm = Math.sqrt(leftNorm * rightNorm);
  return norm && Number.isFinite(product / norm) ? product / norm : 0;
}
export function rankVectors(
  query: number[],
  documents: { id: string; vector: number[] }[],
): Ranked[] {
  return documents
    .map(({ id, vector }) => ({ id, score: cosine(query, vector) }))
    .sort((left, right) => right.score - left.score);
}
