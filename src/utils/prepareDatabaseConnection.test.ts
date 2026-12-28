import { describe, expect, test } from "bun:test";
import { prepareDatabaseConnection } from "./prepareDatabaseConnection";

describe("prepareDatabaseConnection", () => {
  test("moves a percent-encoded password out of the connection string", () => {
    const result = prepareDatabaseConnection(
      "postgresql://user:p%40ss@host:5432/database?sslmode=require",
    );

    expect(result).toEqual({
      connectionString: "postgresql://user@host:5432/database?sslmode=require",
      password: "p@ss",
    });
  });

  test("moves a query password out of the connection string", () => {
    const result = prepareDatabaseConnection(
      "postgresql://user:ignored@host/database?password=query%20secret&sslmode=require",
    );

    expect(result).toEqual({
      connectionString: "postgresql://user@host/database?sslmode=require",
      password: "query secret",
    });
  });

  test("preserves a connection string without a password", () => {
    const result = prepareDatabaseConnection(
      "postgresql://user@host/database?sslmode=require",
    );

    expect(result).toEqual({
      connectionString: "postgresql://user@host/database?sslmode=require",
      password: undefined,
    });
  });

  test("preserves the encoding of query parameters", () => {
    const result = prepareDatabaseConnection(
      "postgresql://user:secret@host/database?options=-c%20statement_timeout%3D0&application_name=a+b",
    );

    expect(result).toEqual({
      connectionString:
        "postgresql://user@host/database?options=-c%20statement_timeout%3D0&application_name=a+b",
      password: "secret",
    });
  });

  test("reads a query password like libpq", () => {
    const result = prepareDatabaseConnection(
      "postgresql://user@host/database?pass%77ord=a+b%3D=",
    );

    expect(result).toEqual({
      connectionString: "postgresql://user@host/database",
      password: "a+b==",
    });
  });

  test("explains an invalid password encoding without exposing it", () => {
    expect(() =>
      prepareDatabaseConnection("postgresql://user:50%off@host/database"),
    ).toThrow(
      'The DATABASE_URL password is not properly percent-encoded (e.g. "%" must be written as "%25").',
    );
  });
});
