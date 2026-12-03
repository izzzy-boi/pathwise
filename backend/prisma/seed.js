require('dotenv').config();

const fs = require('node:fs');
const path = require('node:path');
const prisma = require('../src/db');

const TRACKS = [
  {
    name: 'Frontend and Web Development',
    description: 'Build the websites and interfaces people use every day.',
    tags: ['design', 'websites', 'creativity', 'frontend', 'javascript', 'html', 'css', 'user interface', 'accessibility', 'react'],
  },
  {
    name: 'Backend Development',
    description: 'Build the APIs, services, and databases that power applications.',
    tags: ['databases', 'apis', 'logic', 'backend', 'server', 'node.js', 'sql', 'security', 'data'],
  },
  {
    name: 'Mobile App Development',
    description: 'Create applications for phones and tablets across mobile platforms.',
    tags: ['phone apps', 'android', 'ios', 'mobile', 'kotlin', 'swift', 'react native', 'apps'],
  },
  {
    name: 'QA and Testing',
    description: 'Find defects and help teams deliver reliable, high-quality software.',
    tags: ['testing', 'breaking things', 'quality', 'bugs', 'test automation', 'software testing', 'quality assurance'],
  },
  {
    name: 'DevOps and Cloud',
    description: 'Automate software delivery and operate services on cloud infrastructure.',
    tags: ['servers', 'automation', 'cloud', 'linux', 'deployment', 'containers', 'infrastructure', 'ci/cd'],
  },
];

const WEIGHTS = { VIDEO: 1, ARTICLE: 1, TASK: 2, PROJECT: 5 };
const TYPES = new Set(Object.keys(WEIGHTS));
const LEVELS = new Set(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']);

function parseCsvLine(line) {
  const fields = [];
  let value = '';
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    if (character === '"' && quoted && line[index + 1] === '"') {
      value += '"';
      index += 1;
    } else if (character === '"') {
      quoted = !quoted;
    } else if (character === ',' && !quoted) {
      fields.push(value);
      value = '';
    } else {
      value += character;
    }
  }
  if (quoted) throw new Error('Unclosed quote in resources.csv.');
  fields.push(value);
  return fields;
}

function readResourceRows() {
  const csvPath = path.join(__dirname, 'data', 'resources.csv');
  if (!fs.existsSync(csvPath)) return [];
  const [headerLine, ...lines] = fs.readFileSync(csvPath, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/);
  if (!headerLine) return [];

  const headers = parseCsvLine(headerLine).map((header) => header.trim());
  const required = ['track', 'type', 'title', 'url', 'level', 'estMinutes'];
  if (required.some((field) => !headers.includes(field))) {
    throw new Error('resources.csv must include track,type,title,url,level,estMinutes columns.');
  }

  return lines.filter((line) => line.trim()).map((line, index) => {
    const values = parseCsvLine(line);
    if (values.length !== headers.length) {
      throw new Error(`Invalid resources.csv row ${index + 2}: wrong number of columns.`);
    }
    return Object.fromEntries(headers.map((header, column) => [header, values[column].trim()]));
  });
}

async function seed() {
  const tracksByName = new Map();
  for (const track of TRACKS) {
    const saved = await prisma.track.upsert({
      where: { name: track.name },
      update: { description: track.description, tags: track.tags },
      create: track,
    });
    tracksByName.set(track.name.toLowerCase(), saved);
  }

  const rows = readResourceRows();
  for (const [index, row] of rows.entries()) {
    const track = tracksByName.get(row.track.toLowerCase());
    const type = row.type.toUpperCase();
    const level = (row.level || 'BEGINNER').toUpperCase();
    const estMinutes = row.estMinutes ? Number(row.estMinutes) : null;
    if (!track) throw new Error(`Unknown track on resources.csv row ${index + 2}.`);
    if (!TYPES.has(type)) throw new Error(`Invalid resource type on resources.csv row ${index + 2}.`);
    if (!LEVELS.has(level)) throw new Error(`Invalid resource level on resources.csv row ${index + 2}.`);
    if (estMinutes !== null && (!Number.isInteger(estMinutes) || estMinutes < 1 || estMinutes > 1000)) {
      throw new Error(`Invalid estimated minutes on resources.csv row ${index + 2}.`);
    }

    const existing = await prisma.resource.findFirst({
      where: { trackId: track.id, title: row.title, url: row.url },
    });
    if (existing) {
      await prisma.resource.update({
        where: { id: existing.id },
        data: { type, level, estMinutes, weight: WEIGHTS[type] },
      });
      continue;
    }

    const position = await prisma.resource.count({ where: { trackId: track.id } }) + 1;
    await prisma.resource.create({
      data: {
        trackId: track.id,
        type,
        title: row.title,
        url: row.url,
        level,
        estMinutes,
        position,
        weight: WEIGHTS[type],
      },
    });
  }

  console.log(`Seeded ${TRACKS.length} tracks and processed ${rows.length} resources.`);
}

seed()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
