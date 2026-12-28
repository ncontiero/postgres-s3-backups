// Backups created by older versions use the ".sql.gz" extension.
const TIMESTAMP_AND_EXTENSION =
  /^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z\.(?:tar|sql)\.gz$/;

export function createBackupFileName(prefix: string, date: Date) {
  const timestamp = date.toISOString().replaceAll(/[:.]/g, "-");
  return `${prefix}-${timestamp}.tar.gz`;
}

export function isBackupFileName(fileName: string, prefix: string) {
  return (
    fileName.startsWith(`${prefix}-`) &&
    TIMESTAMP_AND_EXTENSION.test(fileName.slice(prefix.length + 1))
  );
}
