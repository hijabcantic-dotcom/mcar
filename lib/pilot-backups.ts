import type { Database } from './database';
import {fail} from './business';
import {fingerprint} from './mail-crypto';
import type {BusinessState} from './types';
export type BackupRow={id:string;workspace_id:string;revision:number;data:string;reason:string;actor_user_id:string;created_at:number};
export function backupStatements(db:Database,w:{id:string;revision:number;data:string},actor:string,reason:string,mutation?:string){
 const id=crypto.randomUUID(),now=Date.now();
 const insert=mutation?db.prepare('INSERT INTO crm_business_backups(id,workspace_id,revision,data,reason,actor_user_id,created_at) SELECT ?,?,?,?,?,?,? FROM crm_workspaces WHERE id=? AND last_mutation=?').bind(id,w.id,w.revision,w.data,reason,actor,now,w.id,mutation):db.prepare('INSERT INTO crm_business_backups(id,workspace_id,revision,data,reason,actor_user_id,created_at) SELECT ?,id,revision,data,?,?,? FROM crm_workspaces WHERE id=?').bind(id,reason,actor,now,w.id);
 const trim=db.prepare('DELETE FROM crm_business_backups WHERE workspace_id=? AND id NOT IN(SELECT id FROM crm_business_backups WHERE workspace_id=? ORDER BY created_at DESC,id DESC LIMIT 20)').bind(w.id,w.id);
 return {id,statements:[insert,trim]};
}
export async function listBackups(db:Database,workspaceId:string){return (await db.prepare('SELECT id,revision,reason,created_at FROM crm_business_backups WHERE workspace_id=? ORDER BY created_at DESC,id DESC LIMIT 20').bind(workspaceId).all()).results;}
export async function readBackup(db:Database,workspaceId:string,id:string){const row=await db.prepare('SELECT * FROM crm_business_backups WHERE id=? AND workspace_id=?').bind(id,workspaceId).first<BackupRow>();if(!row)fail('NOT_FOUND',404);return row!;}
export async function downloadBackup(row:BackupRow){return {schema:'mcar-business-backup-v1',workspaceId:row.workspace_id,revision:row.revision,createdAt:row.created_at,checksum:await fingerprint(row.data),data:JSON.parse(row.data)};}
export function restoreBusiness(current:BusinessState,row:BackupRow,actor:{name:string;userId:string}){
 const old=JSON.parse(row.data) as BusinessState;
 if(old.sampleMode!==current.sampleMode)fail('BACKUP_MODE');
 if(JSON.stringify(old.invoices)!==JSON.stringify(current.invoices))fail('BACKUP_INVOICES');
 // Membership and active sales profiles are live authorization, never backup content.
 const restored={...old,employees:current.employees,pricing:current.pricing,audit:[{id:crypto.randomUUID(),at:Date.now(),actor:actor.name,key:'backupRestored',values:{backupId:row.id,actorUserId:actor.userId}},...current.audit]};
 const employees=new Set(restored.employees.map(e=>e.id));if(restored.leads.some(l=>l.owner&&!employees.has(l.owner)))fail('BACKUP_PROFILE');
 return restored;
}
