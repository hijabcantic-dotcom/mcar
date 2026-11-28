import { createClient, type Client, type InStatement, type InValue, type ResultSet } from '@libsql/client';

function rows<T>(result: ResultSet): T[] {
  return result.rows.map(row => Object.fromEntries(result.columns.map(column => [column, row[column]])) as T);
}

function result<T>(response: ResultSet) {
  return { results: rows<T>(response), meta: { changes: response.rowsAffected } };
}

export class Statement {
  constructor(
    private readonly client: Client,
    readonly query: InStatement,
    private readonly ready: Promise<void>,
  ) {}

  bind(...args: InValue[]) {
    const sql = typeof this.query === 'string' ? this.query : this.query.sql;
    return new Statement(this.client, { sql, args }, this.ready);
  }

  async first<T = Record<string, unknown>>() {
    await this.ready;
    return rows<T>(await this.client.execute(this.query))[0] ?? null;
  }

  async all<T = Record<string, unknown>>() {
    await this.ready;
    return result<T>(await this.client.execute(this.query));
  }

  async run() {
    await this.ready;
    return result(await this.client.execute(this.query));
  }
}

export class Database {
  private readonly ready: Promise<void>;

  constructor(private readonly client: Client, localFile: boolean) {
    this.ready = localFile
      ? (async () => {
          await this.client.execute('PRAGMA journal_mode = WAL');
          await this.client.execute('PRAGMA synchronous = NORMAL');
          await this.client.execute('PRAGMA busy_timeout = 5000');
          await this.client.execute('PRAGMA foreign_keys = ON');
        })()
      : Promise.resolve();
  }

  prepare(sql: string) {
    return new Statement(this.client, sql, this.ready);
  }

  async batch(statements: Statement[]) {
    await this.ready;
    const responses = await this.client.batch(statements.map(statement => statement.query), 'write');
    return responses.map(response => result(response));
  }
}

let database: Database | undefined;

export function getDatabase() {
  const url = process.env.CRM_DATABASE_URL || process.env.TURSO_DATABASE_URL;
  const authToken = process.env.CRM_DATABASE_AUTH_TOKEN || process.env.TURSO_AUTH_TOKEN;
  if (!url) return undefined;
  if (process.env.VERCEL === '1' && (!authToken || !(url.startsWith('libsql://') || url.startsWith('https://')))) {
    return undefined;
  }
  const localFile = url.startsWith('file:');
  return database ??= new Database(createClient({ url, authToken }), localFile);
}
