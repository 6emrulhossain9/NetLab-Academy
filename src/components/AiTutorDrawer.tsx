import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Sparkles, X, Send, Loader2, AlertCircle, RotateCcw } from 'lucide-react';
import {
  CLIENT_MAX_HISTORY_MESSAGES,
  CLIENT_MAX_MESSAGE_CHARS,
  CLIENT_TUTOR_TIMEOUT_MS,
  parseTutorApiResponse,
} from '../utils/tutorClient';

export interface TutorContext {
  mode: string;
  moduleTitle: string;
  lessonTitle: string;
  stepTitle: string;
  difficulty: string;
  completedCount: number;
  totalLessons: number;
  quizAverage: number | null;
  topologySummary?: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

interface AiTutorDrawerProps {
  open: boolean;
  onClose: () => void;
  context: TutorContext;
  queuedPrompt?: string | null;
  onClearQueuedPrompt: () => void;
}

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  content:
    'Hello! I am your NetLab Academy Networking Instructor. Ask me to simplify a protocol, verify subnetting math, generate practice questions, or troubleshoot your simulated Net Lab topology.',
};

const QUICK_PROMPTS = [
  'Explain this step with a simple analogy',
  'Quiz me with 1 practical scenario question',
  'Walk me through a /26 subnetting example',
  'How do I troubleshoot this layer with CLI commands?',
];

export const AiTutorDrawer: React.FC<AiTutorDrawerProps> = ({
  open,
  onClose,
  context,
  queuedPrompt,
  onClearQueuedPrompt,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const messagesRef = useRef<ChatMessage[]>(messages);
  const loadingRef = useRef(false);
  const activeRequestRef = useRef<{
    controller: AbortController;
    timedOut: boolean;
    cancelled: boolean;
  } | null>(null);

  messagesRef.current = messages;

  const cancelActiveRequest = useCallback(() => {
    if (activeRequestRef.current) {
      activeRequestRef.current.cancelled = true;
      activeRequestRef.current.controller.abort();
      activeRequestRef.current = null;
    }
    loadingRef.current = false;
    setLoading(false);
  }, []);

  useEffect(() => {
    return () => {
      cancelActiveRequest();
    };
  }, [cancelActiveRequest]);

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || loadingRef.current) return;

      if (trimmed.length > CLIENT_MAX_MESSAGE_CHARS) {
        setErrorMsg(`Please keep your question under ${CLIENT_MAX_MESSAGE_CHARS} characters.`);
        return;
      }

      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        content: trimmed,
      };
      const nextHistory = [...messagesRef.current, userMsg];
      messagesRef.current = nextHistory;
      setMessages(nextHistory);
      setInput('');
      setErrorMsg(null);
      loadingRef.current = true;
      setLoading(true);

      const controller = new AbortController();
      const requestState = { controller, timedOut: false, cancelled: false };
      activeRequestRef.current = requestState;

      const timeoutId = window.setTimeout(() => {
        requestState.timedOut = true;
        controller.abort();
      }, CLIENT_TUTOR_TIMEOUT_MS);

      try {
        const outboundMessages = nextHistory
          .filter((m) => m.id !== 'welcome')
          .slice(-CLIENT_MAX_HISTORY_MESSAGES)
          .map((m) => ({ role: m.role, content: m.content }));

        const res = await fetch('/api/tutor', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            messages: outboundMessages,
            context,
          }),
        });

        const rawText = await res.text();
        if (requestState.cancelled) return;

        const parsed = parseTutorApiResponse(res.status, res.ok, rawText);
        if (!parsed.ok) {
          setErrorMsg(parsed.error);
        } else {
          setMessages((prev) => [
            ...prev,
            { id: `a-${Date.now()}`, role: 'assistant', content: parsed.reply },
          ]);
        }
      } catch (err) {
        if (requestState.cancelled) return;
        if (requestState.timedOut || (err instanceof DOMException && err.name === 'AbortError')) {
          setErrorMsg(
            'The request timed out while waiting for the AI instructor. Please try again.'
          );
        } else {
          setErrorMsg(
            'Unable to reach the AI instructor. Please check your internet connection and try again.'
          );
        }
      } finally {
        window.clearTimeout(timeoutId);
        if (activeRequestRef.current === requestState) {
          activeRequestRef.current = null;
          loadingRef.current = false;
          setLoading(false);
        }
      }
    },
    [context]
  );

  useEffect(() => {
    if (open && queuedPrompt) {
      void sendMessage(queuedPrompt);
      onClearQueuedPrompt();
    }
  }, [open, queuedPrompt, sendMessage, onClearQueuedPrompt]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  if (!open) return null;

  return (
    <div className="fixed inset-y-0 right-0 z-40 flex w-full max-w-[400px] flex-col border-l border-[var(--line-strong)] bg-[var(--sheet)] shadow-2xl">
      {/* Drawer Header */}
      <div className="flex items-center justify-between border-b border-[var(--line)] px-4 py-3">
        <div className="flex items-center gap-2">
          <span
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--ink)]"
            style={{ backgroundColor: 'var(--violet)', color: 'var(--violet-ink)' }}
          >
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <div>
            <h2 className="text-[13px] font-extrabold text-[var(--ink)] leading-tight">
              AI Networking Instructor
            </h2>
            <p className="text-[10.5px] text-[var(--muted)] truncate max-w-[230px]">
              Context: {context.lessonTitle}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              cancelActiveRequest();
              messagesRef.current = [WELCOME_MESSAGE];
              setMessages([WELCOME_MESSAGE]);
              setErrorMsg(null);
            }}
            aria-label="Reset conversation"
            className="rounded-md p-1.5 text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI Instructor"
            className="rounded-md p-1.5 text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Context Pill Strip */}
      <div className="border-b border-[var(--line-soft)] bg-[var(--paper)] px-4 py-2 text-[10.5px] text-[var(--muted)] flex flex-wrap gap-x-3 gap-y-1">
        <span>Module: <strong className="text-[var(--ink)]">{context.moduleTitle}</strong></span>
        <span>Level: <strong className="text-[var(--ink)]">{context.difficulty}</strong></span>
        <span>Progress: <strong className="text-[var(--ink)]">{context.completedCount}/{context.totalLessons}</strong></span>
      </div>

      {/* Chat Transcript */}
      <div className="nl-scroll flex-1 overflow-y-auto p-4 space-y-3">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`rounded-xl border p-3 text-[12px] leading-relaxed whitespace-pre-wrap ${
              m.role === 'user' ? 'ml-6' : 'mr-3'
            }`}
            style={
              m.role === 'user'
                ? {
                    backgroundColor: 'var(--green)',
                    borderColor: 'var(--ink)',
                    color: 'var(--green-ink)',
                  }
                : {
                    backgroundColor: 'var(--surface-elevated)',
                    borderColor: 'var(--line)',
                    color: 'var(--ink)',
                  }
            }
          >
            <div className="mb-1 text-[10px] font-extrabold uppercase tracking-wider opacity-70">
              {m.role === 'user' ? 'You' : 'NetLab Instructor'}
            </div>
            {m.content}
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-3 text-[12px] text-[var(--muted)]">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>Analyzing networking context…</span>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border p-3 text-[11.5px]"
            style={{
              backgroundColor: 'var(--coral)',
              borderColor: 'var(--coral-line)',
              color: 'var(--coral-ink)',
            }}
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Quick Prompts */}
      <div className="border-t border-[var(--line-soft)] px-3 pt-2 pb-1 flex flex-wrap gap-1.5">
        {QUICK_PROMPTS.map((qp) => (
          <button
            key={qp}
            type="button"
            disabled={loading}
            onClick={() => void sendMessage(qp)}
            className="rounded-md border border-[var(--line-strong)] bg-[var(--paper)] px-2 py-1 text-[10.5px] font-medium text-[var(--ink-2)] hover:border-[var(--ink)] hover:text-[var(--ink)] transition-colors cursor-pointer disabled:opacity-50"
          >
            {qp}
          </button>
        ))}
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage(input);
        }}
        className="flex items-center gap-2 border-t border-[var(--line)] p-3"
      >
        <input
          type="text"
          value={input}
          maxLength={CLIENT_MAX_MESSAGE_CHARS}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about TCP, OSPF, VLANs, subnetting…"
          className="flex-1 rounded-lg border border-[var(--line-strong)] bg-[var(--surface-elevated)] px-3 py-2 text-[12px] text-[var(--ink)] placeholder:text-[var(--muted-2)]"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          aria-label="Send question"
          className="nl-btn-pop-sm flex h-9 w-9 shrink-0 items-center justify-center rounded-lg cursor-pointer disabled:opacity-40"
          style={{ backgroundColor: 'var(--green)', color: 'var(--green-ink)' }}
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
};
