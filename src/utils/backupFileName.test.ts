import { describe, expect, test } from "bun:test";
import { createBackupFileName, isBackupFileName } from "./backupFileName";

describe("createBackupFileName", () => {
  test("creates a name recognized as a backup", () => {
    const fileName = createBackupFileName(
      "backup",
      new Date("2026-01-02T03:04:05.678Z"),
    );

    expect(fileName).toBe("backup-2026-01-02T03-04-05-678Z.tar.gz");
    expect(isBackupFileName(fileName, "backup")).toBe(true);
  });
});

describe("isBackupFileName", () => {
  test("accepts backups created by older versions", () => {
    expect(
      isBackupFileName("backup-2026-01-02T03-04-05-678Z.sql.gz", "backup"),
    ).toBe(true);
  });

  test.each([
    "backup-staging-2026-01-02T03-04-05-678Z.tar.gz",
    "backup2-2026-01-02T03-04-05-678Z.tar.gz",
    "backup-notes.tar.gz",
    "backup-2026-01-02T03-04-05-678Z.tar.gz.txt",
  ])("rejects unrelated files: %s", (fileName) => {
    expect(isBackupFileName(fileName, "backup")).toBe(false);
  });
});
