import { describe, expect, test } from "bun:test";
import { parseBackupOptions } from "./parseBackupOptions";

describe("parseBackupOptions", () => {
  test("ignores extra whitespace", () => {
    expect(parseBackupOptions("  --no-owner   --no-privileges ")).toEqual([
      "--no-owner",
      "--no-privileges",
    ]);
  });

  test("returns no arguments for blank options", () => {
    expect(parseBackupOptions("  ")).toEqual([]);
  });

  test("keeps double quotes used in pg_dump patterns", () => {
    expect(
      parseBackupOptions('--table="MyTable" --exclude-table="my table"'),
    ).toEqual(['--table="MyTable"', '--exclude-table="my table"']);
  });

  test("removes single quotes and keeps their content", () => {
    expect(
      parseBackupOptions(`--exclude-table='public."my table"' -n 'a b'`),
    ).toEqual(['--exclude-table=public."my table"', "-n", "a b"]);
  });

  test.each([`--table="users`, "--table='users"])(
    "rejects an unclosed quote: %s",
    (options) => {
      expect(() => parseBackupOptions(options)).toThrow(
        "BACKUP_OPTIONS has an unclosed quote",
      );
    },
  );
});
