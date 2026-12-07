import { db } from "@/db";
import { uploadJobs } from "@/db/schema";
import { desc } from "drizzle-orm";
import { listDeletionJobs } from "@/lib/delete-item";

export async function listUploadJobs() {
  return db.select().from(uploadJobs).orderBy(desc(uploadJobs.createdAt)).limit(50);
}

export { listDeletionJobs };
