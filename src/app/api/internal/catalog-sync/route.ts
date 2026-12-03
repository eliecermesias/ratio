import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { enqueueCatalogSynchronization } from "@/lib/catalog/sync";
import { deliverOutboxBatch } from "@/lib/catalog/outbox";
import { scheduledPeriod } from "@/lib/catalog/schedule";

export async function POST(request:NextRequest){
 const expected=process.env.CATALOG_SYNC_TOKEN;const supplied=request.headers.get("authorization")?.replace(/^Bearer\s+/i,"");if(!expected||!supplied||supplied!==expected)return NextResponse.json({error:"No autorizado"},{status:401});
 const schedule=await prisma.catalogSyncSchedule.findUnique({where:{id:1}});let runId:number|undefined;
 const periodKey=schedule?.enabled?scheduledPeriod(new Date(),schedule,schedule.timezone):undefined;
 if(periodKey){try{({runId}=await enqueueCatalogSynchronization({trigger:"AUTOMATIC",periodKey}));}catch{return NextResponse.json({error:"No fue posible encolar la sincronización."},{status:503});}}
 const emailsSent=await deliverOutboxBatch();return NextResponse.json({ok:true,runId,emailsSent});
}
