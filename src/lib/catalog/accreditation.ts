export function accreditationState(record:{status:string;startsAt:Date;expiresAt:Date},now=new Date()){
 if(record.status==="REVOKED")return "REVOCADA";
 if(record.status==="INACTIVE")return "NO VIGENTE";
 if(now<record.startsAt)return "PROGRAMADA";
 if(now>record.expiresAt||record.status==="EXPIRED")return "VENCIDA";
 return "VIGENTE";
}
