import { env } from "../env";
import { s3Client } from "../lib/s3";
import { isBackupFileName } from "../utils/backupFileName";
import { logger } from "../utils/logger";

export async function deleteOldBackups() {
  if (env.BACKUP_RETENTION_DAYS === undefined) {
    logger.info("No backup retention policy set, skipping cleanup.");
    return;
  }

  logger.info(
    `Checking for backups older than ${env.BACKUP_RETENTION_DAYS} days...`,
  );

  const folder = env.BUCKET_SUBFOLDER ? `${env.BUCKET_SUBFOLDER}/` : "";
  const prefix = `${folder}${env.BACKUP_FILE_PREFIX}-`;

  let continuationToken: string | undefined;

  const now = new Date();
  // Convert days to milliseconds (days * 24 hours * 60 minutes * 60 seconds * 1000 ms)
  const retentionDaysInMs = env.BACKUP_RETENTION_DAYS * 24 * 60 * 60 * 1000;
  const cutoffDate = new Date(now.getTime() - retentionDaysInMs);

  let deletedCount = 0;

  while (true) {
    const response = await s3Client.list({
      prefix,
      continuationToken,
    });

    if (response.contents) {
      for (const file of response.contents) {
        // The prefix also matches unrelated files, such as the backups of
        // another database that uses the prefix "<prefix>-staging".
        const fileName = file.key.slice(folder.length);
        if (!isBackupFileName(fileName, env.BACKUP_FILE_PREFIX)) {
          continue;
        }

        if (!file.lastModified) {
          logger.warn(
            `Backup ${file.key} is missing lastModified property, skipping.`,
          );
          continue;
        }

        if (new Date(file.lastModified) < cutoffDate) {
          logger.info(`Deleting old backup: ${file.key}`);
          await s3Client.delete(file.key);
          deletedCount++;
        }
      }
    }

    if (!response.isTruncated) {
      break;
    }

    const { nextContinuationToken } = response;
    if (!nextContinuationToken || nextContinuationToken === continuationToken) {
      throw new Error(
        "S3 returned a truncated backup list without a valid continuation token.",
      );
    }

    continuationToken = nextContinuationToken;
  }

  if (deletedCount > 0) {
    logger.success(`Successfully deleted ${deletedCount} old backup(s).`);
  } else {
    logger.info("No old backups found to delete.");
  }
}
