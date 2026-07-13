/**
 * One-time migration: flatten nested `metadata` object in Qdrant payloads.
 *
 * Before: { __id__, metadata: { text, subject, page_number, ... } }
 * After:  { __id__, text, subject, page_number, ... }
 *
 * Idempotent & resumable: points that no longer have a `metadata` object are
 * skipped, so re-running only touches whatever is left.
 *
 * Run:  bun run --env-file=.env src/lib/vector/flatten-payloads.ts
 * Dry:  DRY_RUN=1 bun run --env-file=.env src/lib/vector/flatten-payloads.ts
 */

const URL = process.env.QDRANT_URL!;
const API_KEY = process.env.QDRANT_API_KEY!;
const COLLECTION = process.env.QDRANT_COLLECTION || "default";
const DRY_RUN = !!process.env.DRY_RUN;
const SCROLL_LIMIT = 256;

type Point = { id: string | number; payload: Record<string, unknown> | null };

async function qdrant(path: string, body: unknown) {
  const res = await fetch(`${URL}/collections/${COLLECTION}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "api-key": API_KEY },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`${path} -> ${res.status} ${res.statusText}: ${await res.text()}`);
  }
  return res.json();
}

function flatten(payload: Record<string, unknown>): Record<string, unknown> | null {
  const metadata = payload.metadata;
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    return null; // nothing to migrate for this point
  }
  const { metadata: _drop, ...rest } = payload;
  // metadata fields take precedence, top-level keys (e.g. __id__) preserved
  return { ...rest, ...(metadata as Record<string, unknown>) };
}

async function main() {
  let offset: string | number | null | undefined = undefined;
  let scanned = 0;
  let migrated = 0;

  do {
    const page: {
      result: { points: Point[]; next_page_offset: string | number | null };
    } = await qdrant("/points/scroll", {
      limit: SCROLL_LIMIT,
      with_payload: true,
      with_vector: false,
      offset,
    });

    const points = page.result.points;
    scanned += points.length;

    const operations = [];
    for (const p of points) {
      if (!p.payload) continue;
      const flat = flatten(p.payload);
      if (!flat) continue;
      operations.push({ overwrite_payload: { payload: flat, points: [p.id] } });
    }

    if (operations.length) {
      migrated += operations.length;
      if (DRY_RUN) {
        const sample = operations[0].overwrite_payload;
        console.log(
          `[dry-run] would flatten ${operations.length} points. sample id=${sample.points[0]} keys=[${Object.keys(sample.payload).join(", ")}]`,
        );
      } else {
        await qdrant("/points/batch?wait=true", { operations });
      }
    }

    offset = page.result.next_page_offset;
    console.log(`scanned=${scanned} migrated=${migrated}${DRY_RUN ? " (dry-run)" : ""}`);
  } while (offset !== null && offset !== undefined);

  console.log(`\nDone. scanned=${scanned} migrated=${migrated}${DRY_RUN ? " (dry-run, nothing written)" : ""}`);
}

await main();
