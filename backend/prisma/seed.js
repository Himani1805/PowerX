import prisma from '../src/utils/prisma.js';
import { ensureDatabaseSchema } from '../src/utils/database.js';
import { seedDemoData } from './seedData.js';

try {
  await ensureDatabaseSchema();
  await seedDemoData(prisma);
  console.log('Seeding completed successfully!');
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
