
"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Bot,
  X,
  Send,
  Sparkles,
  ShoppingBasket,
  MessageCircle,
  Loader2,
  Trash2,
} from "lucide-react";

type Message = {
  role: "user" | "model";
  content: string;
};

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const suggestions = [
  "Recommend fresh groceries",
  "Help me plan weekly groceries",
  "Suggest a healthy breakfast",
  "What can I cook today?",
];

export function AIGroceryAssistant() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [retryMessage, setRetryMessage] = useState("");

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading, error]);

  useEffect(() => {
    if (!open) return;

    const timer = window.setTimeout(() => inputRef.current?.focus(), 150);
    return () => window.clearTimeout(timer);
  }, [open]);

  const sendMessage = async (
    event?: FormEvent<HTMLFormElement>,
    suggestedMessage?: string,
    isRetry = false,
  ) => {
    event?.preventDefault();

    const message = (suggestedMessage ?? input).trim();

    if (!message || loading) return;

    const previousMessages = isRetry
      ? messages.slice(0, -1).slice(-10)
      : messages.slice(-10);

    if (!isRetry) {
      setMessages((current) => [
        ...current,
        { role: "user", content: message },
      ]);
    }

    setInput("");
    setError("");
    setRetryMessage("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/ai/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message,
          history: previousMessages,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "The assistant is temporarily unavailable.",
        );
      }

      setMessages((current) => [
        ...current,
        { role: "model", content: data.message },
      ]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
      setRetryMessage(message);
    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => {
    if (loading) return;

    setMessages([]);
    setError("");
    setRetryMessage("");
    setInput("");
  };

  return (
    <>
      {open && (
        <section
          aria-label="GreenBasket AI Grocery Assistant"
          className="fixed bottom-24 right-4 z-[100] flex h-[min(620px,calc(100dvh-120px))] w-[min(400px,calc(100vw-32px))] flex-col overflow-hidden rounded-3xl border border-[#e4ebdf] bg-white shadow-2xl shadow-[#193b24]/15 sm:bottom-24 sm:right-6"
        >
          <div className="flex items-center justify-between bg-[#244c2b] px-5 py-4 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15">
                <Bot size={25} />
              </div>

              <div>
                <h2 className="text-sm font-bold">GreenBasket AI</h2>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-white/70">
                  <span className="h-2 w-2 rounded-full bg-[#9edb79]" />
                  Your grocery assistant
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={clearChat}
                disabled={loading}
                aria-label="Clear conversation"
                title="Clear conversation"
                className="rounded-xl p-2 text-white/80 transition hover:bg-white/10 hover:text-white disabled:opacity-40"
              >
                <Trash2 size={17} />
              </button>

              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close assistant"
                className="rounded-xl p-2 text-white/80 transition hover:bg-white/10 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto bg-[#fafcf8] p-4">
            {messages.length === 0 ? (
              <div className="flex min-h-full flex-col items-center justify-center py-6 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-[#eaf3e5] text-[#397b3c]">
                  <ShoppingBasket size={32} />
                </div>

                <h3 className="mt-5 text-lg font-extrabold text-[#244c2b]">
                  Hello, food lover!
                </h3>

                <p className="mt-2 max-w-[260px] text-sm leading-6 text-[#718071]">
                  Need help choosing groceries, planning meals or finding
                  something delicious? I&apos;m here to help.
                </p>

                <div className="mt-7 w-full space-y-2">
                  <p className="mb-3 text-left text-xs font-bold uppercase tracking-wider text-[#8b9988]">
                    Try asking
                  </p>

                  {suggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => sendMessage(undefined, suggestion)}
                      disabled={loading}
                      className="flex w-full items-center justify-between rounded-xl border border-[#e7eee2] bg-white px-3.5 py-3 text-left text-xs font-semibold text-[#425c42] transition hover:border-[#a9c89b] hover:bg-[#f4f9f0] disabled:opacity-50"
                    >
                      {suggestion}
                      <Sparkles
                        size={14}
                        className="shrink-0 text-[#75a85c]"
                      />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((message, index) => (
                <div
                  key={index}
                  className={`flex ${
                    message.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[88%] whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-sm leading-6 ${
                      message.role === "user"
                        ? "rounded-br-md bg-[#397b3c] text-white"
                        : "rounded-bl-md border border-[#e8eee5] bg-white text-[#344534] shadow-sm"
                    }`}
                  >
                    {message.content}
                  </div>
                </div>
              ))
            )}

            {loading && (
              <div className="flex justify-start">
                <div className="flex items-center gap-2 rounded-2xl rounded-bl-md border border-[#e8eee5] bg-white px-4 py-3 text-xs text-[#718071]">
                  <Loader2
                    size={15}
                    className="animate-spin text-[#397b3c]"
                  />
                  Finding the best answer...
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-100 bg-red-50 px-3 py-2.5 text-xs leading-5 text-red-600"
              >
                <p>{error}</p>

                <button
                  type="button"
                  onClick={() => sendMessage(undefined, retryMessage, true)}
                  disabled={loading || !retryMessage}
                  className="mt-2 font-bold underline disabled:opacity-50"
                >
                  Try again
                </button>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={sendMessage}
            className="border-t border-[#e8eee5] bg-white p-3"
          >
            <div className="flex items-center gap-2 rounded-2xl border border-[#e2eadd] bg-[#f8faf6] p-1.5 pl-4 transition focus-within:border-[#8db77c]">
              <input
                ref={inputRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="Ask me anything about groceries..."
                maxLength={1200}
                disabled={loading}
                className="min-w-0 flex-1 bg-transparent py-2 text-sm text-[#344534] outline-none placeholder:text-[#9aa597] disabled:opacity-50"
              />

              <button
                type="submit"
                disabled={!input.trim() || loading}
                aria-label="Send message"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#397b3c] text-white transition hover:bg-[#2d6531] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Send size={17} />
              </button>
            </div>

            <p className="mt-2 text-center text-[10px] text-[#a0aa9d]">
              Powered by Gemini | GreenBasket AI Assistant
            </p>
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-label={open ? "Close AI assistant" : "Open AI grocery assistant"}
        className="fixed bottom-5 right-5 z-[100] flex h-14 items-center gap-2.5 rounded-full bg-[#397b3c] px-5 text-white shadow-xl shadow-[#397b3c]/25 transition hover:-translate-y-1 hover:bg-[#2d6531] sm:bottom-6 sm:right-6"
      >
        {open ? <X size={21} /> : <MessageCircle size={21} />}

        <span className="text-sm font-bold">
          {open ? "Close" : "Ask GreenBasket AI"}
        </span>

        {!open && <Sparkles size={16} className="text-[#d8efc9]" />}
      </button>
    </>
  );
}
