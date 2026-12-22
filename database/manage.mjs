import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const repo = fileURLToPath(new URL("../", import.meta.url));
const migrationsPath = new URL("./migrations/", import.meta.url);

function runCompose(args, input) {
  const result = spawnSync("docker", ["compose", ...args], {
    cwd: repo,
    input,
    stdio: [input === undefined ? "inherit" : "pipe", "inherit", "inherit"],
  });

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

function runSql(sql) {
  runCompose(
    [
      "exec",
      "-T",
      "db",
      "psql",
      "--no-psqlrc",
      "--no-password",
      "--username",
      "rumta",
      "--dbname",
      "rumta",
      "--set=ON_ERROR_STOP=1",
      "--file=-",
    ],
    sql,
  );
}

function migrate() {
  const files = readdirSync(migrationsPath)
    .filter((name) => name.endsWith(".sql"))
    .sort();

  if (
    files.length === 0 ||
    files.some((name) => !/^\d{4}_[a-z0-9_]+\.sql$/.test(name)) ||
    new Set(files.map((name) => name.slice(0, 4))).size !== files.length
  ) {
    throw new Error("Invalid migration filenames or duplicate versions.");
  }

  const statements = [
    "BEGIN;",
    "SET LOCAL search_path TO public, pg_catalog;",
    "SELECT pg_advisory_xact_lock(174199574, 1);",
    `CREATE TABLE IF NOT EXISTS schema_migrations (
      version text PRIMARY KEY,
      checksum text NOT NULL,
      applied_at timestamptz NOT NULL DEFAULT now()
    );`,
  ];

  for (const name of files) {
    const sql = readFileSync(new URL(name, migrationsPath), "utf8");
    const checksum = createHash("sha256").update(sql).digest("hex");
    statements.push(
      `DO $migration$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM schema_migrations
          WHERE version = '${name}' AND checksum <> '${checksum}'
        ) THEN
          RAISE EXCEPTION 'Applied migration has changed: ${name}';
        END IF;
      END
      $migration$;`,
      `SELECT EXISTS (SELECT 1 FROM schema_migrations WHERE version = '${name}') AS applied`,
      "\\gset",
      "\\if :applied",
      `\\echo Already applied: ${name}`,
      "\\else",
      `\\echo Applying: ${name}`,
      sql,
      `INSERT INTO schema_migrations (version, checksum) VALUES ('${name}', '${checksum}');`,
      "\\endif",
    );
  }

  statements.push("COMMIT;");
  runSql(statements.join("\n"));
}

switch (process.argv[2]) {
  case "migrate":
    migrate();
    break;
  case "verify":
    runSql(readFileSync(new URL("./verify.sql", import.meta.url), "utf8"));
    break;
  default:
    throw new Error("Choose the migrate or verify command.");
}
