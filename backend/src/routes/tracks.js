const express = require('express');
const rateLimit = require('express-rate-limit');
const { Prisma } = require('@prisma/client');
const prisma = require('../db');
const { WEIGHTS, calculateProgress, validateProof } = require('../services/progress');
const { generatePlan, planSignature, roadmapInput } = require('../services/roadmap-plan');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const tracks = await prisma.track.findMany({
      orderBy: { id: 'asc' },
      include: { _count: { select: { resources: { where: { isActive: true } } } } },
    });
    return res.json({
      tracks: tracks.map(({ id, name, description, _count }) => ({
        id, name, description, resourceCount: _count.resources,
      })),
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/recommended', async (req, res, next) => {
  try {
    const [rows, current, profile] = await Promise.all([
      prisma.userTrack.findMany({
        where: { userId: req.user.id, isRecommended: true },
        include: { track: true },
        orderBy: { trackId: 'asc' },
      }),
      prisma.userTrack.findFirst({ where: { userId: req.user.id, isCurrent: true }, select: { trackId: true } }),
      prisma.profile.findUnique({ where: { userId: req.user.id }, select: { signals: true } }),
    ]);
    const order = profile?.signals?.recommendationOrder;
    const rank = new Map(Array.isArray(order) ? order.map((id, index) => [id, index]) : []);
    rows.sort((left, right) => (rank.get(left.trackId) ?? Infinity) - (rank.get(right.trackId) ?? Infinity) || left.trackId - right.trackId);
    return res.json({
      recommendations: rows.map((row) => ({
        track: { id: row.track.id, name: row.track.name, description: row.track.description },
        reason: row.reason,
        topMatch: rank.get(row.trackId) === 0,
      })),
      current: current?.trackId || null,
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/mine', async (req, res, next) => {
  try {
    const userId = req.user.id;
    const [saved, completed] = await Promise.all([
      prisma.userTrack.findMany({
        where: { userId },
        select: { trackId: true, isCurrent: true, isRecommended: true, reason: true, startedAt: true },
      }),
      prisma.$queryRaw`
        SELECT r.track_id AS "trackId", p.resource_id AS "resourceId", p.completed_at AS "completedAt"
        FROM progress p JOIN resources r ON r.id = p.resource_id
        WHERE p.user_id = ${userId}
      `,
    ]);

    const byTrack = new Map(saved.map((row) => [
      row.trackId, { ...row, ids: [], lastActivityAt: null },
    ]));
    const savedIds = new Set(byTrack.keys());
    for (const row of completed) {
      const track = byTrack.get(row.trackId) ?? {
        isCurrent: false, isRecommended: false, reason: null, startedAt: row.completedAt, ids: [], lastActivityAt: null,
      };
      track.ids.push(row.resourceId);
      if (track.lastActivityAt === null || row.completedAt > track.lastActivityAt) track.lastActivityAt = row.completedAt;
      if (!savedIds.has(row.trackId) && row.completedAt < track.startedAt) {
        track.startedAt = row.completedAt;
      }
      byTrack.set(row.trackId, track);
    }
    if (!byTrack.size) return res.json({ tracks: [], current: null });

    const rows = await prisma.$queryRaw`
      SELECT t.id AS "trackId", t.name, t.description, r.id, r.type, r.weight
      FROM tracks t LEFT JOIN resources r ON r.track_id = t.id AND r.is_active
      WHERE t.id IN (${Prisma.join([...byTrack.keys()])})
      ORDER BY t.id, r.id
    `;
    const resourcesByTrack = new Map();
    for (const { trackId, name, description, id, type, weight } of rows) {
      if (!resourcesByTrack.has(trackId)) resourcesByTrack.set(trackId, {
        track: { id: trackId, name, description }, resources: [],
      });
      if (id !== null) resourcesByTrack.get(trackId).resources.push({ id, type, weight });
    }

    const tracks = Array.from(resourcesByTrack, ([trackId, { track, resources }]) => {
      const { isCurrent, isRecommended, reason, startedAt, lastActivityAt, ids } = byTrack.get(trackId);
      return { track, isCurrent, isRecommended, reason, startedAt, lastActivityAt, progress: calculateProgress(resources, ids) };
    });
    return res.json({ tracks, current: tracks.find((row) => row.isCurrent)?.track.id ?? null });
  } catch (error) {
    return next(error);
  }
});

router.post('/:id/select', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'Invalid track id.' });
    const track = await prisma.track.findUnique({ where: { id } });
    if (!track) return res.status(404).json({ error: 'Track not found.' });

    await prisma.$transaction(async (tx) => {
      // Serialize selection for this student, including a first selection with no saved rows.
      await tx.$queryRaw`SELECT id FROM users WHERE id = ${req.user.id} FOR UPDATE`;
      await tx.userTrack.updateMany({ where: { userId: req.user.id }, data: { isCurrent: false } });
      await tx.userTrack.upsert({
        where: { userId_trackId: { userId: req.user.id, trackId: id } },
        update: { isCurrent: true },
        create: { userId: req.user.id, trackId: id, isCurrent: true },
      });
    });
    return res.json({ track: { id: track.id, name: track.name, description: track.description } });
  } catch (err) {
    return next(err);
  }
});

async function getTrackWithActiveResources(trackId) {
  const [track, resources] = await Promise.all([
    prisma.track.findUnique({
      where: { id: trackId },
      select: { id: true, name: true, description: true },
    }),
    prisma.resource.findMany({
      where: { trackId, isActive: true },
      orderBy: [{ position: 'asc' }, { id: 'asc' }],
    }),
  ]);
  return { track, resources };
}

async function getProgressForUser(trackId, userId) {
  const { track, resources } = await getTrackWithActiveResources(trackId);
  if (!track) return { track: null, resources: [], progress: null };

  const ids = resources.map((resource) => resource.id);
  const completions = ids.length === 0
    ? []
    : await prisma.progress.findMany({
        where: { userId, resourceId: { in: ids } },
        select: { resourceId: true, proof: true, completedAt: true },
      });

  return {
    track,
    resources,
    completions,
    progress: calculateProgress(resources, completions.map((completion) => completion.resourceId)),
  };
}

const planLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 8,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (req) => req.user.id,
  message: { error: 'You can generate another plan later. The standard roadmap is still available.' },
});

async function readPlan(req, res, next) {
  try {
    const trackId = Number(req.params.id);
    if (!Number.isInteger(trackId) || trackId < 1 || trackId > 2147483647) {
      return res.status(400).json({ error: 'Invalid track id.' });
    }
    const userId = req.user.id;
    const where = { userId_trackId: { userId, trackId } };
    const [{ track, resources }, profile, saved] = await Promise.all([
      getTrackWithActiveResources(trackId),
      prisma.profile.findUnique({ where: { userId }, select: { signals: true, weeklyHours: true, hasLaptop: true } }),
      prisma.roadmapPlan.findUnique({ where }),
    ]);
    if (!track) return res.status(404).json({ error: 'Track not found.' });
    const input = roadmapInput(track, resources, profile);
    const signature = planSignature(input);
    if (saved?.signature === signature) return res.json({ steps: saved.actions });
    if (req.method === 'GET') return res.json({ steps: [] });
    if (!resources.length) return res.status(422).json({ error: 'This track needs at least one resource before a plan can be created.' });

    let actions;
    try {
      actions = await generatePlan(input);
    } catch (error) {
      console.error('Personal plan generation failed:', error);
      return res.status(503).json({ error: 'We couldn’t create a personal plan right now. You can keep learning from the standard roadmap.' });
    }
    const updated = await prisma.roadmapPlan.upsert({
      where, update: { signature, actions }, create: { userId, trackId, signature, actions },
    });
    return res.json({ steps: updated.actions });
  } catch (error) {
    return next(error);
  }
}

router.get('/:id/plan', readPlan);
router.post('/:id/plan', planLimiter, readPlan);

const reportLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (req) => req.user.id,
  message: { error: 'Too many reports. Please try again later.' },
});

router.post('/:id/steps/:resourceId/report-link', reportLimiter, async (req, res, next) => {
  try {
    const [trackId, resourceId] = [req.params.id, req.params.resourceId].map(Number);
    if (![trackId, resourceId].every((id) => Number.isInteger(id) && id > 0 && id <= 2147483647)) {
      return res.status(400).json({ error: 'Invalid track or step.' });
    }
    const resource = await prisma.resource.findFirst({
      where: { id: resourceId, trackId, isActive: true },
      select: { id: true },
    });
    if (!resource) return res.status(404).json({ error: 'Step not found.' });

    const result = await prisma.linkReport.createMany({
      data: [{ resourceId, userId: req.user.id }],
      skipDuplicates: true,
    });
    return res.status(result.count ? 201 : 200).json({ reported: true, alreadyReported: !result.count });
  } catch (error) {
    return next(error);
  }
});

router.get('/:id/steps', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ error: 'Invalid track id.' });
    }

    const result = await getProgressForUser(id, req.user.id);
    if (!result.track) return res.status(404).json({ error: 'Track not found.' });

    const completionsByResource = new Map(
      result.completions.map((completion) => [completion.resourceId, completion]),
    );
    let nextAssigned = false;

    const steps = result.resources.map((resource) => {
      const completion = completionsByResource.get(resource.id);
      const completed = Boolean(completion);
      const isNext = !completed && !nextAssigned;
      if (isNext) nextAssigned = true;
      return {
        id: resource.id,
        position: resource.position,
        type: resource.type,
        title: resource.title,
        url: resource.url,
        estMinutes: resource.estMinutes,
        level: resource.level,
        weight: Number.isInteger(resource.weight) ? resource.weight : WEIGHTS[resource.type],
        completed,
        completedAt: completion ? completion.completedAt.toISOString() : null,
        proof: completion ? completion.proof : null,
        isNext,
      };
    });

    return res.json({ track: result.track, steps, progress: result.progress });
  } catch (err) {
    return next(err);
  }
});

router.get('/:id/progress', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ error: 'Invalid track id.' });
    }

    const result = await getProgressForUser(id, req.user.id);
    if (!result.track) return res.status(404).json({ error: 'Track not found.' });
    return res.json({ progress: result.progress });
  } catch (err) {
    return next(err);
  }
});

const completeStepLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (req) => req.user.id,
  handler: (req, res) => res.status(429).json({ error: 'Too many submissions. Please wait a few minutes and try again.' }),
});

router.post('/:id/steps/:resourceId/complete', completeStepLimiter, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const resourceId = Number(req.params.resourceId);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ error: 'Invalid track id.' });
    }
    if (!Number.isInteger(resourceId) || resourceId < 1) {
      return res.status(400).json({ error: 'Invalid step id.' });
    }

    const resource = await prisma.resource.findFirst({
      where: { id: resourceId, trackId: id, isActive: true },
    });
    if (!resource) return res.status(404).json({ error: 'Step not found.' });

    const validation = validateProof(resource.type, req.body && req.body.proof);
    if (!validation.valid) return res.status(400).json({ error: validation.error });

    const existing = await prisma.progress.findUnique({
      where: { userId_resourceId: { userId: req.user.id, resourceId } },
    });
    if (existing) return res.status(409).json({ error: 'You have already completed this step.' });

    let completion;
    try {
      completion = await prisma.progress.create({
        data: { userId: req.user.id, resourceId, proof: validation.proof },
      });
    } catch (err) {
      if (err.code === 'P2002') {
        return res.status(409).json({ error: 'You have already completed this step.' });
      }
      return next(err);
    }

    const result = await getProgressForUser(id, req.user.id);
    const trackCompleted = result.progress.totalCount > 0
      && result.progress.completedCount === result.progress.totalCount;

    return res.status(201).json({
      completion: {
        resourceId: completion.resourceId,
        proof: completion.proof,
        completedAt: completion.completedAt.toISOString(),
      },
      progress: result.progress,
      trackCompleted,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
