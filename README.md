# Postgres S3 Backups

A simple utility to back up Postgres databases to S3-compatible services, built with [Bun](https://bun.com).

[![Deploy on Railway](https://railway.app/button.svg)](https://railway.com/deploy/postgresql-s3-backups?referralCode=7y-eBI)

## Features

- **Automated Backups:** Schedule backups using cron expressions.
- **Retention Policy:** Automatically delete old backups after a specified number of days.
- **S3-Compatible:** Works with AWS S3, Cloudflare R2, MinIO and other [S3-compatible services](https://bun.com/docs/runtime/s3#support-for-s3-compatible-services).
- **Multipart Uploads:** Large files are automatically uploaded in parts, without loading the whole backup into memory.
- **Compression:** Compresses PostgreSQL tar archives with Gzip for efficient storage.
- **Flexible:** Supports custom `pg_dump` options.
- **Run on Startup:** Option to run a backup immediately on startup.
- **Single Shot Mode:** Run once and exit, ideal for CI/CD pipelines.

## Prerequisites

Before you begin, ensure you have met the following requirements:

- You have installed [Bun](https://bun.com) 1.4.3 or later. Earlier 1.4 releases can hang or run out of memory when uploading large backups.
- You have a working [PostgreSQL](https://www.postgresql.org) database and a compatible `pg_dump` client. The Docker image supports any PostgreSQL major version available in the official PGDG APT repository.
- You have an S3-compatible storage service and your credentials.
- Or, you have [Docker](https://www.docker.com) installed to run the utility in a containerized environment.

## Environment Variables

To configure the backup utility, you need to set the following environment variables. You can create a `.env` file in the root of the project based on the [`.env.example`](.env.example) file.

| Variable                | Description                                                                       | Default     |
| ----------------------- | --------------------------------------------------------------------------------- | ----------- |
| `AWS_ACCESS_KEY_ID`     | Your S3 access key ID.                                                            |             |
| `AWS_SECRET_ACCESS_KEY` | Your S3 secret access key.                                                        |             |
| `S3_BUCKET`             | The name of your S3 bucket.                                                       |             |
| `S3_REGION`             | The region of your S3 bucket.                                                     |             |
| `S3_ENDPOINT`           | The endpoint for your S3-compatible service (optional).                           |             |
| `DATABASE_URL`          | The connection URL for your PostgreSQL database.                                  |             |
| `BACKUP_CRON_SCHEDULE`  | The cron schedule for backups. See [crontab.guru](https://crontab.guru) for help. | `0 0 * * *` |
| `BACKUP_FILE_PREFIX`    | The prefix for the backup file name.                                              | `backup`    |
| `BACKUP_RETENTION_DAYS` | Number of days to keep backups before automatically deleting them.                |             |
| `BUCKET_SUBFOLDER`      | A subfolder within the bucket to store backups (optional).                        |             |
| `BACKUP_OPTIONS`        | Extra options to pass to the `pg_dump` command (optional).                        |             |
| `RUN_ON_STARTUP`        | Whether to run a backup on startup.                                               | `false`     |
| `SINGLE_SHOT_MODE`      | Whether to run a single backup and then exit.                                     | `false`     |

## Usage

1. **Install dependencies:**

```bash
bun install
```

2. **Set up your environment variables:**

Create a `.env` file in the root of the project and add the required environment variables.

3. **Run the backup utility:**

```bash
bun start
```

## Testing

Run the unit test suite with Bun's native test runner:

```bash
bun test
```

Run linting, type checking and tests together:

```bash
bun run check
```

## Running with Docker

You can also run this utility using Docker. First, build the Docker image:

```bash
docker build -t postgres-s3-backups .
```

To use a different supported PostgreSQL client version, pass it while building the image:

```bash
docker build --build-arg PG_VERSION=17 -t postgres-s3-backups .
```

`PG_VERSION` accepts any PostgreSQL major version available in the official PGDG APT repository (e.g. `17`, `18`, `19`) and defaults to `18`. Prefer the client version that matches your PostgreSQL server.

Then, you can run the backup utility using the following command. Remember to replace the placeholder values with your actual environment variables.

```bash
docker run --env-file .env postgres-s3-backups
```

## Backup Options

`BACKUP_OPTIONS` is split on spaces. Use quotes for values that contain spaces:

- Double quotes are passed on to `pg_dump`, which uses them for case-sensitive names and names with spaces: `--exclude-table="My Table"`.
- Single quotes only group text and are removed.

## Retention

When `BACKUP_RETENTION_DAYS` is set, only files created by this utility with the configured `BACKUP_FILE_PREFIX` are deleted, i.e. files named `<prefix>-<timestamp>.tar.gz` (or `.sql.gz`, used by older versions). Other files in the bucket, including renamed backups, are kept.

When backing up several databases to the same bucket, use a different `BACKUP_FILE_PREFIX` or `BUCKET_SUBFOLDER` for each one. Databases that share both also share the retention policy.

## Failure Behavior

- A dump, archive validation or upload failure fails the current backup. In single-shot mode, the process exits with status `1`; in scheduled mode, the error is logged and future executions remain scheduled.
- A retention cleanup failure does not invalidate a backup that was already uploaded. It is reported separately as a warning.
- A local temporary-file cleanup failure is logged separately and does not remove or invalidate an uploaded backup. Check the system temporary directory if this happens.

## Restoring a Backup

Backups use a Gzip-compressed PostgreSQL tar archive. Decompress the archive and pipe it into `pg_restore`:

```bash
gzip --decompress --stdout backup.tar.gz \
  | pg_restore --dbname="postgresql://user:password@host:port/database"
```

## References and inspirations

- <https://github.com/railwayapp-templates/postgres-s3-backups>

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.
