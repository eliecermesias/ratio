import { prisma } from "../prisma.ts";
import nodemailer from "nodemailer";
type MailMessage={to:string;subject?:string;text?:string};
async function sendConfiguredMail(message:MailMessage){const transport=process.env.MAIL_TRANSPORT??"smtp";if(transport==="log"){if(process.env.NODE_ENV==="production")throw new Error("El transporte log no puede usarse en producción.");console.info("Correo outbox (modo log)",{to:message.to,subject:message.subject});return;}if(transport!=="smtp")throw new Error("MAIL_TRANSPORT debe ser smtp o log.");const host=process.env.SMTP_HOST,port=Number(process.env.SMTP_PORT??587);if(!host)throw new Error("Configura SMTP_HOST para enviar correo.");const client=nodemailer.createTransport({host,port,secure:process.env.SMTP_SECURE==="true",auth:process.env.SMTP_USER?{user:process.env.SMTP_USER,pass:process.env.SMTP_PASSWORD}:undefined});await client.sendMail({from:process.env.MAIL_FROM,to:message.to,subject:message.subject,text:message.text});}
export async function sendTransactionalMail(message: MailMessage) { await sendConfiguredMail(message); }
export async function deliverOutboxBatch(send:(message:MailMessage)=>Promise<void>=sendConfiguredMail){
 const events=await prisma.outboxEvent.findMany({where:{status:{in:["PENDING","FAILED"]},OR:[{nextAttemptAt:null},{nextAttemptAt:{lte:new Date()}}]},take:20,orderBy:{createdAt:"asc"}});let sent=0;
 for(const event of events){const claimed=await prisma.outboxEvent.updateMany({where:{id:event.id,status:{in:["PENDING","FAILED"]}},data:{status:"PROCESSING",attempts:{increment:1}}});if(!claimed.count)continue;
  try{const payload=event.payload as {subject?:string;text?:string};await send({to:event.recipient,subject:payload.subject,text:payload.text});await prisma.outboxEvent.update({where:{id:event.id},data:{status:"SENT",processedAt:new Date(),lastError:null}});sent++;
  }catch(error){const attempts=event.attempts+1;await prisma.outboxEvent.update({where:{id:event.id},data:{status:"FAILED",lastError:error instanceof Error?error.message:"Error de correo",nextAttemptAt:new Date(Date.now()+Math.min(24,2**attempts)*60*60*1000)}});}
 }
 return sent;
}
