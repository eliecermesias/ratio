export function scheduledPeriod(now:Date,schedule:{enabled:boolean;januaryDay:number;julyDay:number},timeZone="America/Bogota"){
 if(!schedule.enabled)return undefined;
 const parts=new Intl.DateTimeFormat("en-CA",{timeZone,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now);
 const get=(key:string)=>parts.find(part=>part.type===key)?.value??"";const year=get("year"),month=Number(get("month")),day=Number(get("day"));
 if(month===1&&day>=schedule.januaryDay)return `${year}-01`;
 if(month===7&&day>=schedule.julyDay)return `${year}-07`;
 return undefined;
}
