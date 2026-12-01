import { NextRequest,NextResponse } from "next/server";
import { deliverOutboxBatch } from "@/lib/catalog/outbox";
export async function POST(request:NextRequest){const expected=process.env.CATALOG_SYNC_TOKEN,supplied=request.headers.get("authorization")?.replace(/^Bearer\s+/,"");if(!expected||!supplied||supplied!==expected)return NextResponse.json({error:"No autorizado"},{status:401});const sent=await deliverOutboxBatch();return NextResponse.json({ok:true,sent});}
