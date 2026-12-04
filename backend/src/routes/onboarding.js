const express = require('express');
const rateLimit = require('express-rate-limit');
const prisma = require('../db');
const { OPEN_QUESTIONS, SELECT_QUESTIONS, FOLLOW_UP_QUESTIONS } = require('../data/questions');
const { extractProfile } = require('../services/profile');
const { scoreTracks, pickRecommendations, findAnswerKeywords } = require('../services/matching');
const { explainRecommendations } = require('../services/explain');

const router = express.Router();
const analyzeLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.user.id,
  message: { error: 'Too many analysis requests. Please try again later.' },
});
const FOLLOW_UP_ORDER = ['interest_signals', 'experience_level', 'work_style', 'goals', 'motivation'];
const questionsById = new Map([...OPEN_QUESTIONS, ...Object.values(FOLLOW_UP_QUESTIONS)].map((question) => [question.id, question.prompt]));

function coreQuestionnaireSubmitted(answers) {
  const submitted = new Set(answers.map(({ questionId }) => questionId));
  return OPEN_QUESTIONS.every(({ id }) => submitted.has(id));
}

router.get('/questions', (req, res) => {
  return res.json({ questions: [...OPEN_QUESTIONS, ...SELECT_QUESTIONS] });
});

router.post('/answers', async (req, res, next) => {
  try {
    const body = req.body || {};
    const answers = body.answers;
    const hasAny = (Array.isArray(answers) && answers.length > 0) ||
      body.year !== undefined || body.weeklyHours !== undefined || body.hasLaptop !== undefined;
    if (!hasAny) return res.status(400).json({ error: 'Provide at least one answer or profile value.' });

    const errors = [];
    const validAnswers = [];
    if (answers !== undefined) {
      if (!Array.isArray(answers)) errors.push('answers must be a list.');
      else {
        for (const answer of answers) {
          const id = answer?.questionId;
          const text = typeof answer?.text === 'string' ? answer.text.trim() : '';
          if (!(Number.isInteger(id) && ((id >= 1 && id <= 6) || (id >= 101 && id <= 105)))) {
            errors.push('questionId is invalid.');
            continue;
          }
          if (text.length < 1 || text.length > 1500) {
            errors.push('Answer text must be 1 to 1500 characters.');
            continue;
          }
          validAnswers.push({ questionId: id, text });
        }
      }
    }

    const userData = {};
    if (body.year !== undefined) {
      if (!Number.isInteger(body.year) || body.year < 1 || body.year > 5) errors.push('year must be a whole number from 1 to 5.');
      else userData.year = body.year;
    }

    const profileData = {};
    if (body.weeklyHours !== undefined) {
      if (!Number.isInteger(body.weeklyHours) || body.weeklyHours < 1 || body.weeklyHours > 40) errors.push('weeklyHours must be a whole number from 1 to 40.');
      else profileData.weeklyHours = body.weeklyHours;
    }
    if (body.hasLaptop !== undefined) {
      if (typeof body.hasLaptop !== 'boolean') errors.push('hasLaptop must be true or false.');
      else profileData.hasLaptop = body.hasLaptop;
    }
    if (errors.length) return res.status(400).json({ error: errors[0], errors });

    await prisma.$transaction(async (tx) => {
      if (coreQuestionnaireSubmitted(validAnswers)) {
        await tx.answer.deleteMany({ where: { userId: req.user.id, questionId: { gte: 100 } } });
      }
      if (Object.keys(userData).length) await tx.user.update({ where: { id: req.user.id }, data: userData });
      if (Object.keys(profileData).length) {
        await tx.profile.upsert({
          where: { userId: req.user.id },
          update: profileData,
          create: { userId: req.user.id, ...profileData },
        });
      }
      for (const answer of validAnswers) {
        await tx.answer.upsert({
          where: { userId_questionId: { userId: req.user.id, questionId: answer.questionId } },
          update: { text: answer.text },
          create: { userId: req.user.id, ...answer },
        });
      }
    });
    return res.json({ saved: validAnswers.length });
  } catch (err) {
    return next(err);
  }
});

router.post('/analyze', analyzeLimiter, async (req, res, next) => {
  try {
    const [answers, profile, tracks] = await Promise.all([
      prisma.answer.findMany({ where: { userId: req.user.id }, orderBy: { questionId: 'asc' } }),
      prisma.profile.findUnique({ where: { userId: req.user.id } }),
      prisma.track.findMany({ orderBy: { id: 'asc' } }),
    ]);
    const coreAnswers = answers.filter((answer) => answer.questionId >= 1 && answer.questionId <= 6);
    if (coreAnswers.length < 3) {
      return res.status(400).json({ error: 'Please answer at least 3 questions first.' });
    }

    const vocabulary = [...new Set(tracks.flatMap((track) =>
      Array.isArray(track.tags) ? track.tags.map((tag) => String(tag).trim().toLowerCase()).filter(Boolean) : [],
    ))];
    let extraction;
    let modelAvailable = true;
    try {
      extraction = await extractProfile({
        responses: answers.map(({ questionId, text }) => ({ question: questionsById.get(questionId), answer: text })),
        studyTimeHours: profile?.weeklyHours,
        hasLaptop: profile?.hasLaptop,
      }, vocabulary);
    } catch {
      modelAvailable = false;
      extraction = {
        signals: { keywords: findAnswerKeywords(answers, vocabulary), experience_level: 'unsure' },
        missing: [],
      };
    }

    const followUpsAsked = answers.filter((answer) => answer.questionId >= 100).length;
    if (extraction.missing.length > 0 && followUpsAsked < 2) {
      const answeredIds = new Set(answers.map((answer) => answer.questionId));
      const questions = [];
      for (const signal of FOLLOW_UP_ORDER) {
        if (!extraction.missing.includes(signal)) continue;
        const question = FOLLOW_UP_QUESTIONS[signal];
        if (question && !answeredIds.has(question.id)) questions.push(question);
        if (questions.length === 2 - followUpsAsked) break;
      }
      if (questions.length > 0) return res.json({ status: 'needs_followup', questions });
    }

    const scored = scoreTracks(extraction.signals.keywords, tracks);
    const recommended = pickRecommendations(scored);
    const explained = recommended.length ? await explainRecommendations(
      recommended, extraction.signals.experience_level, modelAvailable ? undefined : async () => '{}',
    ) : [];
    const signals = {
      ...extraction.signals,
      recommendationOrder: explained.map(({ id }) => id),
    };
    await prisma.$transaction(async (tx) => {
      await tx.profile.upsert({
        where: { userId: req.user.id },
        update: { signals },
        create: { userId: req.user.id, signals },
      });
      await tx.userTrack.updateMany({ where: { userId: req.user.id }, data: { isRecommended: false } });
      for (const item of explained) {
        const data = { isRecommended: true, reason: item.reason };
        await tx.userTrack.upsert({
          where: { userId_trackId: { userId: req.user.id, trackId: item.id } },
          update: data,
          create: { userId: req.user.id, trackId: item.id, ...data },
        });
      }
    });

    if (!explained.length) {
      return res.json({
        status: 'fallback',
        message: 'We could not match you automatically. Pick the track that sounds best.',
        tracks,
      });
    }
    const positiveIds = new Set(explained.map((item) => item.id));
    return res.json({
      status: 'complete',
      matchingSource: modelAvailable ? 'gemini' : 'keywords',
      recommendations: explained.map((item) => ({
        track: { id: item.id, name: item.name, description: item.description },
        score: item.score,
        matchedKeywords: item.matchedKeywords,
        reason: item.reason,
      })),
      otherTracks: tracks.filter((track) => !positiveIds.has(track.id)).map((track) => ({
        id: track.id,
        name: track.name,
        description: track.description,
      })),
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
