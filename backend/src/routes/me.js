const express = require('express');
const prisma = require('../db');
const { WEIGHTS } = require('../services/progress');

const router = express.Router();

router.get('/progress', async (req, res, next) => {
  try {
    const rawLimit = req.query.limit;
    const limit = typeof rawLimit === 'string' && rawLimit.trim() ? Number(rawLimit) : NaN;
    const take = Number.isSafeInteger(limit) ? Math.min(100, Math.max(1, limit)) : 50;
    const userId = req.user.id;
    const [recent, [totals]] = await Promise.all([
      prisma.progress.findMany({
        where: { userId },
        orderBy: [{ completedAt: 'desc' }, { resourceId: 'desc' }],
        take,
        select: {
          resourceId: true, proof: true, completedAt: true,
          resource: {
            select: { title: true, type: true, weight: true, track: { select: { id: true, name: true } } },
          },
        },
      }),
      prisma.$queryRaw`
        SELECT COUNT(*)::int AS "completedCount",
          COALESCE(SUM(CASE WHEN r.weight >= 0 THEN r.weight
            WHEN r.type = 'PROJECT' THEN ${WEIGHTS.PROJECT}::int
            WHEN r.type = 'TASK' THEN ${WEIGHTS.TASK}::int
            ELSE 1 END), 0)::int AS points
        FROM progress p JOIN resources r ON r.id = p.resource_id
        WHERE p.user_id = ${userId}
      `,
    ]);

    return res.json({
      completions: recent.map(({ resource, ...completion }) => ({
        ...completion, ...resource, weight: resource.weight >= 0 ? resource.weight : WEIGHTS[resource.type],
      })),
      totals,
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
