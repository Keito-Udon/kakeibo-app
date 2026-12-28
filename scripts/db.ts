// データベースの控えと復元（031）。手順は docs/operations/backup.md
//   npm run db:backup / npm run db:verify -- [ファイル] / npm run db:restore -- [ファイル]
//   npm run db:erase -- 利用者の番号
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { createInterface } from "node:readline/promises";

import { backupName, expired, latest, takenAt } from "./db-files";

const DB = process.env.DB_NAME ?? "kakeibo"; // 復元の試験では、練習用の名前にする
// 試験の控えは別の場所に置き、利用中の控えとして選ばれないようにする
const DIR = DB === "kakeibo" ? "backups" : join("backups", DB);
const PRACTICE = `${DB}_verify`;
const urlOf = (db: string) => `postgresql://kakeibo:kakeibo@127.0.0.1:5432/${db}`;

const compose = (...args: string[]) =>
  execFileSync("docker", ["compose", ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
const inDb = (...args: string[]) => compose("exec", "-T", "db", ...args);
const sql = (db: string, query: string) =>
  inDb("psql", "-U", "kakeibo", "-d", db, "-v", "ON_ERROR_STOP=1", "-tA", "-F", "\t", "-c", query)
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.split("\t"));

const recreate = (db: string) => {
  sql("postgres", `DROP DATABASE IF EXISTS "${db}"`);
  sql("postgres", `CREATE DATABASE "${db}"`);
};

const tablesOf = (db: string) =>
  sql(db, "SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY 1").map(([t]) => t);
const exists = (db: string) =>
  sql("postgres", `SELECT 1 FROM pg_database WHERE datname='${db}'`).length > 0;

// 表ごとの件数と、金額の合計
function summary(db: string): Record<string, number> {
  const tables = tablesOf(db);
  const result: Record<string, number> = {};
  for (const table of tables) {
    result[`${table}の件数`] = Number(sql(db, `SELECT count(*) FROM "${table}"`)[0][0]);
  }
  // 中身が失われて空になったデータベースでも、控えを取れるようにする
  for (const table of ["ExpenseRecord", "Deposit", "MonthlyBudget"].filter((t) =>
    tables.includes(t),
  )) {
    result[`${table}の金額の合計`] = Number(
      sql(db, `SELECT coalesce(sum(amount), 0) FROM "${table}"`)[0][0],
    );
  }
  return result;
}

function backup(): string {
  mkdirSync(DIR, { recursive: true });
  const name = backupName(new Date());
  const inside = `/tmp/${name}`;
  const counts = summary(DB);
  inDb("pg_dump", "-U", "kakeibo", "-Fc", "-f", inside, DB);
  compose("cp", `db:${inside}`, join(DIR, name));
  inDb("rm", "-f", inside);
  writeFileSync(join(DIR, `${name}.json`), JSON.stringify(counts, null, 2));
  for (const old of expired(readdirSync(DIR), new Date())) {
    rmSync(join(DIR, old));
    console.log(`30日より古いので消しました: ${old}`);
  }
  console.log(`控えを作りました: ${join(DIR, name)}`);
  return name;
}

function choose(file?: string): string {
  const name = file ? basename(file) : existsSync(DIR) ? latest(readdirSync(DIR)) : null;
  if (!name || !existsSync(join(DIR, name))) {
    throw new Error("控えがありません。先に npm run db:backup を実行してください");
  }
  return name;
}

// 控えを、空にしたデータベースに戻す
function load(name: string, db: string) {
  const inside = `/tmp/${name}`;
  compose("cp", join(DIR, name), `db:${inside}`);
  recreate(db);
  try {
    inDb("pg_restore", "-U", "kakeibo", "-d", db, "--exit-on-error", "--no-owner", inside);
  } finally {
    inDb("rm", "-f", inside);
  }
}

function verify(file?: string) {
  const name = choose(file);
  try {
    load(name, PRACTICE);
    const counts = summary(PRACTICE);
    const expected: Record<string, number> = JSON.parse(
      readFileSync(join(DIR, `${name}.json`), "utf8"),
    );
    let same = true;
    for (const [key, value] of Object.entries(expected)) {
      const ok = counts[key] === value;
      same &&= ok;
      console.log(`${ok ? "一致" : "不一致"}  ${key}: 控えの時 ${value} / 戻した結果 ${counts[key]}`);
    }
    if (!same) throw new Error("件数か合計が一致しません。操作していない時に、控えを取り直してください");
    console.log(`すべて一致: ${name}`);
  } finally {
    sql("postgres", `DROP DATABASE IF EXISTS "${PRACTICE}"`);
  }
}

async function restore(file?: string) {
  const name = choose(file);
  const connected = sql("postgres", `SELECT count(*) FROM pg_stat_activity WHERE datname='${DB}'`);
  if (connected[0][0] !== "0") {
    throw new Error("データベースを使っているプログラムがあります。npm run dev を止めてください");
  }

  console.log(`「${DB}」を、${name} の時点に戻します。その後に記録した内容は、画面から消えます。`);
  const input = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await input.question(`続けるには ${DB} と入力してください: `);
  input.close();
  if (answer.trim() !== DB) {
    console.log("中止しました。何も変えていません");
    return;
  }

  // 別の名前に戻して整えてから、入れ替える。途中で失敗しても、利用中のものは変わらない。
  // 先に読み込むのは、次の直前の控えで、30日より古い指定の控えが消えることがあるため
  const next = `${DB}_restore`;
  load(name, next);

  // 直前の控えと、控えより後に削除されたアカウント。
  // データベースごと失われた場合は、どちらもないので飛ばす
  const current = exists(DB);
  const before = current ? backup() : null;
  const since = takenAt(name)!.toISOString();
  const deleted =
    current && tablesOf(DB).includes("User")
      ? sql(DB, `SELECT id FROM "User" WHERE "deletedAt" > '${since}'`).map(([id]) => id)
      : [];
  process.env.DATABASE_URL = urlOf(next);
  execFileSync("npx prisma migrate deploy", { shell: true, stdio: "ignore" });
  const { prisma } = await import("../lib/db");
  const { eraseAccount } = await import("../lib/account-deletion");
  for (const id of deleted) await eraseAccount(id);
  // 控えの後に無効にしたログインと招待リンクが、復活しないようにする
  await prisma.$transaction([
    prisma.appSession.deleteMany(),
    prisma.user.updateMany({ data: { sessionVersion: { increment: 1 } } }),
    prisma.inviteToken.updateMany({ where: { revokedAt: null }, data: { revokedAt: new Date() } }),
  ]);
  await prisma.$disconnect();

  const previous = `${DB}_previous`;
  if (current) {
    sql("postgres", `DROP DATABASE IF EXISTS "${previous}"`);
    sql("postgres", `ALTER DATABASE "${DB}" RENAME TO "${previous}"`);
  }
  sql("postgres", `ALTER DATABASE "${next}" RENAME TO "${DB}"`);
  console.log(`復元しました。削除をやり直したアカウント: ${deleted.length}件`);
  if (before) console.log(`直前の状態は、データベース ${previous} と控え ${before} に残っています`);
  console.log("全員、ログインし直しが必要です。招待リンクは、管理者が発行し直してください");
}

// 削除したアカウントの番号が、サーバーの記録からしか分からない時のやり直し
async function erase(userId?: string) {
  if (!userId) throw new Error("利用者の番号を指定してください");
  process.env.DATABASE_URL = urlOf(DB);
  const { prisma } = await import("../lib/db");
  const { eraseAccount } = await import("../lib/account-deletion");
  await eraseAccount(userId);
  await prisma.$disconnect();
  console.log(`削除をやり直しました（いない利用者と削除済みの利用者には何もしません）: ${userId}`);
}

async function main() {
  const [command, file] = process.argv.slice(2);
  if (command === "backup") backup();
  else if (command === "verify") verify(file);
  else if (command === "restore") await restore(file);
  else if (command === "erase") await erase(file);
  else throw new Error("backup、verify、restore、erase のどれかを指定してください");
}

main().catch((error: { stderr?: string; message: string }) => {
  // Dockerの命令の失敗は、道具が出した理由を表示する
  console.error(`失敗しました: ${error.stderr?.trim() || error.message}`);
  process.exitCode = 1;
});
