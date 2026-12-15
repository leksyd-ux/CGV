// Prints connection metadata only. Never prints usernames, passwords, or tokens.
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

function inspect(name, value, expectedPort, requirePgbouncer) {
  if (!value) {
    process.stdout.write(`${name}: MISSING\n`);
    return { ok: false };
  }

  let url;
  try {
    url = new URL(value);
  } catch {
    process.stdout.write(`${name}: invalid URL\n`);
    return { ok: false };
  }

  const host = url.hostname;
  const port = url.port || "default";
  const pathname = decodeURIComponent(url.pathname);
  const search = decodeURIComponent(url.search);
  const isLocal = LOCAL_HOSTS.has(host);
  const isSupabase =
    host.endsWith(".supabase.co") || host.endsWith(".pooler.supabase.com");
  const pooled =
    url.searchParams.get("pgbouncer") === "true" || port === "6543";

  const problems = [];
  if (!isSupabase) problems.push("host is not a Supabase host");
  if (port !== String(expectedPort)) {
    problems.push(`port must be ${expectedPort}`);
  }
  if (pathname !== "/postgres") {
    problems.push(`path must be /postgres (got ${JSON.stringify(pathname)})`);
  }
  if (/[<>\s,]/.test(pathname + search)) {
    problems.push("contains placeholder punctuation (< > spaces or commas)");
  }
  if (requirePgbouncer && url.searchParams.get("pgbouncer") !== "true") {
    problems.push("missing ?pgbouncer=true");
  }

  process.stdout.write(
    `${name}: host=${host} port=${port} path=${pathname} supabase=${isSupabase ? "yes" : "no"} local=${isLocal ? "yes" : "no"} pooled=${pooled ? "yes" : "no"}\n`,
  );
  for (const problem of problems) {
    process.stdout.write(`  - ${problem}\n`);
  }

  return { ok: problems.length === 0, isLocal };
}

const database = inspect("DATABASE_URL", process.env.DATABASE_URL, 6543, true);
const direct = inspect("DIRECT_URL", process.env.DIRECT_URL, 5432, false);

if (!database.ok || !direct.ok) {
  process.stdout.write(
    "\nFix .env.local using the steps in docs/supabase-setup.md section 2a.\n",
  );
  process.exit(1);
}

process.stdout.write("\nLooks good. Next: npm run db:deploy\n");
