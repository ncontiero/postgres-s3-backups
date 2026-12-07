FROM oven/bun:1.4.5-slim@sha256:b780593f3e10918cbdaec3d5a08d52224b9198069a65eb47812085c2ec007643 AS base
WORKDIR /app

FROM base AS installer
RUN mkdir -p /temp/prod
COPY package.json bun.lock /temp/prod/
RUN cd /temp/prod && bun install --frozen-lockfile --production

FROM base AS builder

COPY --from=installer /temp/prod/node_modules node_modules
COPY . .

RUN bun run build

FROM debian:trixie-slim@sha256:d7e12182ce18b85b93007c1dedf31f2d29e01ccf3182cc4017c709b6259bc132 AS runner

WORKDIR /app

ARG PG_VERSION="18"

RUN case "$PG_VERSION" in \
      ''|*[!0-9]*) echo "Invalid PostgreSQL major version: $PG_VERSION (expected a numeric major version, e.g. 18)." >&2; exit 1 ;; \
    esac && \
    apt-get update && \
    apt-get install -y --no-install-recommends ca-certificates postgresql-common && \
    yes "" | /usr/share/postgresql-common/pgdg/apt.postgresql.org.sh && \
    apt-get install -y --no-install-recommends "postgresql-client-${PG_VERSION}" && \
    apt-get purge -y --auto-remove postgresql-common && \
    apt-get clean && \
    rm -rf /var/lib/apt/lists/*

COPY --from=builder --chown=backup:backup /app/postgres-s3-backup .

USER backup

CMD [ "./postgres-s3-backup" ]
