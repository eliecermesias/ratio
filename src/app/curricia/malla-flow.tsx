"use client";

import "@xyflow/react/dist/style.css";
import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { Background, Controls, Handle, MiniMap, MarkerType, Panel, Position, ReactFlow, useReactFlow } from "@xyflow/react";
import type { Edge, Node } from "@xyflow/react";
import { toJpeg, toPng } from "html-to-image";
import { moveCurricularCourse } from "./actions";

type Course = { id: number; termNumber: number; position: number; posX: number | null; posY: number | null; course: { id: number; name: string; code: string; credits: number } };
type Props = { courses: Course[]; prerequisites: Array<{ id: number; prerequisiteCourseId: number; dependentCourseId: number }>; periodCount: number; periodLabel: string; programId: number; mapId: number; editable: boolean };

function CourseFlowNode({ data }: { data: { label: ReactNode } }) {
  return <div className="curricia-flow-node"><Handle id="target-left" type="target" position={Position.Left} /><div className="curricia-flow-card">{data.label}</div><Handle id="source-right" type="source" position={Position.Right} /></div>;
}

function TermContainerNode({ data }: { data: { label: string; tone: number } }) {
  return <div className={`curricia-flow-term-container term-tone-${data.tone}`}><header>{data.label}</header></div>;
}

const nodeTypes = { course: CourseFlowNode, term: TermContainerNode };

function FlowViewportSync({ revision }: { revision: string }) {
  const { fitView } = useReactFlow();
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      void fitView({ padding: 0.16, duration: 0 });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [fitView, revision]);
  return null;
}

export function MallaFlow({ courses, prerequisites, periodCount, periodLabel, programId, programCode, programName, mapVersion, mapId, editable, onCourseDoubleClick }: Props & { programCode: string; programName: string; mapVersion: number; onCourseDoubleClick: (courseId: string) => void }) {
  const flowRef = useRef<HTMLDivElement>(null);
  const nodes = useMemo(() => { const displayPositions = new Map<number, number>(); const courseNodes: Node[] = courses.map((item) => { const displayPosition = displayPositions.get(item.termNumber) ?? 0; displayPositions.set(item.termNumber, displayPosition + 1); return { id: String(item.id), type: "course", position: { x: item.posX ?? (item.termNumber - 1) * 260 + 34, y: item.posY ?? displayPosition * 140 + 82 }, data: { label: <><span>{item.course.code}</span><strong>{item.course.name}</strong><small>{item.course.credits} créditos</small></> }, draggable: editable, zIndex: 10, style: { width: 196 } }; }); const termNodes: Node[] = Array.from({ length: periodCount }, (_, index) => ({ id: `term-${index + 1}`, type: "term", position: { x: index * 260 + 12, y: 18 }, data: { label: `${periodLabel} ${index + 1}`, tone: (index % 6) + 1 }, draggable: false, selectable: false, connectable: false, zIndex: 0, style: { width: 235, height: Math.max(950, (courses.filter((course) => course.termNumber === index + 1).length + 1) * 140) } })); return [...termNodes, ...courseNodes]; }, [courses, editable, periodCount, periodLabel]);
  const edges: Edge[] = useMemo(() => prerequisites.map((relation) => ({ id: String(relation.id), source: String(relation.prerequisiteCourseId), target: String(relation.dependentCourseId), sourceHandle: "source-right", targetHandle: "target-left", type: "smoothstep", markerEnd: { type: MarkerType.ArrowClosed, color: "#1769aa" }, style: { stroke: "#1769aa", strokeWidth: 2.4 } })), [prerequisites]);
  const revision = `${courses.map((item) => `${item.id}:${item.course.name}:${item.termNumber}:${item.posX ?? ""}:${item.posY ?? ""}`).join("|")}|${prerequisites.map((item) => `${item.id}:${item.prerequisiteCourseId}:${item.dependentCourseId}`).join("|")}`;
  const programAcronym = programName.split(/\s+/).filter((word) => !["de", "del", "la", "el", "y", "en"].includes(word.toLocaleLowerCase("es-CO"))).map((word) => word[0]).join("").slice(0, 8) || programCode;
  const exportName = `${programAcronym}-${programName}-v${mapVersion}`.replace(/[^a-zA-Z0-9À-ÿ]+/g, "-").replace(/^-|-$/g, "").toLocaleLowerCase("es-CO");
  async function exportImage(format: "png" | "jpg") {
    if (!flowRef.current) return;
    const exportOptions = { backgroundColor: "#f7faff", pixelRatio: 2, filter: (node: HTMLElement) => !node.classList?.contains("curricia-flow-export") && !node.classList?.contains("react-flow__controls") && !node.classList?.contains("react-flow__minimap") && !node.classList?.contains("react-flow__panel") };
    const dataUrl = format === "png" ? await toPng(flowRef.current, exportOptions) : await toJpeg(flowRef.current, { ...exportOptions, quality: 0.94 });
    const link = document.createElement("a");
    link.download = `${exportName}.${format}`;
    link.href = dataUrl;
    link.click();
  }

  function printPdf() { const priorTitle = document.title; document.title = exportName; window.print(); window.setTimeout(() => { document.title = priorTitle; }, 1000); }
  return <div ref={flowRef} className={`curricia-flow-wrapper${editable ? "" : " curricia-flow-readonly"}`} aria-label="Canvas de relaciones curriculares"><ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} fitView fitViewOptions={{ padding: 0.16 }} nodesConnectable={false} nodesDraggable={editable} panOnDrag zoomOnScroll snapToGrid snapGrid={[20, 20]} minZoom={0.35} maxZoom={1.6} onNodeDoubleClick={(_event, node) => { if (editable && node.type === "course") onCourseDoubleClick(node.id); }} onNodeDragStop={async (_event, node) => { if (!editable || node.type !== "course") return; const termNumber = Math.max(1, Math.min(periodCount, Math.round(node.position.x / 260) + 1)); const form = new FormData(); form.set("programId", String(programId)); form.set("mapId", String(mapId)); form.set("courseId", node.id); form.set("termNumber", String(termNumber)); form.set("posX", String(Math.round(node.position.x))); form.set("posY", String(Math.round(node.position.y))); try { await moveCurricularCourse(form); } catch { /* El modo consulta nunca debe intentar persistir movimientos. */ } }}><FlowViewportSync revision={revision} /><Background gap={20} color="#dfe8f4" /><Controls showInteractive={false} /><MiniMap pannable zoomable nodeColor="#1769aa" /><Panel className="curricia-flow-toolbar-panel" position="top-left"><div className="curricia-flow-panel-copy"><strong>Vista gráfica de la malla</strong><span>{periodLabel} · {periodCount} columnas · {editable ? "arrastra un curso para moverlo" : "modo consulta"}</span><small>Nombre sugerido: {exportName}</small></div><div className="curricia-flow-export"><button type="button" onClick={() => void exportImage("png")} aria-label={`Descargar ${exportName} en PNG`}>PNG</button><button type="button" onClick={() => void exportImage("jpg")} aria-label={`Descargar ${exportName} en JPG`}>JPG</button><button type="button" onClick={printPdf} aria-label={`Imprimir ${exportName} o guardarlo como PDF`}>PDF / imprimir</button></div></Panel></ReactFlow></div>;
}
