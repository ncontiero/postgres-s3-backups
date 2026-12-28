const WHITESPACE = /\s/;

/**
 * Splits BACKUP_OPTIONS into pg_dump arguments. Quotes group text containing
 * spaces. Single quotes are removed, while double quotes are kept because
 * pg_dump uses them for case-sensitive names (e.g. --table="MyTable").
 */
export function parseBackupOptions(options: string) {
  const args: string[] = [];
  let current: string | undefined;
  let quote: string | undefined;

  for (const character of options) {
    if (!quote && WHITESPACE.test(character)) {
      if (current !== undefined) {
        args.push(current);
        current = undefined;
      }
      continue;
    }

    current ??= "";

    if (character === quote) {
      quote = undefined;
    } else if (!quote && (character === "'" || character === '"')) {
      quote = character;
    } else {
      current += character;
      continue;
    }

    if (character === '"') {
      current += character;
    }
  }

  if (quote) {
    throw new Error(`BACKUP_OPTIONS has an unclosed quote: ${quote}`);
  }

  if (current !== undefined) {
    args.push(current);
  }

  return args;
}
