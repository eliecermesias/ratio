"use client";

import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import Swal from "sweetalert2";
import { AcademicCapIcon, EyeIcon, PowerIcon, TrashIcon } from "@heroicons/react/24/outline";
import { ActionMenu } from "@/components/action-menu";
import { CheckControl, RadioControl } from "@/components/selection-controls";
import { permanentlyDeleteAffiliation, permanentlyDeleteAffiliations, permanentlyDeleteProgramAffiliation, permanentlyDeleteProgramAffiliations, reactivateAffiliation, reactivateAffiliations, reactivateProgram, reactivatePrograms, selectAffiliations, setActiveInstitution, withdrawAffiliation, withdrawAffiliations } from "@/app/configuracion/instituciones/actions";
import { programCodeLabel } from "@/lib/catalog/labels";



type Program = {
  id:string; sniesCode:string; officialName:string; localNameOverride:string|null;
  academicLevel:string; modality:string;
  curricularConfiguration:{periodCount:number}|null;
  offeringLocations:{departmentName:string;municipalityName:string}[];
};
type AssociatedInstitution = {
  institutionId:string;
  officialName:string;
  shortName:string|null;
  sniesCode:string;
  campusType:string;
  parentName:string|null;
  municipalityName:string;
  departmentName:string;
  programs:Program[];
};
type ArchivedInstitution = { institutionId:string; officialName:string; sniesCode:string; programs:{id:string;officialName:string;sniesCode:string}[] };
type ArchivedProgram = { institutionId:string; institutionName:string; id:string; officialName:string; sniesCode:string };

export function AssociatedInstitutionsContext({
  institutions,activeInstitutionId,catalogInstitutionIds,initiallySelectedProgramIds,archivedInstitutions,archivedPrograms,
}:{
  institutions:AssociatedInstitution[];activeInstitutionId:string|null;catalogInstitutionIds:string[];initiallySelectedProgramIds:string[];archivedInstitutions:ArchivedInstitution[];archivedPrograms:ArchivedProgram[];
}) {
  const [selectedPrograms,setSelectedPrograms]=useState(()=>new Set(initiallySelectedProgramIds));
  const [modalInstitutionId,setModalInstitutionId]=useState<string|null>(null);
  const [modalMode,setModalMode]=useState<"view"|"select">("view");
  const [programQuery,setProgramQuery]=useState("");
  const [programCity,setProgramCity]=useState("");
  const [showSuggestions,setShowSuggestions]=useState(false);
  const [programPage,setProgramPage]=useState(1);
  const [programPageSize,setProgramPageSize]=useState(10);
  const [savingPrograms,setSavingPrograms]=useState(false);
  const [selectedInstitutionIds,setSelectedInstitutionIds]=useState(()=>new Set<string>());
  const [selectedInactiveInstitutionIds,setSelectedInactiveInstitutionIds]=useState(()=>new Set<string>());
  const [selectedInactiveProgramIds,setSelectedInactiveProgramIds]=useState(()=>new Set<string>());
  const [savingBulk,setSavingBulk]=useState(false);
  const programDialog=useRef<HTMLDialogElement>(null);
  const modalInstitution=institutions.find(institution=>institution.institutionId===modalInstitutionId)??null;
  const programs=useMemo(()=>modalInstitution?.programs??[],[modalInstitution]);
  const modalPrograms=useMemo(()=>modalMode==="view"?programs.filter(program=>selectedPrograms.has(program.id)):programs,[modalMode,programs,selectedPrograms]);
  const cities=useMemo(()=>[...new Set(modalPrograms.flatMap(program=>program.offeringLocations.map(place=>place.municipalityName)))].sort((a,b)=>a.localeCompare(b,"es")),[modalPrograms]);
  const suggestions=useMemo(()=>{const needle=programQuery.trim().toLocaleLowerCase("es");return needle.length<2?[]:modalPrograms.filter(program=>(program.localNameOverride??program.officialName).toLocaleLowerCase("es").includes(needle)).slice(0,8);},[modalPrograms,programQuery]);
  const filteredPrograms=useMemo(()=>{const needle=programQuery.trim().toLocaleLowerCase("es");return modalPrograms.filter(program=>{const name=(program.localNameOverride??program.officialName).toLocaleLowerCase("es");return (!needle||name.includes(needle))&&(!programCity||program.offeringLocations.some(place=>place.municipalityName===programCity));});},[modalPrograms,programQuery,programCity]);
  const hasProgramSearch=programQuery.trim().length>0;
  const programPageCount=Math.max(1,Math.ceil(filteredPrograms.length/programPageSize));
  const visiblePrograms=filteredPrograms.slice((programPage-1)*programPageSize,programPage*programPageSize);
  const firstProgram=filteredPrograms.length?(programPage-1)*programPageSize+1:0;
  const lastProgram=Math.min(programPage*programPageSize,filteredPrograms.length);
  const selectedCount=(institutionId:string)=>institutions.find(i=>i.institutionId===institutionId)?.programs.filter(program=>selectedPrograms.has(program.id)).length??0;
  const allAssociatedSelected=institutions.length>0&&institutions.every(institution=>selectedInstitutionIds.has(institution.institutionId));
  const modalProgramRemovals=modalInstitution?.programs.filter(program=>initiallySelectedProgramIds.includes(program.id)&&!selectedPrograms.has(program.id)).length??0;
  const modalProgramAdditions=modalInstitution?.programs.filter(program=>!initiallySelectedProgramIds.includes(program.id)&&selectedPrograms.has(program.id)).length??0;

  useEffect(()=>{const dialog=programDialog.current;if(!dialog)return;if(modalInstitutionId&&!dialog.open)dialog.showModal();else if(!modalInstitutionId&&dialog.open)dialog.close();},[modalInstitutionId]);

  function toggleProgram(id:string,checked:boolean){setSelectedPrograms(current=>{const next=new Set(current);if(checked)next.add(id);else next.delete(id);return next;});}
  function deactivateFilteredPrograms(){setSelectedPrograms(current=>{const next=new Set(current);for(const program of filteredPrograms)if(initiallySelectedProgramIds.includes(program.id))next.delete(program.id);return next;});}
  function openPrograms(institutionId:string,mode:"view"|"select"){setProgramQuery("");setProgramCity("");setProgramPage(1);setModalMode(mode);setModalInstitutionId(institutionId);}
  function closeProgramDialog(){if(programDialog.current?.open)programDialog.current.close();setModalInstitutionId(null);}
  function cancelProgramChanges(){if(modalMode==="select")setSelectedPrograms(new Set(initiallySelectedProgramIds));closeProgramDialog();}

  async function showFailure(){await Swal.fire({icon:"error",title:"No se pudo completar",text:"No se aplicaron cambios. Intenta de nuevo y, si el problema continúa, contacta al administrador."});}
  async function handleWithdraw(institution:AssociatedInstitution){
    const alternatives=institutions.filter(other=>other.institutionId!==institution.institutionId&&other.programs.some(program=>selectedPrograms.has(program.id)));
    const needsReplacement=activeInstitutionId===institution.institutionId&&alternatives.length>0;
    const answer=await Swal.fire({title:"¿Desactivar esta institución?",text:"Saldrá de Mis instituciones activas. Sus programas seguirán asociados a esta IES y quedarán desactivados en cascada; no se reasignarán. El catálogo oficial y tus datos académicos se conservan.",icon:"warning",showCancelButton:true,confirmButtonText:"Desactivar",cancelButtonText:"Cancelar",confirmButtonColor:"#a94335",...(needsReplacement?{input:"select" as const,inputOptions:Object.fromEntries(alternatives.map(item=>[item.institutionId,item.officialName])),inputPlaceholder:"Elige el nuevo contexto activo",inputLabel:"Esto solo cambia el contexto; no mueve programas",inputValidator:(value:string)=>value?undefined:"Selecciona una institución con programas activos."}:{})});
    if(!answer.isConfirmed)return;
    try{const data=new FormData();data.set("institutionId",institution.institutionId);if(answer.value)data.set("replacementInstitutionId",answer.value);await withdrawAffiliation(data);await Swal.fire({icon:"success",title:"Institución desactivada",text:"La IES y sus programas permanecen vinculados entre sí, pero fuera de tus asociaciones activas. Puedes reactivarlos desde la lista colapsable."});}
    catch{await showFailure();}
  }
  async function handleReactivateInstitution(institution:ArchivedInstitution){
    const answer=await Swal.fire({title:"¿Reactivar esta institución?",text:`Se restaurará la asociación y los programas que tenías vinculados en ${institution.officialName}.`,icon:"question",showCancelButton:true,confirmButtonText:"Reactivar",cancelButtonText:"Cancelar"});if(!answer.isConfirmed)return;
    try{const data=new FormData();data.set("institutionId",institution.institutionId);const result=await reactivateAffiliation(data);await Swal.fire({icon:"success",title:"Institución reactivada",text:`Se reactivó la IES y ${result.restoredPrograms} programa(s) que quedaron desactivados en cascada.`});}catch{await showFailure();}
  }
  async function handleReactivateProgram(program:ArchivedProgram){
    const answer=await Swal.fire({title:"¿Reactivar este programa?",text:`${program.officialName} volverá a tus programas asociados en ${program.institutionName}.`,icon:"question",showCancelButton:true,confirmButtonText:"Reactivar",cancelButtonText:"Cancelar"});if(!answer.isConfirmed)return;
    try{const data=new FormData();data.set("institutionId",program.institutionId);data.set("programId",program.id);await reactivateProgram(data);await Swal.fire({icon:"success",title:"Programa reactivado",text:`${program.officialName} ya está disponible en tus programas asociados.`});}catch{await showFailure();}
  }
  async function handleDeleteInstitution(institution:{institutionId:string;officialName:string}){
    const alternatives=institutions.filter(other=>other.institutionId!==institution.institutionId&&other.programs.some(program=>selectedPrograms.has(program.id)));
    const needsReplacement=activeInstitutionId===institution.institutionId&&alternatives.length>0;
    const answer=await Swal.fire({title:"¿Eliminar esta IES de tu espacio?",text:`Se eliminarán tu vínculo con ${institution.officialName}, sus programas asociados y los datos académicos que hayas creado para esta institución. La IES y sus programas seguirán en el catálogo maestro MEN/SNIES. Esta acción no se puede deshacer.`,icon:"warning",showCancelButton:true,confirmButtonText:"Eliminar definitivamente",cancelButtonText:"Conservar",confirmButtonColor:"#a12e25",...(needsReplacement?{input:"select" as const,inputOptions:Object.fromEntries(alternatives.map(item=>[item.institutionId,item.officialName])),inputPlaceholder:"Elige el nuevo contexto activo",inputLabel:"Esto solo cambia el contexto; no mueve programas",inputValidator:(value:string)=>value?undefined:"Selecciona una institución con programas activos."}:{})});if(!answer.isConfirmed)return;
    try{const data=new FormData();data.set("institutionId",institution.institutionId);if(answer.value)data.set("replacementInstitutionId",String(answer.value));await permanentlyDeleteAffiliation(data);await Swal.fire({icon:"success",title:"IES eliminada de tu espacio",text:"Se eliminaron tus asociaciones y datos académicos propios. El catálogo maestro permanece intacto."});}catch{await showFailure();}
  }
  function eligibleContextAlternatives(excludedIds:string[]){return institutions.filter(item=>!excludedIds.includes(item.institutionId)&&item.programs.some(program=>selectedPrograms.has(program.id)));}
  async function handleBulkAffiliationAction(action:"deactivate"|"delete"){
    const institutionIds=[...selectedInstitutionIds];if(!institutionIds.length||savingBulk)return;
    const alternatives=eligibleContextAlternatives(institutionIds);
    const needsReplacement=activeInstitutionId!==null&&institutionIds.includes(activeInstitutionId)&&alternatives.length>0;
    const deleting=action==="delete";
    const answer=await Swal.fire({title:deleting?`¿Eliminar ${institutionIds.length} IES de tu espacio?`:`¿Desactivar ${institutionIds.length} IES?`,text:deleting?"Se eliminarán tus asociaciones, programas vinculados y datos académicos propios de las IES seleccionadas. El catálogo MEN/SNIES no se modificará. Esta acción no se puede deshacer.":"Las IES seleccionadas saldrán de tus instituciones activas. Sus programas quedarán desactivados en cascada y vinculados a su IES original; no se reasignarán.",icon:"warning",showCancelButton:true,confirmButtonText:deleting?"Eliminar definitivamente":"Desactivar seleccionadas",cancelButtonText:"Cancelar",confirmButtonColor:deleting?"#a12e25":"#a94335",...(needsReplacement?{input:"select" as const,inputOptions:Object.fromEntries(alternatives.map(item=>[item.institutionId,item.officialName])),inputPlaceholder:"Elige el nuevo contexto activo",inputLabel:"Esto solo cambia el contexto; no mueve programas",inputValidator:(value:string)=>value?undefined:"Selecciona una institución con programas activos."}:{})});
    if(!answer.isConfirmed)return;
    setSavingBulk(true);try{const data=new FormData();for(const institutionId of institutionIds)data.append("institutionId",institutionId);if(answer.value)data.set("replacementInstitutionId",String(answer.value));let text:string;if(deleting){const result=await permanentlyDeleteAffiliations(data);text=`Se eliminaron ${result.count} asociaciones y sus datos académicos propios. El catálogo oficial permanece intacto.`;}else{const result=await withdrawAffiliations(data);text=`Se desactivaron ${result.count} IES y ${result.programCount} programas vinculados, sin reasignarlos.`;}setSelectedInstitutionIds(new Set());await Swal.fire({icon:"success",title:deleting?"IES eliminadas de tu espacio":"IES desactivadas",text});}catch{await showFailure();}finally{setSavingBulk(false);}
  }
  async function handleBulkReactivateInstitutions(){const ids=[...selectedInactiveInstitutionIds];if(!ids.length||savingBulk)return;const answer=await Swal.fire({title:`¿Reactivar ${ids.length} IES?`,text:"Se reactivarán las instituciones seleccionadas y todos los programas que siguen asociados a cada una.",icon:"question",showCancelButton:true,confirmButtonText:"Reactivar seleccionadas",cancelButtonText:"Cancelar"});if(!answer.isConfirmed)return;setSavingBulk(true);try{const data=new FormData();for(const id of ids)data.append("institutionId",id);const result=await reactivateAffiliations(data);setSelectedInactiveInstitutionIds(new Set());await Swal.fire({icon:"success",title:"IES reactivadas",text:`Se reactivaron ${result.count} IES y ${result.programCount} programas asociados.`});}catch{await showFailure();}finally{setSavingBulk(false);}}
  async function handleBulkDeleteInactiveInstitutions(){const ids=[...selectedInactiveInstitutionIds];if(!ids.length||savingBulk)return;const answer=await Swal.fire({title:`¿Eliminar ${ids.length} IES definitivamente?`,text:"Se eliminarán las asociaciones personales seleccionadas, sus programas vinculados y los datos académicos propios. El catálogo MEN/SNIES se conserva. Esta acción no se puede deshacer.",icon:"warning",showCancelButton:true,confirmButtonText:"Eliminar definitivamente",cancelButtonText:"Conservar",confirmButtonColor:"#a12e25"});if(!answer.isConfirmed)return;setSavingBulk(true);try{const data=new FormData();for(const id of ids)data.append("institutionId",id);const result=await permanentlyDeleteAffiliations(data);setSelectedInactiveInstitutionIds(new Set());await Swal.fire({icon:"success",title:"IES eliminadas",text:`Se eliminaron ${result.count} asociaciones y sus datos académicos propios. El catálogo oficial sigue intacto.`});}catch{await showFailure();}finally{setSavingBulk(false);}}
  async function handleBulkInactiveProgramAction(action:"reactivate"|"delete"){const ids=[...selectedInactiveProgramIds];if(!ids.length||savingBulk)return;const deleting=action==="delete";const answer=await Swal.fire({title:deleting?`¿Eliminar ${ids.length} programas definitivamente?`:`¿Reactivar ${ids.length} programas?`,text:deleting?"Se eliminarán las asociaciones seleccionadas y los datos académicos propios de esos programas. El catálogo MEN/SNIES no se modifica; esta acción no se puede deshacer.":"Los programas seleccionados volverán a estar activos en sus IES actuales.",icon:deleting?"warning":"question",showCancelButton:true,confirmButtonText:deleting?"Eliminar definitivamente":"Reactivar seleccionados",cancelButtonText:deleting?"Conservar":"Cancelar",...(deleting?{confirmButtonColor:"#a12e25"}:{})});if(!answer.isConfirmed)return;setSavingBulk(true);try{const data=new FormData();for(const id of ids)data.append("programId",id);let count:number;if(deleting){const result=await permanentlyDeleteProgramAffiliations(data);count=result.count;}else{const result=await reactivatePrograms(data);count=result.count;}setSelectedInactiveProgramIds(new Set());await Swal.fire({icon:"success",title:deleting?"Programas eliminados":"Programas reactivados",text:`Se ${deleting?"eliminaron":"reactivaron"} ${count} programas.`});}catch{await showFailure();}finally{setSavingBulk(false);}}
  async function handleDeleteProgram(program:ArchivedProgram){
    const answer=await Swal.fire({title:"¿Eliminar este programa de tu espacio?",text:`Se eliminarán tu vínculo con ${program.officialName} y los datos académicos que hayas creado para este programa. El programa seguirá en el catálogo maestro MEN/SNIES. Esta acción no se puede deshacer.`,icon:"warning",showCancelButton:true,confirmButtonText:"Eliminar definitivamente",cancelButtonText:"Conservar",confirmButtonColor:"#a12e25"});if(!answer.isConfirmed)return;
    try{const data=new FormData();data.set("institutionId",program.institutionId);data.set("programId",program.id);await permanentlyDeleteProgramAffiliation(data);await Swal.fire({icon:"success",title:"Programa eliminado de tu espacio",text:"Se eliminaron tu asociación y datos académicos propios. El catálogo maestro permanece intacto."});}catch{await showFailure();}
  }
  async function savePrograms(event:FormEvent<HTMLFormElement>){
    event.preventDefault();if(!modalInstitution)return;
    const form=event.currentTarget;
    const removed=programs.filter(program=>initiallySelectedProgramIds.includes(program.id)&&!selectedPrograms.has(program.id));
    if(removed.length){const answer=await Swal.fire({title:"¿Desactivar programas?",text:`Se desactivarán ${removed.length} programa(s) de esta IES. Seguirán vinculados a ella y no se reasignarán.`,icon:"warning",showCancelButton:true,confirmButtonText:"Desactivar programas",cancelButtonText:"Cancelar",confirmButtonColor:"#a94335"});if(!answer.isConfirmed)return;}
    const needsPeriodCount=programs.filter(program=>selectedPrograms.has(program.id)&&(!program.curricularConfiguration||program.curricularConfiguration.periodCount<1));
    for(const program of needsPeriodCount){
      const answer=await Swal.fire({title:"Configura la malla curricular",text:`¿Cuántos semestres o periodos curriculares tiene ${program.localNameOverride??program.officialName}?`,input:"number",inputAttributes:{min:"1",max:"20",step:"1"},inputLabel:"Cantidad de periodos",showCancelButton:true,confirmButtonText:"Continuar",cancelButtonText:"Cancelar",inputValidator:(value:string)=>Number(value)>=1&&Number(value)<=20?undefined:"Indica un número entre 1 y 20."});
      if(!answer.isConfirmed)return;
      form.set(`periodCount_${program.id}`,String(answer.value));
    }
    setSavingPrograms(true);try{await selectAffiliations(new FormData(form));closeProgramDialog();await Swal.fire({icon:"success",title:"Programas actualizados",text:removed.length?"Los programas desactivados siguen asociados a su IES y no se reasignaron.":"Se actualizó tu selección sin modificar el catálogo maestro."});}catch{await showFailure();}finally{setSavingPrograms(false);}
  }

  const programGrid=(selectable:boolean)=><><div className="program-dialog-table-wrap"><table className="program-dialog-table"><thead><tr>{selectable&&<th>En mi catálogo</th>}<th>Nombre del programa</th><th>SNIES</th><th>Nivel</th><th>Modalidad</th><th>Ciudad(es)</th></tr></thead><tbody>{visiblePrograms.map(program=><tr key={program.id}>{selectable&&<td><CheckControl label={`Asociar ${program.localNameOverride??program.officialName}`} checked={selectedPrograms.has(program.id)} onChange={checked=>toggleProgram(program.id,checked)} /></td>}<td><strong>{program.localNameOverride??program.officialName}</strong></td><td>{programCodeLabel(program.sniesCode)}</td><td>{program.academicLevel}</td><td>{program.modality}</td><td>{program.offeringLocations.map(place=>`${place.municipalityName}, ${place.departmentName}`).join(" · ")||"No informada"}</td></tr>)}{filteredPrograms.length===0&&<tr><td colSpan={selectable?6:5} className="program-dialog-empty">{modalMode==="view"?"No hay programas asociados a esta institución.":"No hay programas que coincidan con esos filtros."}</td></tr>}</tbody></table></div>{filteredPrograms.length>0&&<nav className="catalog-grid-pagination program-grid-pagination" aria-label="Paginación de programas"><span>Mostrando {firstProgram}–{lastProgram} de {filteredPrograms.length} programas</span><div className="catalog-page-size"><label htmlFor="catalog-program-page-size">Filas por página</label><select id="catalog-program-page-size" value={programPageSize} onChange={event=>{setProgramPageSize(Number(event.target.value));setProgramPage(1);}}><option value={10}>10</option><option value={25}>25</option><option value={50}>50</option><option value={100}>100</option></select></div><div className="catalog-page-controls"><button type="button" disabled={programPage<=1} onClick={()=>setProgramPage(value=>Math.max(1,value-1))}>Anterior</button><span>Página {programPage} de {programPageCount}</span><button type="button" disabled={programPage>=programPageCount} onClick={()=>setProgramPage(value=>Math.min(programPageCount,value+1))}>Siguiente</button></div></nav>}</>;

  return <section className="associated-institutions-panel" aria-labelledby="associated-institutions-title">
    <header><div><p className="eyebrow">Contexto académico</p><h2 id="associated-institutions-title">Mis instituciones asociadas</h2><p>Selecciona el contexto activo y administra los programas vinculados a cada sede.</p></div><span>{institutions.length} vinculadas</span></header>
    {institutions.length===0?<div className="associated-institutions-empty"><p>Aún no tienes instituciones asociadas. Agrégalas a tu catálogo y guárdalo; aquí aparecerán para que puedas consultar y seleccionar sus programas académicos.</p><a className="button button-secondary" href="#catalogo-instituciones">Buscar instituciones</a></div>:<>
    <div className="affiliation-removal-note"><strong>¿Ya no trabajas en una institución?</strong><span>Desactívala de tu lista. El catálogo oficial no se modifica; tus programas permanecerán asociados a la IES y se desactivarán en cascada.</span></div>
    <form action={setActiveInstitution}>
      {selectedInstitutionIds.size>0&&<div className="associated-bulk-toolbar" role="toolbar" aria-label="Acciones en bloque"><span>{selectedInstitutionIds.size} seleccionada(s)</span><button type="button" className="affiliation-withdraw-button" disabled={savingBulk} onClick={()=>handleBulkAffiliationAction("deactivate")}>Desactivar seleccionadas</button><button type="button" className="affiliation-delete-button" disabled={savingBulk} onClick={()=>handleBulkAffiliationAction("delete")}>Eliminar seleccionadas</button></div>}
      <div className="associated-institutions-scroll"><table className="associated-institutions-table"><thead><tr><th scope="col"><CheckControl label="Seleccionar todas las instituciones asociadas" checked={allAssociatedSelected} onChange={checked=>setSelectedInstitutionIds(checked?new Set(institutions.map(institution=>institution.institutionId)):new Set())}/></th><th scope="col">Activa</th><th scope="col">Institución</th><th scope="col">Ciudad</th><th scope="col">Sede</th><th scope="col">SNIES</th><th scope="col">Acciones</th></tr></thead><tbody>{institutions.map(institution=><tr key={institution.institutionId} className={activeInstitutionId===institution.institutionId?"is-active-context":""}>
        <td data-label="Seleccionar"><CheckControl label={`Seleccionar ${institution.officialName} para acción en bloque`} checked={selectedInstitutionIds.has(institution.institutionId)} onChange={checked=>setSelectedInstitutionIds(current=>{const next=new Set(current);if(checked)next.add(institution.institutionId);else next.delete(institution.institutionId);return next;})}/></td>
        <td data-label="Activa"><RadioControl name="institutionId" value={institution.institutionId} label={`Usar ${institution.officialName} como contexto`} checked={activeInstitutionId===institution.institutionId} onChange={()=>document.querySelector<HTMLFormElement>(".associated-institutions-panel form")?.requestSubmit()}/></td>
        <td data-label="Institución"><strong>{institution.officialName}</strong>{institution.shortName&&<small>{institution.shortName}</small>}</td>
        <td data-label="Ciudad">{institution.municipalityName}<small>{institution.departmentName}</small></td>
        <td data-label="Sede">{institution.campusType==="PRINCIPAL"?"Principal":`Seccional de ${institution.parentName??"IES principal"}`}</td>
        <td data-label="SNIES">{institution.sniesCode}</td>
        <td data-label="Acciones"><ActionMenu label={institution.officialName} actions={[
          { label: "Ver programas", icon: <EyeIcon aria-hidden="true" />, onSelect: () => openPrograms(institution.institutionId, "view") },
          { label: "Seleccionar programas", icon: <AcademicCapIcon aria-hidden="true" />, onSelect: () => openPrograms(institution.institutionId, "select") },
          { label: "Desactivar", icon: <PowerIcon aria-hidden="true" />, onSelect: () => { void handleWithdraw(institution); }, variant: "warning", dividerBefore: true },
          { label: "Eliminar", icon: <TrashIcon aria-hidden="true" />, onSelect: () => { void handleDeleteInstitution(institution); }, variant: "danger" },
        ]} /></td>
      </tr>)}</tbody></table></div>
    </form>
    </>}
    {(archivedInstitutions.length>0||archivedPrograms.length>0)&&<details className="archived-affiliations"><summary><span>IES y programas desactivados</span><span className="archived-affiliations-count">{archivedInstitutions.length+archivedPrograms.length}</span></summary><div className="archived-affiliations-content"><header><div><p>Estas asociaciones no aparecen en tus instituciones activas. Puedes reactivarlas cuando las necesites.</p></div></header>
      {archivedInstitutions.length>0&&<div className="archived-affiliations-list"><div className="archived-list-heading"><h4>Instituciones</h4><CheckControl label="Seleccionar todas las IES desactivadas" caption="Seleccionar todas" className="institution-check-with-caption" checked={archivedInstitutions.length>0&&archivedInstitutions.every(item=>selectedInactiveInstitutionIds.has(item.institutionId))} onChange={checked=>setSelectedInactiveInstitutionIds(checked?new Set(archivedInstitutions.map(item=>item.institutionId)):new Set())}/></div>{selectedInactiveInstitutionIds.size>0&&<div className="associated-bulk-toolbar"><span>{selectedInactiveInstitutionIds.size} seleccionada(s)</span><button type="button" className="affiliation-reactivate-button" disabled={savingBulk} onClick={handleBulkReactivateInstitutions}>Reactivar seleccionadas</button><button type="button" className="affiliation-delete-button" disabled={savingBulk} onClick={handleBulkDeleteInactiveInstitutions}>Eliminar seleccionadas</button></div>}{archivedInstitutions.map(institution=><article key={institution.institutionId}><div className="archived-item-main"><CheckControl label={`Seleccionar ${institution.officialName} para reactivación en bloque`} checked={selectedInactiveInstitutionIds.has(institution.institutionId)} onChange={checked=>setSelectedInactiveInstitutionIds(current=>{const next=new Set(current);if(checked)next.add(institution.institutionId);else next.delete(institution.institutionId);return next;})}/><div><strong>{institution.officialName}</strong><small>SNIES {institution.sniesCode} · {institution.programs.length} programa(s) desactivados</small></div></div><div className="archived-affiliation-actions"><button type="button" className="affiliation-reactivate-button" onClick={()=>handleReactivateInstitution(institution)}>Reactivar institución</button><button type="button" className="affiliation-delete-button" onClick={()=>handleDeleteInstitution(institution)}>Eliminar definitivamente</button></div></article>)}</div>}
      {archivedPrograms.length>0&&<div className="archived-affiliations-list"><div className="archived-list-heading"><h4>Programas</h4><CheckControl label="Seleccionar todos los programas desactivados" caption="Seleccionar todos" className="institution-check-with-caption" checked={archivedPrograms.length>0&&archivedPrograms.every(item=>selectedInactiveProgramIds.has(item.id))} onChange={checked=>setSelectedInactiveProgramIds(checked?new Set(archivedPrograms.map(item=>item.id)):new Set())}/></div>{selectedInactiveProgramIds.size>0&&<div className="associated-bulk-toolbar"><span>{selectedInactiveProgramIds.size} seleccionado(s)</span><button type="button" className="affiliation-reactivate-button" disabled={savingBulk} onClick={()=>handleBulkInactiveProgramAction("reactivate")}>Reactivar seleccionados</button><button type="button" className="affiliation-delete-button" disabled={savingBulk} onClick={()=>handleBulkInactiveProgramAction("delete")}>Eliminar seleccionados</button></div>}{archivedPrograms.map(program=><article key={program.id}><div className="archived-item-main"><CheckControl label={`Seleccionar ${program.officialName} para acción en bloque`} checked={selectedInactiveProgramIds.has(program.id)} onChange={checked=>setSelectedInactiveProgramIds(current=>{const next=new Set(current);if(checked)next.add(program.id);else next.delete(program.id);return next;})}/><div><strong>{program.officialName}</strong><small>{program.institutionName} · SNIES {programCodeLabel(program.sniesCode)}</small></div></div><div className="archived-affiliation-actions"><button type="button" className="affiliation-reactivate-button" onClick={()=>handleReactivateProgram(program)}>Reactivar programa</button><button type="button" className="affiliation-delete-button" onClick={()=>handleDeleteProgram(program)}>Eliminar definitivamente</button></div></article>)}</div>}
    </div></details>}
    <dialog ref={programDialog} className="program-catalog-dialog" aria-labelledby="program-catalog-title" onClose={()=>setModalInstitutionId(null)} onCancel={event=>{event.preventDefault();cancelProgramChanges();}} onClick={event=>{if(event.target===event.currentTarget)cancelProgramChanges();}}>
      {modalInstitution&&<>
        <header className="program-dialog-header"><div><p className="eyebrow">{modalMode==="view"?"Programas asociados":"Seleccionar programas"}</p><h2 id="program-catalog-title">{modalInstitution.officialName}</h2><p>{modalInstitution.municipalityName}, {modalInstitution.departmentName} · SNIES {modalInstitution.sniesCode}</p><small>{modalMode==="view"?"Programas que tienes asociados a esta institución.":"Escribe para filtrar la oferta y marca los programas que forman parte de tu catálogo."}</small></div><button type="button" className="program-dialog-close" aria-label="Cerrar ventana" onClick={cancelProgramChanges}>×</button></header>
        {modalMode==="select"&&<div className="program-dialog-filters"><div className="program-autocomplete-wrap"><label htmlFor="program-autocomplete">Buscar programa</label><input id="program-autocomplete" role="combobox" aria-autocomplete="list" aria-expanded={showSuggestions&&suggestions.length>0} aria-controls="program-name-options" value={programQuery} placeholder="Escribe el nombre del programa" onFocus={()=>setShowSuggestions(true)} onBlur={()=>setTimeout(()=>setShowSuggestions(false),120)} onChange={event=>{setProgramQuery(event.target.value);setProgramPage(1);setShowSuggestions(true);}} onKeyDown={event=>{if(event.key==="Escape")setShowSuggestions(false);}} />{showSuggestions&&suggestions.length>0&&<div id="program-name-options" className="program-autocomplete-options" role="listbox">{suggestions.map(program=><button type="button" role="option" aria-selected={programQuery===(program.localNameOverride??program.officialName)} key={program.id} onMouseDown={event=>event.preventDefault()} onClick={()=>{setProgramQuery(program.localNameOverride??program.officialName);setProgramPage(1);setShowSuggestions(false);}}>{program.localNameOverride??program.officialName}</button>)}</div>}</div><label>Ciudad<select value={programCity} onChange={event=>{setProgramCity(event.target.value);setProgramPage(1);}}><option value="">Todas las ciudades</option>{cities.map(value=><option key={value}>{value}</option>)}</select></label><span>{filteredPrograms.length} programas</span><button type="button" className="program-bulk-deactivate" disabled={!filteredPrograms.some(program=>selectedPrograms.has(program.id))} onClick={deactivateFilteredPrograms}>Desactivar asociados filtrados</button></div>}
        {modalMode==="view"?<>
          {modalPrograms.length===0?<div className="program-dialog-empty-state">No tienes programas asociados a esta institución. Usa “Seleccionar programas” para agregarlos.</div>:programGrid(false)}
        </>:<form onSubmit={savePrograms}>
          {catalogInstitutionIds.map(id=><input type="hidden" name="catalogInstitutionId" value={id} key={`catalog-${id}`} />)}
          {institutions.map(institution=><input type="hidden" name="institutionId" value={institution.institutionId} key={`membership-${institution.institutionId}`} />)}
          {[...selectedPrograms].map(id=><input type="hidden" name="programId" value={id} key={`selected-${id}`} />)}
          {programs.length===0?<div className="program-dialog-empty-state">No hay programas académicos sincronizados para esta sede.</div>:hasProgramSearch?programGrid(true):<div className="program-dialog-empty-state">Escribe el nombre de un programa para mostrar los resultados y elegir los que agregas a tu catálogo.</div>}
          <footer className="program-dialog-footer"><span>Seleccionados: {selectedCount(modalInstitution.institutionId)}</span><div><button type="button" className="button button-secondary" onClick={cancelProgramChanges}>Cancelar</button><button type="submit" className="button button-primary" disabled={savingPrograms}>{savingPrograms?"Guardando…":modalProgramRemovals>0&&modalProgramAdditions===0?"Desactivar seleccionados":modalProgramAdditions>0&&modalProgramRemovals===0?"Agregar seleccionados":"Guardar cambios"}</button></div></footer>
        </form>}
      </>}
    </dialog>
  </section>;
}
