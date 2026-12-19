import { after } from 'next/server';
import { handleExcelMigrationUpload } from '../../../lib/excel-migration-server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export function POST(request: Request) {
  return handleExcelMigrationUpload(request, after);
}
