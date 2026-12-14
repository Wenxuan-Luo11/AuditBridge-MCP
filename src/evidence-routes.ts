import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import { z } from "zod";
export function registerEvidenceRoutes(app: FastifyInstance, db: Pool) {
  app.get<{ Params: { snapshot: string; reference: string; field: string } }>(
    "/api/real-reconciliation/:snapshot/invoices/:reference/evidence/:field", async (req, reply) => {
      const snapshot = z.uuid().parse(req.params.snapshot);
      const index = (await db.query("SELECT id,summary FROM evidence_index_runs WHERE snapshot_id=$1 ORDER BY created_at DESC,id DESC LIMIT 1", [snapshot])).rows[0];
      if (!index) return reply.code(404).send({ message: "Source regions are not indexed. Inspect the original page instead." });
      const regions = (await db.query("SELECT id,metadata FROM evidence_regions WHERE index_id=$1 AND invoice_reference=$2 AND field=$3 ORDER BY (metadata->>'ordinal')::integer",
        [index.id, req.params.reference, req.params.field])).rows;
      if (!regions.length) return reply.code(404).send({ message: "This field could not be located reliably. Inspect the original page instead." });
      return { index: index.id, regions: regions.map(region => ({ ...region.metadata, id: region.id, imageUrl: `/api/evidence-regions/${region.id}/image` })) };
    });
  app.get<{ Params: { id: string } }>("/api/evidence-regions/:id/image", async (req, reply) => {
    const id = z.uuid().parse(req.params.id);
    const region = (await db.query("SELECT image_png,metadata->>'imageSha256' AS hash FROM evidence_regions WHERE id=$1", [id])).rows[0];
    if (!region) return reply.code(404).send({ message: "Source crop is unavailable." });
    return reply.type("image/png").header("x-content-type-options", "nosniff").header("cache-control", "private, max-age=86400, immutable")
      .header("etag", `"${region.hash}"`).send(region.image_png);
  });
}
