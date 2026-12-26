-- CreateTable
CREATE TABLE "BudgetPause" (
    "id" TEXT NOT NULL,
    "groupId" TEXT NOT NULL,
    "fromMonth" TEXT NOT NULL,
    "toMonth" TEXT,

    CONSTRAINT "BudgetPause_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BudgetPause_groupId_idx" ON "BudgetPause"("groupId");

-- AddForeignKey
ALTER TABLE "BudgetPause" ADD CONSTRAINT "BudgetPause_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "Group"("id") ON DELETE CASCADE ON UPDATE CASCADE;
