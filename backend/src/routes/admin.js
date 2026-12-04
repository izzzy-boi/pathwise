// Admin-only routes. They are mounted in app.js behind requireAuth + requireRole('ADMIN').

const express = require('express');
const prisma = require('../db');
const { WEIGHTS } = require('../services/progress');

const router = express.Router();

const TYPES = ['VIDEO', 'ARTICLE', 'TASK', 'PROJECT'];
const LEVELS = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'];

// ---------- helpers ----------

function parseId(value) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 && n <= 2147483647 ? n : null;
}

function isHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

// Reads and checks the fields an admin sends.
// For a new resource every required field must be present. For an edit (partial) only the sent fields are checked.
function readResourceFields(body, { partial }) {
  const errors = [];
  const data = {};
  const has = (key) => body[key] !== undefined;

  if (!partial || has('title')) {
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    if (title.length < 3 || title.length > 200) errors.push('Title must be 3 to 200 characters.');
    else data.title = title;
  }

  if (!partial || has('url')) {
    const url = typeof body.url === 'string' ? body.url.trim() : '';
    if (!isHttpUrl(url)) errors.push('Link must be a full web address starting with http:// or https://.');
    else data.url = url;
  }

  if (!partial || has('type')) {
    if (!TYPES.includes(body.type)) errors.push(`Type must be one of: ${TYPES.join(', ')}.`);
    else {
      data.type = body.type;
      data.weight = WEIGHTS[body.type]; // weight always follows the type
    }
  }

  if (has('level')) {
    if (!LEVELS.includes(body.level)) errors.push(`Level must be one of: ${LEVELS.join(', ')}.`);
    else data.level = body.level;
  }

  if (has('estMinutes')) {
    if (body.estMinutes === null) {
      data.estMinutes = null;
    } else {
      const minutes = Number(body.estMinutes);
      if (!Number.isInteger(minutes) || minutes < 1 || minutes > 1000) {
        errors.push('Estimated minutes must be a whole number from 1 to 1000.');
      } else {
        data.estMinutes = minutes;
      }
    }
  }

  return { data, errors };
}

// ---------- GET /admin/tracks ----------
// For the track dropdown in the admin screen.

router.get('/tracks', async (req, res, next) => {
  try {
    const tracks = await prisma.track.findMany({
      orderBy: { id: 'asc' },
      include: { _count: { select: { resources: true } } },
    });
    return res.json({ tracks });
  } catch (err) {
    return next(err);
  }
});

// ---------- POST /admin/tracks ----------
// Body: { name, description, tags: [] }

router.post('/tracks', async (req, res, next) => {
  try {
    const body = req.body || {};
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    const errors = [];

    if (name.length < 1 || name.length > 100) {
      errors.push('Name must be 1 to 100 characters.');
    }
    if (description.length < 1 || description.length > 2000) {
      errors.push('Description must be 1 to 2000 characters.');
    }
    if (
      !Array.isArray(body.tags) ||
      !body.tags.every((tag) => typeof tag === 'string' && tag.trim().length > 0)
    ) {
      errors.push('Tags must be a list of non-empty strings.');
    }

    if (errors.length > 0) return res.status(400).json({ error: errors[0], errors });

    const existing = await prisma.track.findUnique({ where: { name } });
    if (existing) return res.status(409).json({ error: 'A track with that name already exists.' });

    const track = await prisma.track.create({
      data: { name, description, tags: body.tags.map((tag) => tag.trim()) },
      include: { _count: { select: { resources: true } } },
    });

    return res.status(201).json({ track });
  } catch (err) {
    return next(err);
  }
});

// ---------- GET /admin/resources?trackId=1 ----------
// Returns every resource including hidden ones, in track and position order.

router.get('/resources', async (req, res, next) => {
  try {
    const where = {};

    if (req.query.trackId !== undefined) {
      const trackId = parseId(req.query.trackId);
      if (!trackId) return res.status(400).json({ error: 'trackId must be a positive whole number.' });
      where.trackId = trackId;
    }

    const resources = await prisma.resource.findMany({
      where,
      orderBy: [{ trackId: 'asc' }, { position: 'asc' }],
      include: {
        _count: { select: { linkReports: { where: { resolved: false } } } }, // open broken-link reports
      },
    });

    return res.json({ resources });
  } catch (err) {
    return next(err);
  }
});

router.get('/link-reports', async (req, res, next) => {
  try {
    const page = req.query.page === undefined ? 1 : parseId(req.query.page);
    if (!page || page > 1000000) return res.status(400).json({ error: 'Invalid page.' });
    const pageSize = 25;
    const groups = await prisma.linkReport.groupBy({
      by: ['resourceId'],
      where: { resolved: false },
      _count: { _all: true },
      _max: { createdAt: true },
      orderBy: [{ _max: { createdAt: 'desc' } }, { resourceId: 'asc' }],
      skip: (page - 1) * pageSize,
      take: pageSize + 1,
    });
    const items = groups.slice(0, pageSize);
    const resources = await prisma.resource.findMany({
      where: { id: { in: items.map(({ resourceId }) => resourceId) } },
      select: { id: true, title: true, url: true, isActive: true, track: { select: { id: true, name: true } } },
    });
    const byId = new Map(resources.map((resource) => [resource.id, resource]));
    return res.json({
      reports: items.filter(({ resourceId }) => byId.has(resourceId)).map((item) => ({
        resource: byId.get(item.resourceId), count: item._count._all, lastReportedAt: item._max.createdAt,
      })),
      hasNext: groups.length > pageSize,
    });
  } catch (error) {
    return next(error);
  }
});

router.patch('/link-reports/:resourceId/resolve', async (req, res, next) => {
  try {
    const resourceId = parseId(req.params.resourceId);
    if (!resourceId) return res.status(400).json({ error: 'Invalid resource id.' });
    const { count } = await prisma.linkReport.updateMany({
      where: { resourceId, resolved: false },
      data: { resolved: true },
    });
    return res.json({ resolved: count });
  } catch (error) {
    return next(error);
  }
});

// ---------- POST /admin/resources ----------
// Body: { trackId, type, title, url, level?, estMinutes? }  (added at the end of the track)

router.post('/resources', async (req, res, next) => {
  try {
    const body = req.body || {};
    const trackId = parseId(body.trackId);
    const { data, errors } = readResourceFields(body, { partial: false });

    if (!trackId) errors.unshift('trackId must be a positive whole number.');
    if (errors.length > 0) return res.status(400).json({ error: errors[0], errors });

    const track = await prisma.track.findUnique({ where: { id: trackId } });
    if (!track) return res.status(404).json({ error: 'That track does not exist.' });

    const last = await prisma.resource.aggregate({
      where: { trackId },
      _max: { position: true },
    });

    const resource = await prisma.resource.create({
      data: { ...data, trackId, position: (last._max.position || 0) + 1 },
    });

    return res.status(201).json({ resource });
  } catch (err) {
    return next(err);
  }
});

// ---------- PUT /admin/resources/:id ----------
// Edit any of: title, url, type, level, estMinutes. (Position changes use the reorder route.)

router.put('/resources/:id', async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid resource id.' });

    const { data, errors } = readResourceFields(req.body || {}, { partial: true });
    if (errors.length > 0) return res.status(400).json({ error: errors[0], errors });
    if (Object.keys(data).length === 0) {
      return res.status(400).json({ error: 'Nothing to update.' });
    }

    const existing = await prisma.resource.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: 'Resource not found.' });

    const resource = await prisma.resource.update({ where: { id }, data });
    return res.json({ resource });
  } catch (err) {
    return next(err);
  }
});

// ---------- PATCH /admin/resources/:id/visibility ----------
// Body: { isActive: true | false }. Hidden resources disappear for students but keep their progress data.

router.patch('/resources/:id/visibility', async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid resource id.' });

    const { isActive } = req.body || {};
    if (typeof isActive !== 'boolean') {
      return res.status(400).json({ error: 'isActive must be true or false.' });
    }

    const existing = await prisma.resource.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: 'Resource not found.' });

    const resource = await prisma.resource.update({ where: { id }, data: { isActive } });
    return res.json({ resource });
  } catch (err) {
    return next(err);
  }
});

// ---------- PUT /admin/tracks/:trackId/resources/order ----------
// Body: { ids: [12, 7, 9, ...] }  the NEW order, first id becomes position 1.
// The list must contain every resource of the track (hidden ones too) exactly once.

router.put('/tracks/:trackId/resources/order', async (req, res, next) => {
  try {
    const trackId = parseId(req.params.trackId);
    if (!trackId) return res.status(400).json({ error: 'Invalid track id.' });

    const { ids } = req.body || {};
    const validList =
      Array.isArray(ids) &&
      ids.length > 0 &&
      ids.every((id) => Number.isInteger(id)) &&
      new Set(ids).size === ids.length;

    if (!validList) {
      return res.status(400).json({ error: 'ids must be a list of unique resource ids.' });
    }

    const existing = await prisma.resource.findMany({
      where: { trackId },
      select: { id: true },
    });
    const existingIds = existing.map((r) => r.id);

    if (existingIds.length !== ids.length || !ids.every((id) => existingIds.includes(id))) {
      return res
        .status(400)
        .json({ error: 'ids must list every resource of this track exactly once.' });
    }

    // All positions change together or not at all
    await prisma.$transaction(
      ids.map((id, index) =>
        prisma.resource.update({ where: { id }, data: { position: index + 1 } }),
      ),
    );

    const resources = await prisma.resource.findMany({
      where: { trackId },
      orderBy: { position: 'asc' },
    });

    return res.json({ resources });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
