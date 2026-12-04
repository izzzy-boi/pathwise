CREATE TABLE "roadmap_plans" (
    "user_id" TEXT NOT NULL REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "track_id" INTEGER NOT NULL REFERENCES "tracks"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "signature" TEXT NOT NULL,
    "actions" JSONB NOT NULL,
    PRIMARY KEY ("user_id", "track_id")
);

-- Preserve duplicate legacy reports as history and keep one open per student and resource.
WITH ranked AS (
    SELECT "id", ROW_NUMBER() OVER (
        PARTITION BY "user_id", "resource_id" ORDER BY "created_at", "id"
    ) AS occurrence
    FROM "link_reports" WHERE NOT "resolved"
)
UPDATE "link_reports" SET "resolved" = true
FROM ranked WHERE "link_reports"."id" = ranked."id" AND ranked.occurrence > 1;

CREATE UNIQUE INDEX "link_reports_open_user_resource_key"
ON "link_reports" ("user_id", "resource_id") WHERE NOT "resolved";
CREATE INDEX "link_reports_resource_id_resolved_idx" ON "link_reports" ("resource_id", "resolved");
