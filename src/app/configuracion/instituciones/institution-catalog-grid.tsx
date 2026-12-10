"use client";

import Link from "next/link";
import { type FormEvent, useMemo, useState } from "react";
import Swal from "sweetalert2";
import { selectAffiliations } from "@/app/configuracion/instituciones/actions";

type CatalogInstitution = {
  id:string; sniesCode:string; officialName:string; shortName:string|null; localNameOverride:string|null;
  parentInstitutionId:string|null; parentName:string|null; campusType:string; departmentName:string; municipalityName:string;
  sourceKind:string; academicCharacter:string; accredited:boolean; programIds:string[];
};

export function InstitutionCatalogGrid({
  institutions, initiallySelectedInstitutions, initiallySelectedPrograms, initialQuery="", activeInstitutionId,
}: {
  institutions:CatalogInstitution[]; initiallySelectedInstitutions:string[]; initiallySelectedPrograms:string[]; initialQuery?:string; activeInstitutionId:string|null;
}) {
  const [query,setQuery]=useState(initialQuery);
  const [selectedRoot,setSelectedRoot]=useState<string|null>(null);
  const [showSuggestions,setShowSuggestions]=useState(false);
  const [activeSuggestion,setActiveSuggestion]=useState(-1);
  const [selectedInstitutions,setSelectedInstitutions]=useState(()=>new Set(initiallySelectedInstitutions));
  const [selectedPrograms,setSelectedPrograms]=useState(()=>new Set(initiallySelectedPrograms));
  const [page,setPage]=useState(1);
  const [pageSize,setPageSize]=useState(10);
  const [saving,setSaving]=useState(false);

  const rootId=(institution:CatalogInstitution)=>institution.parentInstitutionId??institution.id;
  const roots=useMemo(()=>institutions.filter(i=>!i.parentInstitutionId),[institutions]);
  const suggestions=useMemo(()=>{
    const needle=query.trim().toLocaleLowerCase("es");
    if(needle.length<2)return [];
    return roots.filter(i=>(i.localNameOverride??i.officialName).toLocaleLowerCase("es").includes(needle)||(i.shortName??"").toLocaleLowerCase("es").includes(needle)).slice(0,8);
  },[query,roots]);
  const family=useMemo(()=>selectedRoot?institutions.filter(i=>rootId(i)===selectedRoot):institutions,[institutions,selectedRoot]);
  const rows=useMemo(()=>{
    const needle=query.trim().toLocaleLowerCase("es");
    return family.filter(i=>{
      const parent=roots.find(r=>r.id===rootId(i));
      const matchesName=!needle||selectedRoot!==null||(i.officialName.toLocaleLowerCase("es").includes(needle)||(i.localNameOverride??"").toLocaleLowerCase("es").includes(needle)||(i.shortName??"").toLocaleLowerCase("es").includes(needle)||(parent?.officialName??"").toLocaleLowerCase("es").includes(needle));
      return matchesName;
    });
  },[family,query,selectedRoot,roots]);
  const pageCount=Math.max(1,Math.ceil(rows.length/pageSize));
  const visibleRows=rows.slice((page-1)*pageSize,page*pageSize);
  const firstRow=rows.length?(page-1)*pageSize+1:0;
  const lastRow=Math.min(page*pageSize,rows.length);

  function toggleInstitution(id:string,checked:boolean){
    setSelectedInstitutions(current=>{const next=new Set(current);if(checked)next.add(id);else next.delete(id);return next;});
    if(!checked){const institution=institutions.find(i=>i.id===id);if(institution)setSelectedPrograms(current=>{const next=new Set(current);for(const programId of institution.programIds)next.delete(programId);return next;});}
  }
  const selectedCount=selectedInstitutions.size;
  const hasSearch=query.trim().length>0;
  const hasInstitutionChanges=selectedInstitutions.size!==initiallySelectedInstitutions.length||initiallySelectedInstitutions.some(id=>!selectedInstitutions.has(id));

  async function saveCatalog(event:FormEvent<HTMLFormElement>){
    event.preventDefault();if(saving)return;const form=event.currentTarget;
    const removed=initiallySelectedInstitutions.filter(id=>!selectedInstitutions.has(id));
    let replacementInstitutionId="";
    if(removed.length){
      const alternatives=institutions.filter(item=>selectedInstitutions.has(item.id)&&!removed.includes(item.id)&&item.programIds.some(id=>selectedPrograms.has(id)));
      const needsReplacement=activeInstitutionId!==null&&removed.includes(activeInstitutionId)&&alternatives.length>0;
      const answer=await Swal.fire({title:"¿Actualizar tus instituciones?",text:`Se retirarán ${removed.length} institución(es) de tu catálogo personal. El catálogo maestro permanece intacto y el trabajo académico se conservará si corresponde.`,icon:"warning",showCancelButton:true,confirmButtonText:"Guardar cambios",cancelButtonText:"Cancelar",confirmButtonColor:"#a94335",...(needsReplacement?{input:"select" as const,inputOptions:Object.fromEntries(alternatives.map(item=>[item.id,item.localNameOverride??item.officialName])),inputPlaceholder:"Elige el nuevo contexto activo",inputValidator:(value:string)=>value?undefined:"Selecciona una institución con programas activos."}:{})});
      if(!answer.isConfirmed)return;replacementInstitutionId=String(answer.value??"");
    }
    setSaving(true);try{const data=new FormData(form);if(replacementInstitutionId)data.set("replacementInstitutionId",replacementInstitutionId);const result=await selectAffiliations(data);setQuery("");setSelectedRoot(null);setShowSuggestions(false);setPage(1);await Swal.fire({icon:"success",title:"Catálogo actualizado",text:result.archivedInstitutions.length?"Las instituciones con trabajo académico se archivaron para conservar tus datos; las demás se desasociaron.":"Tus instituciones y programas se actualizaron."});}catch{await Swal.fire({icon:"error",title:"No se pudo guardar",text:"No se aplicaron cambios. Intenta de nuevo y, si el problema continúa, contacta al administrador."});}finally{setSaving(false);}
  }

  return <section id="catalogo-instituciones" className="institution-catalog-results" aria-label="Catálogo de instituciones">
    {selectedCount===0&&<div className="onboarding-banner" role="status"><div><strong>Completa tu perfil institucional</strong><p>Agrega al menos una institución a tu catálogo para habilitar tu espacio académico.</p></div><span>Paso 1 de 1</span></div>}
    <div className="catalog-results-heading"><div><h2>Instituciones de educación superior</h2><p>{hasSearch?`${rows.length} sedes encontradas · ${selectedCount} en tu catálogo`:`${selectedCount} en tu catálogo · Escribe el nombre de una IES para buscar`}</p></div><span className="official-source-pill">Fuente MEN / SNIES</span></div>
    <div className="catalog-grid-filters">
      <div className="catalog-autocomplete-wrap">
        <label htmlFor="institution-autocomplete">Buscar institución</label>
        <input id="institution-autocomplete" role="combobox" aria-autocomplete="list" aria-expanded={showSuggestions&&suggestions.length>0} aria-controls="institution-name-options" aria-activedescendant={activeSuggestion>=0?`institution-option-${suggestions[activeSuggestion]?.id}`:undefined} value={query} placeholder="Escribe el nombre de la IES" onFocus={()=>setShowSuggestions(true)} onBlur={()=>setTimeout(()=>setShowSuggestions(false),120)} onChange={event=>{setQuery(event.target.value);setSelectedRoot(null);setActiveSuggestion(-1);setPage(1);setShowSuggestions(true);}} onKeyDown={event=>{if(!showSuggestions||suggestions.length===0){if(event.key==="Escape")setShowSuggestions(false);return;}if(event.key==="ArrowDown"){event.preventDefault();setActiveSuggestion(value=>Math.min(value+1,suggestions.length-1));}else if(event.key==="ArrowUp"){event.preventDefault();setActiveSuggestion(value=>Math.max(value-1,0));}else if(event.key==="Enter"&&activeSuggestion>=0){event.preventDefault();const option=suggestions[activeSuggestion];setQuery(option.localNameOverride??option.officialName);setSelectedRoot(option.id);setPage(1);setShowSuggestions(false);}else if(event.key==="Escape"){event.preventDefault();setShowSuggestions(false);setActiveSuggestion(-1);}}} />
        {showSuggestions&&suggestions.length>0&&<div id="institution-name-options" className="catalog-autocomplete-options" role="listbox" aria-label="Instituciones sugeridas">{suggestions.map((option,index)=><button id={`institution-option-${option.id}`} type="button" role="option" aria-selected={selectedRoot===option.id||activeSuggestion===index} key={option.id} onMouseDown={event=>event.preventDefault()} onMouseEnter={()=>setActiveSuggestion(index)} onClick={()=>{setQuery(option.localNameOverride??option.officialName);setSelectedRoot(option.id);setPage(1);setShowSuggestions(false);setActiveSuggestion(-1);}}><strong>{option.localNameOverride??option.officialName}</strong>{option.shortName&&<small>{option.shortName}</small>}</button>)}</div>}
      </div>
    </div>
    <form onSubmit={saveCatalog}>
      {institutions.map(i=><input type="hidden" name="catalogInstitutionId" value={i.id} key={`catalog-${i.id}`} />)}
      {[...selectedInstitutions].map(id=><input type="hidden" name="institutionId" value={id} key={`institution-${id}`} />)}
      {[...selectedPrograms].map(id=><input type="hidden" name="programId" value={id} key={`program-${id}`} />)}
      {hasSearch?<><div className="catalog-table-scroll"><table className="institution-catalog-table"><thead><tr><th scope="col">En mi catálogo</th><th scope="col">Institución</th><th scope="col">Ciudad y departamento</th><th scope="col">Sede</th><th scope="col">SNIES</th></tr></thead><tbody>
        {visibleRows.map(institution=><tr key={institution.id}>
          <td><input aria-label={`Agregar ${institution.localNameOverride??institution.officialName}`} type="checkbox" checked={selectedInstitutions.has(institution.id)} onChange={event=>toggleInstitution(institution.id,event.target.checked)} /></td>
          <td><div className="catalog-institution-name"><strong>{institution.localNameOverride??institution.officialName}</strong>{institution.shortName&&<small>{institution.shortName}</small>}<span className={`source-chip ${institution.sourceKind==="OFFICIAL_SYNC"?"source-chip-official":"source-chip-verified"}`}>{institution.sourceKind==="OFFICIAL_SYNC"?"MEN / SNIES":"Validada"}</span></div></td>
          <td>{institution.municipalityName}<small className="catalog-cell-subtitle">{institution.departmentName}</small></td>
          <td>{institution.campusType==="PRINCIPAL"?"Principal":`Seccional de ${institution.parentName??"IES principal"}`}</td>
          <td><Link href={`/configuracion/instituciones/${institution.id}`}>{institution.sniesCode}</Link>{institution.accredited&&<small className="catalog-cell-subtitle">Acreditada</small>}</td>
        </tr>)}
        {rows.length===0&&<tr><td colSpan={5} className="catalog-no-results">No encontramos sedes con esos filtros. Prueba con otra institución o ciudad.</td></tr>}
      </tbody></table></div>
      {rows.length>0&&<nav className="catalog-grid-pagination" aria-label="Paginación de instituciones"><span>Mostrando {firstRow}–{lastRow} de {rows.length} sedes</span><div className="catalog-page-size"><label htmlFor="catalog-page-size">Filas por página</label><select id="catalog-page-size" value={pageSize} onChange={event=>{setPageSize(Number(event.target.value));setPage(1);}}><option value={10}>10</option><option value={25}>25</option><option value={50}>50</option><option value={100}>100</option></select></div><div className="catalog-page-controls"><button type="button" disabled={page<=1} onClick={()=>setPage(value=>Math.max(1,value-1))}>Anterior</button><span>Página {page} de {pageCount}</span><button type="button" disabled={page>=pageCount} onClick={()=>setPage(value=>Math.min(pageCount,value+1))}>Siguiente</button></div></nav>}</>:<div className="catalog-search-prompt">Empieza a escribir en “Buscar institución” para mostrar las sedes que puedes agregar.</div>}
      <div className="catalog-selection-footer"><span>Agrega una IES ahora; la asociación de programas a facultades se gestiona desde Configuración → Facultades.</span>{(selectedCount>0||hasInstitutionChanges)&&<button className="button button-primary" type="submit" disabled={saving}>{saving?"Guardando…":"Guardar mi catálogo"}</button>}</div>
    </form>
  </section>;
}
