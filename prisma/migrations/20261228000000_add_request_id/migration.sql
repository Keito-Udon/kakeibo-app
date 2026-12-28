-- AlterTable
ALTER TABLE "Deposit" ADD COLUMN     "requestId" TEXT;

-- AlterTable
ALTER TABLE "ExpenseRecord" ADD COLUMN     "requestId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Deposit_groupId_createdById_requestId_key" ON "Deposit"("groupId", "createdById", "requestId");

-- CreateIndex
CREATE UNIQUE INDEX "ExpenseRecord_groupId_createdById_requestId_key" ON "ExpenseRecord"("groupId", "createdById", "requestId");

