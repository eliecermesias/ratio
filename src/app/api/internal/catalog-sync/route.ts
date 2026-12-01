import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { synchronizeCatalog } from "@/lib/catalog/sync";
import { deliverOutboxBatch } from "@/lib/catalog/outbox";
import { scheduledPeriod } from "@/lib/catalog/schedule";

export async function POST(request:NextRequest){
 const expected=process.env.CATALOG_SYNC_TOKEN;const supplied=request.headers.get("authorization")?.replace(/^Bearer\s+/i,"");if(!expected||!supplied||supplied!==expected)return NextResponse.json({error:"No autorizado"},{status:401});
 const schedule=await prisma.catalogSyncSchedule.findUnique({where:{id:"default"}});let runId:string|undefined;
 const periodKey=schedule?scheduledPeriod(new Date(),schedule,schedule.timezone):undefined;
 if(periodKey){try{runId=await synchronizeCatalog({trigger:"AUTOMATIC",periodKey});}catch(error){return NextResponse.json({error:error instanceof Error?error.message:"Sincronización fallida"},{status:502});}}
 const emailsSent=await deliverOutboxBatch();return NextResponse.json({ok:true,runId,emailsSent});
}
