import { PrismaClient } from "@prisma/client";

// Bootstrap path for R31: only SUPER_ADMIN may grant ADMIN. The first owner
// must be promoted out of band once, before any admin screen exists.
const email = process.argv[2]?.trim().toLowerCase();

if (!email) {
  process.stderr.write(
    "Usage: npm run db:grant-super-admin -- owner@example.com\n",
  );
  process.exit(1);
}

const db = new PrismaClient();
const user = await db.user.findUnique({ where: { email } });

if (!user) {
  process.stderr.write(
    "No user with that email yet. Sign up first, then run this again.\n",
  );
  await db.$disconnect();
  process.exit(1);
}

await db.$transaction(async (tx) => {
  const after = await tx.user.update({
    where: { id: user.id },
    data: { role: "SUPER_ADMIN" },
    select: { id: true, role: true },
  });

  // R27, SEC-23: every role change is audited, including this bootstrap.
  await tx.auditLog.create({
    data: {
      actorType: "SYSTEM",
      action: "USER_ROLE_GRANT",
      targetType: "User",
      targetId: after.id,
      beforeJson: { role: user.role },
      afterJson: { role: after.role },
    },
  });
});

await db.$disconnect();
