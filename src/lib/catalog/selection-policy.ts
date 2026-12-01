type AvailableProgram={id:string;institutionId:string;isEnabled:boolean;officialStatus:string};
export function validateProgramSelection(institutionIds:string[],selectedProgramIds:string[],programs:AvailableProgram[]){
 if(!selectedProgramIds.length)return [];
 if(!institutionIds.length)throw new Error("Selecciona al menos una institución para asociar programas.");
 if(new Set(selectedProgramIds).size!==selectedProgramIds.length)throw new Error("No repitas programas en la selección.");
 const selected=programs.filter(p=>selectedProgramIds.includes(p.id));
 if(selected.length!==selectedProgramIds.length||selected.some(p=>!p.isEnabled||p.officialStatus!=="ACTIVE"||!institutionIds.includes(p.institutionId)))throw new Error("Hay programas inactivos o que no pertenecen a las instituciones seleccionadas.");
 return selected;
}
