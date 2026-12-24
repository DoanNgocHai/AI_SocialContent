import {PGlite} from '@electric-sql/pglite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const db=new PGlite()
for(const f of ['bootstrap','guards'])await db.exec(readFileSync('specs/'+f+'.sql','utf8'))
const reject=async(q,code)=>assert.rejects(db.exec(q),err=>err.code===code)
await db.exec(`
INSERT INTO "Workspace"(id,name) VALUES ('a','A'),('b','B');
INSERT INTO "Channel"(id,"workspaceId","updatedAt",platform,"externalId",name,status,capabilities)
SELECT 'ch'||i,'a',now(),'mock','external'||i,'kênh '||i,'active','{}' FROM generate_series(1,3)i;
INSERT INTO "Campaign"(id,"workspaceId","updatedAt",topic,timezone,"startDate",days,config,status) VALUES ('c','a',now(),'Nấu ăn','Asia/Ho_Chi_Minh','2027-01-01',30,'{}','draft');
INSERT INTO "Content"(id,"workspaceId","updatedAt","campaignId",slot,variant,topic) SELECT 'v'||i,'a',now(),'c','s'||i,'shared','Món '||i FROM generate_series(1,30)i;
INSERT INTO "Revision"(id,"workspaceId","updatedAt","contentId",version,status,script) VALUES ('r','a',now(),'v1',1,'APPROVED','{}');
INSERT INTO "Delivery"(id,"workspaceId","updatedAt","contentId","channelId","slotId","scheduledAt",status)
SELECT 'd'||i||'-'||j,'a',now(),'v'||i,'ch'||j,'s'||i, timestamp '2027-01-01 11:30:00'+(i-1)*interval '1 day','PLANNED' FROM generate_series(1,30)i CROSS JOIN generate_series(1,3)j;
`)
assert.equal((await db.query('SELECT count(*)::int AS n FROM "Delivery"')).rows[0].n,90)
await reject(`UPDATE "Delivery" SET "revisionId"='r' WHERE id='d2-1'`,'23503')
await reject(`UPDATE "Delivery" SET status='SCHEDULED' WHERE id='d1-1'`,'23514')
await reject(`UPDATE "Delivery" SET "workspaceId"='b' WHERE id='d1-1'`,'23503')
await reject(`UPDATE "Delivery" SET "slotId"='s2' WHERE id='d1-1'`,'23505')
await db.exec(`UPDATE "Delivery" SET status='SCHEDULED',"revisionId"='r' WHERE id='d1-1'`)
await reject(`INSERT INTO "BudgetLimit" ("workspaceId","scopeKey",currency,"startsAt","endsAt","limitMinor","reservedMinor") VALUES ('a','ws','VND',now(),now()+interval '1 day',1,2)`,'23514')
console.log('PASS · 30 × 3, valid schedule, five negative cases')
await db.close()
