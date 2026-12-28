interface DatabaseConnection {
  connectionString: string;
  password?: string;
}

function decodePassword(password: string) {
  try {
    return decodeURIComponent(password);
  } catch {
    throw new Error(
      'The DATABASE_URL password is not properly percent-encoded (e.g. "%" must be written as "%25").',
    );
  }
}

export function prepareDatabaseConnection(
  databaseUrl: string,
): DatabaseConnection {
  const connectionUrl = new URL(databaseUrl);
  let encodedPassword = connectionUrl.password || undefined;

  // URLSearchParams encodes spaces as "+", which libpq reads literally, so the
  // query string is filtered without being re-encoded.
  const parameters = connectionUrl.search
    .slice(1)
    .split("&")
    .filter((parameter) => {
      if (!new URLSearchParams(parameter).has("password")) {
        return true;
      }
      encodedPassword = parameter.split("=").slice(1).join("=");
      return false;
    });

  connectionUrl.password = "";
  connectionUrl.search = parameters.join("&");

  return {
    connectionString: connectionUrl.toString(),
    password:
      encodedPassword === undefined
        ? undefined
        : decodePassword(encodedPassword),
  };
}
