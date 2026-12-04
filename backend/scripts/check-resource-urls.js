const fs = require('node:fs');
const path = require('node:path');

const csvPath = path.join(__dirname, '..', 'prisma', 'data', 'resources.csv');
if (!fs.existsSync(csvPath)) {
  console.error('resources.csv not found.');
  process.exit(1);
}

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
  fields.push(value);
  return fields;
}

async function checkUrl(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    let response = await fetch(url, {
      method: 'HEAD',
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'User-Agent': 'PathWise-Resource-Check/1.0' },
    });
    if (response.status === 405 || response.status === 403) {
      response = await fetch(url, {
        method: 'GET',
        redirect: 'follow',
        signal: controller.signal,
        headers: { 'User-Agent': 'Mozilla/5.0 PathWise-Resource-Check/1.0' },
      });
      await response.body?.cancel();
    }
    return { ok: response.status >= 200 && response.status < 400, status: response.status };
  } catch (error) {
    return { ok: false, status: error.name === 'AbortError' ? 'TIMEOUT' : error.message };
  } finally {
    clearTimeout(timeout);
  }
}

async function main() {
  const [headerLine, ...lines] = fs.readFileSync(csvPath, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/);
  const headers = parseCsvLine(headerLine);
  const urlIndex = headers.indexOf('url');
  const titleIndex = headers.indexOf('title');
  if (urlIndex < 0 || titleIndex < 0) throw new Error('CSV requires title and url columns.');

  let failures = 0;
  console.log('STATUS  HTTP | TRACK / TITLE');
  const rows = lines.filter((row) => row.trim()).map((line) => parseCsvLine(line));
  const batchSize = 8;
  for (let start = 0; start < rows.length; start += batchSize) {
    const batch = rows.slice(start, start + batchSize);
    const results = await Promise.all(batch.map((values) => checkUrl(values[urlIndex])));
    for (let index = 0; index < batch.length; index += 1) {
      const values = batch[index];
      const result = results[index];
      const label = `${values[0]} - ${values[titleIndex]}`;
      console.log(`${result.ok ? 'PASS  ' : 'FAIL  '} ${String(result.status).padEnd(5)} | ${label}`);
      if (!result.ok) failures += 1;
    }
  }
  console.log(`\nChecked ${lines.filter((row) => row.trim()).length} resources; ${failures} failed.`);
  if (failures > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
