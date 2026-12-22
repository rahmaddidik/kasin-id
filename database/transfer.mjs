import { spawnSync } from "node:child_process";
import { closeSync, existsSync, openSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";

const repo = fileURLToPath(new URL("../", import.meta.url));
const DEFAULT_DUMP_PATH = "/tmp/kasin-local-backup.dump";

function dumpLocal(outputPath) {
  const fd = openSync(outputPath, "w");
  try {
    const result = spawnSync(
      "docker",
      [
        "compose",
        "exec",
        "-T",
        "db",
        "pg_dump",
        "--format=custom",
        "--no-owner",
        "--no-privileges",
        "--username",
        "rumta",
        "--dbname",
        "rumta",
      ],
      {
        cwd: repo,
        stdio: ["ignore", fd, "inherit"],
      },
    );
    if (result.error) throw result.error;
    if (result.status !== 0) process.exit(result.status ?? 1);
  } finally {
    closeSync(fd);
  }

  const size = statSync(outputPath).size;
  console.log(`Local database dumped to ${outputPath} (${size} bytes).`);
  console.log(
    "Next: run `npm run db:reconcile` to record the pre-cutover local counts.",
  );
}

function restoreRemote(dumpPath, confirmed) {
  if (!dumpPath) {
    throw new Error(
      "Usage: npm run db:restore:remote -- <dumpPath> --confirm-remote",
    );
  }
  if (!confirmed) {
    throw new Error(
      "Pass --confirm-remote to confirm restoring into DATABASE_DIRECT_URL or DATABASE_URL_UNPOOLED.",
    );
  }
  if (!existsSync(dumpPath)) {
    throw new Error(`Dump file not found: ${dumpPath}`);
  }

  const rawUrl =
    process.env.DATABASE_DIRECT_URL?.trim() ||
    process.env.DATABASE_URL_UNPOOLED?.trim();
  if (!rawUrl) {
    throw new Error(
      "DATABASE_DIRECT_URL or DATABASE_URL_UNPOOLED is required.",
    );
  }
  const parsed = new URL(rawUrl);
  if (["127.0.0.1", "localhost", "::1", "[::1]"].includes(parsed.hostname)) {
    throw new Error(
      "DATABASE_DIRECT_URL or DATABASE_URL_UNPOOLED must point to a remote database, not localhost.",
    );
  }

  const fd = openSync(dumpPath, "r");
  try {
    const result = spawnSync(
      "docker",
      [
        "run",
        "--rm",
        "-i",
        "-e",
        `TARGET_DB_URL=${parsed.href}`,
        "postgres:17",
        "sh",
        "-c",
        'pg_restore --no-owner --no-privileges --clean --if-exists --dbname "$TARGET_DB_URL"',
      ],
      {
        cwd: repo,
        stdio: [fd, "inherit", "inherit"],
      },
    );
    if (result.error) throw result.error;
    if (result.status !== 0) process.exit(result.status ?? 1);
  } finally {
    closeSync(fd);
  }

  console.log(`Restored ${dumpPath} to ${parsed.hostname}.`);
  console.log(
    "Next: run `npm run db:reconcile:remote` and compare with `npm run db:reconcile`.",
  );
}

const command = process.argv[2];
const args = process.argv.slice(3);

switch (command) {
  case "dump-local": {
    const targetPath = args[0] ?? DEFAULT_DUMP_PATH;
    dumpLocal(targetPath);
    break;
  }
  case "restore-remote": {
    const confirmed = args.includes("--confirm-remote");
    const dumpPath = args.find((arg) => !arg.startsWith("--"));
    restoreRemote(dumpPath, confirmed);
    break;
  }
  default:
    throw new Error("Choose dump-local or restore-remote command.");
}
