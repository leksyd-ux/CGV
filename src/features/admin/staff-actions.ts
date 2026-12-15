"use server";

import { z } from "zod";
import type { Result } from "@/lib/result";
import { writeAuditBestEffort } from "@/server/audit/write";
import { isOwner } from "@/server/auth/roles";
import { getCurrentUserSession } from "@/server/auth/session";
import { findUserByEmail, updateUserRole } from "@/server/db/user-repository";

const grantAdminSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Enter a valid email address.")
    .max(255)
    .transform((value) => value.toLowerCase()),
});

/**
 * R31: only the SUPER_ADMIN may grant ADMIN. The person must already have a
 * normal K&P account; this never creates an auth identity or a password.
 */
export async function grantAdminAccessAction(
  raw: unknown,
): Promise<Result<{ email: string }>> {
  const actor = await getCurrentUserSession();
  if (!actor) {
    return {
      ok: false,
      error: "Sign in as the owner to grant admin access.",
    };
  }
  if (!isOwner(actor.role)) {
    return { ok: false, error: "Only the owner can grant admin access." };
  }

  const parsed = grantAdminSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Enter a valid email address.",
    };
  }

  const target = await findUserByEmail(parsed.data.email);
  if (!target) {
    return {
      ok: false,
      error:
        "No K&P account uses that email. Ask them to create a normal account first.",
    };
  }
  if (target.role === "ADMIN" || target.role === "SUPER_ADMIN") {
    return {
      ok: false,
      error: "That account already has admin access.",
    };
  }
  if (target.role !== "CUSTOMER") {
    return {
      ok: false,
      error: "Only customer accounts can be granted admin access.",
    };
  }

  const changed = await updateUserRole(target.id, "ADMIN");
  if (!changed.ok) {
    return {
      ok: false,
      error: "Admin access could not be granted. Please try again.",
    };
  }

  await writeAuditBestEffort({
    actorType: "USER",
    actorId: actor.id,
    action: "USER_ROLE_GRANT",
    targetType: "User",
    targetId: target.id,
    before: { role: changed.previousRole },
    after: { role: "ADMIN" },
  });

  return { ok: true, data: { email: target.email ?? parsed.data.email } };
}
