"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { ArrowUpIcon } from "@heroicons/react/24/solid";

export type SessionChatTopic = {
  id: string;
  topic: string;
  week: number | null;
};

export type SessionChatResult = {
  content: string;
  provider?: string;
  usedFallback?: boolean;
  sessionPlanId?: number;
  proposalContent?: Record<string, unknown>;
};

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  provider?: string;
  usedFallback?: boolean;
};

type InitialSessionPlan = {
  sessionPlanId: number;
  content: Record<string, unknown>;
  markdown: string;
};

function messageId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function safeHref(value: string) {
  try {
    const url = new URL(value, window.location.origin);
    return ["http:", "https:", "mailto:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

function renderInline(value: string, keyPrefix: string): ReactNode[] {
  const tokens = /(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\[[^\]]+\]\([^\)]+\)|\*[^*]+\*|_[^_]+_)/g;
  const output: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let index = 0;
  while ((match = tokens.exec(value))) {
    if (match.index > lastIndex) output.push(value.slice(lastIndex, match.index));
    const token = match[0];
    const key = `${keyPrefix}-${index++}`;
    if (token.startsWith("**") || token.startsWith("__")) {
      output.push(<strong key={key}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith("`")) {
      output.push(<code key={key}>{token.slice(1, -1)}</code>);
    } else if (token.startsWith("[")) {
      const link = /^\[([^\]]+)\]\(([^\)]+)\)$/.exec(token);
      if (link) {
        const href = safeHref(link[2]);
        output.push(href ? <a key={key} href={href} target="_blank" rel="noreferrer">{link[1]}</a> : token);
      } else {
        output.push(token);
      }
    } else {
      output.push(<em key={key}>{token.slice(1, -1)}</em>);
    }
    lastIndex = match.index + token.length;
  }
  if (lastIndex < value.length) output.push(value.slice(lastIndex));
  return output;
}

export function PlaneaIAMarkdown({ text }: { text: string }) {
  const lines = text.replace(/\r/g, "").split("\n");
  const nodes: ReactNode[] = [];
  let paragraph: string[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;
  let code: string[] | null = null;

  const flushParagraph = () => {
    if (!paragraph.length) return;
    nodes.push(<p key={`paragraph-${nodes.length}`}>{renderInline(paragraph.join(" "), `paragraph-${nodes.length}`)}</p>);
    paragraph = [];
  };
  const flushList = () => {
    if (!list) return;
    const ListTag = list.ordered ? "ol" : "ul";
    nodes.push(<ListTag key={`list-${nodes.length}`}>{list.items.map((item, index) => <li key={`${nodes.length}-${index}`}>{renderInline(item, `list-${nodes.length}-${index}`)}</li>)}</ListTag>);
    list = null;
  };
  const flushText = () => {
    flushParagraph();
    flushList();
  };

  lines.forEach((line, index) => {
    if (line.trim().startsWith("```")) {
      if (code) {
        nodes.push(<pre key={`code-${index}`}><code>{code.join("\n")}</code></pre>);
        code = null;
      } else {
        flushText();
        code = [];
      }
      return;
    }
    if (code) {
      code.push(line);
      return;
    }
    if (!line.trim()) {
      flushText();
      return;
    }
    const heading = /^(#{1,6})\s+(.+)$/.exec(line.trim());
    if (heading) {
      flushText();
      const content = renderInline(heading[2], `heading-${index}`);
      if (heading[1].length === 1) nodes.push(<h1 key={`heading-${index}`}>{content}</h1>);
      else if (heading[1].length === 2) nodes.push(<h2 key={`heading-${index}`}>{content}</h2>);
      else if (heading[1].length === 3) nodes.push(<h3 key={`heading-${index}`}>{content}</h3>);
      else if (heading[1].length === 4) nodes.push(<h4 key={`heading-${index}`}>{content}</h4>);
      else if (heading[1].length === 5) nodes.push(<h5 key={`heading-${index}`}>{content}</h5>);
      else nodes.push(<h6 key={`heading-${index}`}>{content}</h6>);
      return;
    }
    const orderedItem = /^\d+[.)]\s+(.+)$/.exec(line.trim());
    const unorderedItem = /^[-*+]\s+(.+)$/.exec(line.trim());
    if (orderedItem || unorderedItem) {
      flushParagraph();
      const ordered = Boolean(orderedItem);
      if (!list || list.ordered !== ordered) {
        flushList();
        list = { ordered, items: [] };
      }
      list.items.push((orderedItem ?? unorderedItem)![1]);
      return;
    }
    if (line.trim().startsWith(">")) {
      flushText();
      nodes.push(<blockquote key={`quote-${index}`}>{renderInline(line.trim().replace(/^>\s?/, ""), `quote-${index}`)}</blockquote>);
      return;
    }
    flushList();
    paragraph.push(line.trim());
  });
  const remainingCode = code as string[] | null;
  if (remainingCode) nodes.push(<pre key="code-final"><code>{remainingCode.join("\n")}</code></pre>);
  flushText();
  return <div className="planeaia-session-chat-markdown">{nodes}</div>;
}

function PlaneaIAProgressiveMarkdown({ text }: { text: string }) {
  const words = useMemo(() => text.split(/(\s+)/).filter(Boolean), [text]);
  const [visibleWords, setVisibleWords] = useState(words.length);
  const isStreaming = visibleWords < words.length;

  useEffect(() => {
    setVisibleWords(0);
    if (!words.length) return undefined;
    const timer = window.setInterval(() => {
      setVisibleWords((current) => {
        const next = Math.min(current + 8, words.length);
        if (next >= words.length) window.clearInterval(timer);
        return next;
      });
    }, 24);
    return () => window.clearInterval(timer);
  }, [words]);

  return (
    <>
      <PlaneaIAMarkdown text={words.slice(0, visibleWords).join("")} />
      {isStreaming ? <span className="planeaia-streaming-caret" aria-label="La respuesta continúa" /> : null}
    </>
  );
}

export function PlaneaIASessionChat({
  topics,
  conversationKey,
  initialPlan,
  onGenerate,
  approveProposal,
}: {
  topics: SessionChatTopic[];
  conversationKey: string;
  initialPlan?: InitialSessionPlan;
  onGenerate: (instruction: string) => Promise<SessionChatResult>;
  approveProposal?: (formData: FormData) => Promise<{ ok: boolean }>;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [instruction, setInstruction] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [latestPlan, setLatestPlan] = useState<{ sessionPlanId: number; content: Record<string, unknown> } | null>(null);
  const [teacherDocumentation, setTeacherDocumentation] = useState("");
  const [approved, setApproved] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setMessages(initialPlan ? [{
      id: `saved-plan-${initialPlan.sessionPlanId}`,
      role: "assistant",
      content: initialPlan.markdown,
      provider: "PlaneaIA",
    }] : []);
    setInstruction("");
    setBusy(false);
    setError("");
    setLatestPlan(initialPlan ? { sessionPlanId: initialPlan.sessionPlanId, content: initialPlan.content } : null);
    setTeacherDocumentation(
      typeof initialPlan?.content.teacherDocumentation === "string"
        ? initialPlan.content.teacherDocumentation
        : "",
    );
    setApproved(Boolean(initialPlan));
  }, [conversationKey, initialPlan?.sessionPlanId, initialPlan?.markdown]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, busy]);

  async function sendMessage(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    const value = instruction.trim();
    if (busy) return;
    if (!topics.length) {
      setError("Selecciona al menos una temática de la agenda antes de escribir al agente.");
      return;
    }
    if (!value) {
      setError("Escribe una instrucción para el agente.");
      inputRef.current?.focus();
      return;
    }
    setError("");
    setInstruction("");
    setMessages((current) => [...current, { id: messageId(), role: "user", content: value }]);
    setBusy(true);
    try {
      const result = await onGenerate(value);
      setMessages((current) => [...current, {
        id: messageId(),
        role: "assistant",
        content: result.content,
        provider: result.provider,
        usedFallback: result.usedFallback,
      }]);
      if (result.sessionPlanId && result.proposalContent) {
        setLatestPlan({ sessionPlanId: result.sessionPlanId, content: result.proposalContent });
        setTeacherDocumentation("");
        setApproved(false);
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No fue posible obtener una respuesta del agente.");
    } finally {
      setBusy(false);
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  async function approveCurrentPlan() {
    if (!approveProposal || !latestPlan || approved || busy) return;
    setError("");
    setBusy(true);
    try {
      const form = new FormData();
      form.set("sessionPlanId", String(latestPlan.sessionPlanId));
      form.set("content", JSON.stringify({ ...latestPlan.content, teacherDocumentation: teacherDocumentation.trim() }));
      await approveProposal(form);
      setApproved(true);
      setMessages((current) => [...current, { id: messageId(), role: "assistant", content: "La planeación de clase fue aprobada y quedó documentada como sesión planeada." }]);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No fue posible aprobar la planeación.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="planeaia-ai-notebook planeaia-session-chat" aria-labelledby="planeaia-session-chat-title">
      <div className="planeaia-ai-notebook-heading">
        <div>
          <p className="eyebrow">PlaneaIA · agente de preparación</p>
          <h3 id="planeaia-session-chat-title">Cuaderno de sesión</h3>
        </div>
        <span className="planeaia-ai-badge">IA</span>
      </div>
      <p className="planeaia-ai-notebook-helper">Conversa con el agente sobre las temáticas seleccionadas. La conversación se conserva mientras trabajas en esta sesión.</p>
      <div className="planeaia-session-chat-context" aria-live="polite">
        <div className="planeaia-ai-selection-heading">
          <strong>Temáticas en contexto</strong>
          <span>{topics.length}</span>
        </div>
        {topics.length ? (
          <div className="planeaia-session-chat-topic-list">
            {topics.map((topic) => <span key={topic.id}>{topic.topic}{topic.week ? ` · Sem. ${topic.week}` : ""}</span>)}
          </div>
        ) : <p>Marca sesiones de la agenda para iniciar la conversación.</p>}
      </div>
      <div className="planeaia-session-chat-messages" role="log" aria-live="polite" aria-label="Conversación con el agente" aria-busy={busy}>
        {!messages.length && !busy ? <div className="planeaia-session-chat-empty"><strong>¿Qué quieres preparar?</strong><span>Escribe una instrucción y el agente trabajará con las temáticas seleccionadas.</span></div> : null}
        {messages.map((message) => (
          <article className={`planeaia-session-chat-message is-${message.role}`} key={message.id}>
            <span className="planeaia-session-chat-role">{message.role === "user" ? "Tú" : "Agente IA"}</span>
            {message.role === "assistant" ? <PlaneaIAProgressiveMarkdown text={message.content} /> : <p>{message.content}</p>}
            {message.role === "assistant" && (message.provider || message.usedFallback) ? <small>{message.provider ?? "IA"}{message.usedFallback ? " · respaldo" : ""}</small> : null}
          </article>
        ))}
        {busy ? <article className="planeaia-session-chat-message is-assistant is-pending"><span className="planeaia-session-chat-role">Agente IA</span><p>Preparando tu sesión<span className="planeaia-streaming-caret" aria-hidden="true" /></p></article> : null}
        <div ref={messagesEndRef} />
      </div>
      <form className="planeaia-session-chat-composer" onSubmit={sendMessage}>
        <label htmlFor="planeaia-session-chat-input">Mensaje para el agente</label>
        <div className="planeaia-session-chat-input-shell">
          <textarea ref={inputRef} id="planeaia-session-chat-input" rows={2} value={instruction} onChange={(event) => setInstruction(event.target.value)} onKeyDown={handleKeyDown} placeholder="Ej. Diseña una sesión práctica con diagnóstico y ejercicio guiado…" disabled={busy} />
          <button className="planeaia-ai-composer-send" type="submit" disabled={busy || !topics.length} aria-label="Enviar mensaje al agente" title="Enviar mensaje">
            <ArrowUpIcon aria-hidden="true" />
          </button>
        </div>
        <span className="planeaia-session-chat-hint">Enter para enviar · Shift + Enter para una nueva línea</span>
        {error ? <p className="planeaia-ai-notebook-message is-error" role="alert">{error}</p> : null}
      </form>
      {latestPlan ? (
        <div className="planeaia-session-chat-approval">
          <label htmlFor="planeaia-session-chat-documentation">¿Qué más vamos a hacer?</label>
          <textarea id="planeaia-session-chat-documentation" rows={3} value={teacherDocumentation} onChange={(event) => setTeacherDocumentation(event.target.value)} placeholder="Documenta actividades adicionales, acuerdos, ajustes o evidencias para esta clase…" disabled={approved || busy} />
          <div className="planeaia-session-chat-approval-actions">
            <span>{approved ? "Planeación aprobada" : "Puedes complementar la propuesta antes de aprobarla."}</span>
            <button className="button" type="button" onClick={() => void approveCurrentPlan()} disabled={!approveProposal || approved || busy}>
              {approved ? "Clase planeada" : busy ? "Guardando…" : "Aprobar planeación"}
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
