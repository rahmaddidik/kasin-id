import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Client } from "pg";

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

function loadMigrations() {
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

  return files.map((name) => {
    const sql = readFileSync(new URL(name, migrationsPath), "utf8");
    const checksum = createHash("sha256").update(sql).digest("hex");
    return { name, sql, checksum };
  });
}

function resolveRemoteDirectUrl() {
  const raw =
    process.env.DATABASE_DIRECT_URL?.trim() ||
    process.env.DATABASE_URL_UNPOOLED?.trim();
  if (!raw) {
    throw new Error(
      "DATABASE_DIRECT_URL or DATABASE_URL_UNPOOLED is required when running with --remote.",
    );
  }
  const parsed = new URL(raw);
  if (["127.0.0.1", "localhost", "::1", "[::1]"].includes(parsed.hostname)) {
    throw new Error(
      "DATABASE_DIRECT_URL or DATABASE_URL_UNPOOLED must point to a remote database when using --remote.",
    );
  }
  return parsed;
}

function resolveLocalUrl() {
  const raw =
    process.env.DATABASE_URL?.trim() ||
    `postgresql://rumta:${encodeURIComponent(process.env.RUMTA_DB_PASSWORD ?? "rumta_local")}@127.0.0.1:${process.env.RUMTA_DB_PORT ?? "5432"}/rumta`;
  return new URL(raw);
}

function migrateLocal() {
  const migrations = loadMigrations();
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

  for (const { name, sql, checksum } of migrations) {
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

async function migrateRemote(connectionString) {
  const migrations = loadMigrations();
  const client = new Client({
    connectionString,
    connectionTimeoutMillis: 15_000,
  });
  await client.connect();
  try {
    await client.query("BEGIN");
    await client.query("SET LOCAL search_path TO public, pg_catalog");
    await client.query("SELECT pg_advisory_xact_lock(174199574, 1)");
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version text PRIMARY KEY,
        checksum text NOT NULL,
        applied_at timestamptz NOT NULL DEFAULT now()
      )
    `);

    for (const { name, sql, checksum } of migrations) {
      const existing = await client.query(
        "SELECT checksum FROM schema_migrations WHERE version = $1",
        [name],
      );
      if (existing.rowCount && existing.rows[0].checksum !== checksum) {
        throw new Error(`Applied migration has changed: ${name}`);
      }
      if (existing.rowCount) {
        console.log(`Already applied: ${name}`);
        continue;
      }
      console.log(`Applying: ${name}`);
      await client.query(sql);
      await client.query(
        "INSERT INTO schema_migrations (version, checksum) VALUES ($1, $2)",
        [name, checksum],
      );
    }

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    await client.end();
  }
}

async function verifyRemote(connectionString) {
  const sql = readFileSync(new URL("./verify.sql", import.meta.url), "utf8");
  const client = new Client({
    connectionString,
    connectionTimeoutMillis: 15_000,
  });
  await client.connect();
  try {
    await client.query(sql);
    console.log("Remote schema verification passed.");
  } finally {
    await client.end();
  }
}

async function reconcile(parsedUrl) {
  const client = new Client({
    connectionString: parsedUrl.href,
    connectionTimeoutMillis: 15_000,
  });
  await client.connect();
  try {
    const {
      rows: [counts],
    } = await client.query(`
      SELECT
        (SELECT COUNT(*)::int FROM schema_migrations) AS migrations_count,
        (SELECT version FROM schema_migrations ORDER BY version DESC LIMIT 1) AS latest_migration,
        (SELECT COUNT(*)::int FROM users) AS users,
        (SELECT COUNT(*)::int FROM households) AS households,
        (SELECT COUNT(*)::int FROM household_members) AS household_members,
        (SELECT COUNT(*)::int FROM accounts) AS accounts,
        (SELECT COUNT(*)::int FROM accounts WHERE archived_at IS NULL) AS active_accounts,
        (SELECT COALESCE(SUM(balance), 0)::text FROM accounts WHERE archived_at IS NULL) AS total_account_balance,
        (SELECT COUNT(*)::int FROM transactions) AS transactions,
        (SELECT COUNT(*)::int FROM monthly_budgets) AS budgets,
        (SELECT COUNT(*)::int FROM planners) AS planners,
        (SELECT COUNT(*)::int FROM debts) AS debts,
        (SELECT COUNT(*)::int FROM notifications) AS notifications,
        (SELECT COUNT(*)::int FROM household_invitations) AS invitations
    `);

    const { rows: transactionsByType } = await client.query(`
      SELECT type, COUNT(*)::int AS count, COALESCE(SUM(amount), 0)::text AS total_amount
      FROM transactions
      GROUP BY type
      ORDER BY type
    `);

    console.log(
      JSON.stringify(
        {
          target: {
            host: parsedUrl.hostname,
            database: parsedUrl.pathname.replace(/^\//, ""),
          },
          counts,
          transactionsByType,
        },
        null,
        2,
      ),
    );
  } finally {
    await client.end();
  }
}

const command = process.argv[2];
const isRemote = process.argv.includes("--remote");

switch (command) {
  case "migrate":
    if (isRemote) {
      await migrateRemote(resolveRemoteDirectUrl().href);
    } else {
      migrateLocal();
    }
    break;
  case "verify":
    if (isRemote) {
      await verifyRemote(resolveRemoteDirectUrl().href);
    } else {
      runSql(readFileSync(new URL("./verify.sql", import.meta.url), "utf8"));
    }
    break;
  case "reconcile":
    await reconcile(isRemote ? resolveRemoteDirectUrl() : resolveLocalUrl());
    break;
  case "expire-chat": {
    const sql = "SELECT expire_chat_history();";
    if (!isRemote) {
      runSql(sql);
      break;
    }
    const client = new Client({
      connectionString: resolveRemoteDirectUrl().href,
      connectionTimeoutMillis: 15_000,
    });
    await client.connect();
    try {
      await client.query(sql);
    } finally {
      await client.end();
    }
    break;
  }
  default:
    throw new Error(
      "Choose migrate, verify, reconcile, or expire-chat command.",
    );
}
