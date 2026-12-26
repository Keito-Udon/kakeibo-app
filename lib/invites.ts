import { Prisma } from "@prisma/client";

import { prisma } from "@/lib/db";
import { assertActiveUser } from "@/lib/groups";
import { logger } from "@/lib/logger";

export class InviteNotFoundError extends Error {}

export async function joinGroupByToken(userId: string, token: string): Promise<string> {
  const invite = await prisma.inviteToken.findUnique({ where: { token } });

  // トークンが存在しない、または失効済みなら参加不可（Edge Cases）
  if (!invite || invite.revokedAt) {
    throw new InviteNotFoundError(`invite not found or revoked: ${token}`);
  }

  try {
    await prisma.$transaction(async (tx) => {
      await assertActiveUser(tx, userId);
      await tx.groupMember.upsert({
        where: { userId_groupId: { userId, groupId: invite.groupId } },
        update: {},
        create: { userId, groupId: invite.groupId },
      });
      // 既存の所属は残したまま、参加したグループを選択中にする（FR-026）
      await tx.user.update({ where: { id: userId }, data: { selectedGroupId: invite.groupId } });
    });
  } catch (error) {
    // 参加する直前にグループが消えた場合（007）
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003") {
      throw new InviteNotFoundError(`group no longer exists: ${invite.groupId}`);
    }
    throw error;
  }

  logger.info("group.join", { groupId: invite.groupId, userId });

  return invite.groupId;
}
