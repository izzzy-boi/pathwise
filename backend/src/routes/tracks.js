const express = require('express');
const prisma = require('../db');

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
    const [rows, current] = await Promise.all([
      prisma.userTrack.findMany({
        where: { userId: req.user.id, isRecommended: true },
        include: { track: true },
        orderBy: { trackId: 'asc' },
      }),
      prisma.userTrack.findFirst({ where: { userId: req.user.id, isCurrent: true }, select: { trackId: true } }),
    ]);
    return res.json({
      recommendations: rows.map((row) => ({
        track: { id: row.track.id, name: row.track.name, description: row.track.description },
        reason: row.reason,
      })),
      current: current?.trackId || null,
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/select', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'Invalid track id.' });
    const track = await prisma.track.findUnique({ where: { id } });
    if (!track) return res.status(404).json({ error: 'Track not found.' });

    await prisma.$transaction(async (tx) => {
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

module.exports = router;
