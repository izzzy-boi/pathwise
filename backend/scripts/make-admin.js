// Usage:  npm run make-admin -- someone@example.com
// The person must have registered first. Registration always creates students.

require('dotenv').config();
const prisma = require('../src/db');

async function main() {
  const email = (process.argv[2] || '').trim().toLowerCase();

  if (!email) {
    console.log('Usage: npm run make-admin -- someone@example.com');
    process.exitCode = 1;
    return;
  }

  const user = await prisma.user.update({ where: { email }, data: { role: 'ADMIN' } });
  console.log(`${user.email} is now an admin.`);
}

main()
  .catch((err) => {
    console.error(err.code === 'P2025' ? 'No user with that email. Register first.' : err.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());