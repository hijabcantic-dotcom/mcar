import { createClient, type Client, type InStatement, type InValue, type ResultSet } from '@libsql/client';

function rows<T>(result: ResultSet): T[] {
  return result.rows.map(row => Object.fromEntries(result.columns.map(column => [column, row[column]])) as T);
}

function result<T>(response: ResultSet) {
  return { results: rows<T>(response), meta: { changes: response.rowsAffected } };
}

export class Statement {
  constructor(private readonly client: Client, readonly query: InStatement) {}

  bind(...args: InValue[]) {
    const sql = typeof this.query === 'string' ? this.query : this.query.sql;
    return new Statement(this.client, { sql, args });
  }

  async first<T = Record<string, unknown>>() {
    return rows<T>(await this.client.execute(this.query))[0] ?? null;
  }

  async all<T = Record<string, unknown>>() {
    return result<T>(await this.client.execute(this.query));
  }

  async run() {
    return result(await this.client.execute(this.query));
  }
}

export class Database {
  constructor(private readonly client: Client) {}

  prepare(sql: string) {
    return new Statement(this.client, sql);
  }

  async batch(statements: Statement[]) {
    const responses = await this.client.batch(statements.map(statement => statement.query), 'write');
    return responses.map(response => result(response));
  }
}

let database: Database | undefined;

export function getDatabase() {
  const url = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;
  if (!url) return undefined;
  if (process.env.VERCEL === '1' && (!authToken || !(url.startsWith('libsql://') || url.startsWith('https://')))) {
    return undefined;
  }
  return database ??= new Database(createClient({ url, authToken }));
}
