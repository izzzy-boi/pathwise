require('dotenv').config();

const fs = require('node:fs');
const path = require('node:path');
const prisma = require('../src/db');
const { WEIGHTS } = require('../src/services/progress');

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
  { name: 'Machine Learning and AI', description: 'Use Python, mathematics, and modern machine learning to build intelligent systems.', tags: ['machine learning', 'artificial intelligence', 'python', 'math', 'statistics', 'scikit-learn', 'neural networks', 'pytorch', 'mlops', 'data'] },
  { name: 'Generative AI and LLM Engineering', description: 'Build applications with prompts, embeddings, retrieval, agents, and language models.', tags: ['generative ai', 'llm', 'prompting', 'embeddings', 'rag', 'agents', 'evaluation', 'python', 'apis', 'data'] },
  { name: 'Data Science and Analytics', description: 'Turn data into insights with Python, SQL, statistics, and visualization.', tags: ['data science', 'analytics', 'python', 'pandas', 'sql', 'statistics', 'visualization', 'dashboards', 'data'] },
  { name: 'Data Engineering', description: 'Design reliable pipelines and platforms for collecting, transforming, and serving data.', tags: ['data engineering', 'sql', 'pipelines', 'airflow', 'warehouses', 'streaming', 'python', 'cloud', 'databases', 'data'] },
  { name: 'Cybersecurity', description: 'Protect systems, networks, applications, and users through secure practices.', tags: ['cybersecurity', 'security', 'networking', 'owasp', 'ethical hacking', 'secure coding', 'penetration testing', 'linux', 'apis'] },
  { name: 'System Design and Software Architecture', description: 'Design scalable, resilient software systems and make clear architectural tradeoffs.', tags: ['system design', 'architecture', 'scalability', 'distributed systems', 'databases', 'apis', 'microservices', 'design', 'backend'] },
  { name: 'Data Structures and Algorithms', description: 'Master problem solving, core data structures, and algorithmic interview preparation.', tags: ['algorithms', 'data structures', 'problem solving', 'logic', 'interview', 'python', 'javascript', 'coding'] },
  { name: 'UI/UX Design', description: 'Research users and create usable, accessible, visually consistent experiences.', tags: ['ui', 'ux', 'design', 'figma', 'design systems', 'research', 'accessibility', 'prototype', 'user interface', 'creativity'] },
  { name: 'Game Development', description: 'Create games using engines, graphics, gameplay systems, and interactive design.', tags: ['game development', 'unity', 'godot', 'games', 'c#', 'c++', 'graphics', 'game design', 'creativity'] },
  { name: 'Embedded Systems and IoT', description: 'Build connected devices and low-level software for sensors and embedded hardware.', tags: ['embedded systems', 'iot', 'electronics', 'c', 'c++', 'microcontrollers', 'sensors', 'hardware', 'firmware', 'linux'] },
  { name: 'Blockchain and Web3', description: 'Understand decentralized applications, smart contracts, and blockchain protocols.', tags: ['blockchain', 'web3', 'smart contracts', 'solidity', 'ethereum', 'cryptography', 'decentralization', 'apis', 'security'] },
  { name: 'Full-Stack Development', description: 'Build complete applications from accessible interfaces through APIs and databases.', tags: ['full-stack', 'frontend', 'backend', 'javascript', 'react', 'node.js', 'sql', 'databases', 'apis', 'websites'] },
  { name: 'Site Reliability Engineering', description: 'Operate dependable systems through monitoring, automation, capacity planning, and incident response.', tags: ['sre', 'site reliability', 'monitoring', 'observability', 'automation', 'linux', 'cloud', 'on-call', 'incident response', 'devops'] },
];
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
