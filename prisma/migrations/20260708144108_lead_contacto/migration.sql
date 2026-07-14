/*
  Warnings:

  - Added the required column `emailContacto` to the `Lead` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Lead" ADD COLUMN     "emailContacto" TEXT NOT NULL,
ADD COLUMN     "telefoneContacto" TEXT;
