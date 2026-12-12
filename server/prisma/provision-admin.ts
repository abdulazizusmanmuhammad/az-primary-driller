import bcrypt from 'bcryptjs';
import { UserRole } from '@prisma/client';
import { prisma } from '../src/db/prisma.js';

const ADMIN_EMAIL = 'abdulazizusmanaum01@gmail.com';
const TEMP_PASSWORD = process.env.INITIAL_ADMIN_TEMP_PASSWORD || '123456789';

async function main() {
  const existing = await prisma.user.findUnique({
    where: { email: ADMIN_EMAIL },
    select: { id: true, email: true, role: true },
  });

  if (existing) {
    console.log(`Admin account already exists: ${existing.email} (role: ${existing.role}). Skipping.`);
    return;
  }

  const passwordHash = await bcrypt.hash(TEMP_PASSWORD, 12);

  const created = await prisma.user.create({
    data: {
      email: ADMIN_EMAIL,
      passwordHash,
      role: UserRole.ADMIN,
      fullName: 'Abdulaziz Usman',
      isActive: true,
      isDemo: false,
    },
    select: { id: true, email: true, role: true, fullName: true },
  });

  console.log(`Provisioned initial admin account: ${created.email} (${created.role}).`);
  console.log('IMPORTANT: Change the temporary password immediately after first login.');
}

main()
  .catch((error) => {
    console.error('Failed to provision admin account:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
