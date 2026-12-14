-- CreateEnum
CREATE TYPE "SessionType" AS ENUM ('GROUP', 'PERSONAL', 'TRIAL_PERSONAL');

-- AlterTable
ALTER TABLE "ClassSession" ADD COLUMN     "type" "SessionType" NOT NULL DEFAULT 'GROUP';

-- CreateIndex
CREATE INDEX "ClassSession_trainerId_startsAt_idx" ON "ClassSession"("trainerId", "startsAt");
