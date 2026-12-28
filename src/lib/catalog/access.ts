import { redirect } from "next/navigation.js";
import { prisma } from "../prisma.ts";
async function getAuthSession(){const { auth } = await import("../../auth.ts");return auth();}
export async function requireUser(){const session=await getAuthSession();if(!session?.user?.id)redirect("/auth");return Number(session.user.id);}
export async function hasPermission(userId:number, permission:string){return Boolean(await prisma.userGlobalRole.findFirst({where:{userId,role:{permissions:{some:{permission:{code:permission}}}}},select:{userId:true}}));}
export async function requirePermission(permission:string){const userId=await requireUser();if(!await hasPermission(userId,permission)){await prisma.auditEvent.create({data:{actorId:userId,action:"ACCESS_DENIED",resourceType:"Permission",resourceId:permission,result:"DENIED"}});throw new Error("No tienes permiso para realizar esta acción.");}return userId;}
export async function isSuperadmin(userId:number){return Boolean(await prisma.userGlobalRole.findFirst({where:{userId,role:{code:"SUPERADMIN"}},select:{userId:true}}));}
export async function isPlatformOperator(userId:number){return process.env.NODE_ENV !== "production" && userId === 1 || Boolean(await prisma.userGlobalRole.findFirst({where:{userId,role:{code:{in:["SUPERADMIN","DEVELOPER"]}}},select:{userId:true}}));}
export async function requireSuperadmin(){const userId=await requireUser();if(!await isSuperadmin(userId)){await prisma.auditEvent.create({data:{actorId:userId,action:"ACCESS_DENIED",resourceType:"Role",resourceId:"SUPERADMIN",result:"DENIED"}});throw new Error("Solo el superadministrador puede realizar esta acción.");}return userId;}
