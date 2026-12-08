import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  Bot,
  Loader2,
  RotateCcw,
  Send,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import type {
  AppLanguage,
  ChatMessage,
  Medicine,
  PatientProfile,
  SymptomReport,
} from '../../types';
import { postJsonApi } from '../../services/apiClient';
import { UI_COPY } from '../../i18n';

interface AiChatbotViewProps {
  profile: PatientProfile;
  medicines: Medicine[];
  reports: SymptomReport[];
  language: AppLanguage;
}

function createWelcomeMessage(displayName: string, language: AppLanguage): ChatMessage {
  const c = UI_COPY[language].chat;
  return {
    id: 'welcome',
    role: 'assistant',
    text: `${c.welcomePrefix} ${displayName}! ${c.welcomeBody}`,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };
}

export const AiChatbotView: React.FC<AiChatbotViewProps> = ({
  profile,
  medicines,
  reports,
  language,
}) => {
  const copy = UI_COPY[language].chat;
  const latestReport = reports[0] ?? null;
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    createWelcomeMessage(profile.displayName, language),
  ]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === 'welcome'
          ? {
              ...m,
              text: createWelcomeMessage(profile.displayName, language).text,
            }
          : m
      )
    );
  }, [profile.displayName, language]);

  const handleResetChat = () => {
    if (isSending) return;
    setErrorMsg(null);
    setInput('');
    setMessages([createWelcomeMessage(profile.displayName, language)]);
  };

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isSending) return;
    setErrorMsg(null);

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setIsSending(true);

    setTimeout(() => {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 50);

    try {
      const historyPayload = nextMessages
        .filter((m) => m.id !== 'welcome')
        .slice(-10, -1)
        .map((m) => ({
          role: m.role === 'assistant' ? ('model' as const) : ('user' as const),
          text: m.text,
        }));

      const data = await postJsonApi<{ reply: string }>('/api/chat', {
        message: trimmed,
        history: historyPayload,
        language,
        patientContext: {
          name: profile.displayName,
          age: profile.age,
          careSummary: profile.careSummary,
          activeMedicines: medicines
            .filter((m) => m.active)
            .map((m) => `${m.name} (${m.dosage})`),
          latestRiskLevel: latestReport?.riskLevel || 'None recorded',
          latestSymptoms: latestReport?.symptoms || '',
        },
      });

      const assistantMsg: ChatMessage = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        text: data.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not reach the AI Health Guide right now.'
      );
    } finally {
      setIsSending(false);
      setTimeout(() => {
        endRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 50);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className="max-w-4xl space-y-5"
    >
      {/* Header */}
      <section className="bg-gradient-to-br from-[#E6F6F9] via-[#F4FBFB] to-[#E6F7F2] dark:from-[#0B2038] dark:via-[#0F1A2B] dark:to-[#0B2528] border border-[#B6E3DC] dark:border-[#184F52] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#059669] to-[#0284C7] flex items-center justify-center text-white shrink-0">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#0F2438] dark:text-[#F0F6FC]">{copy.title}</h1>
            <p className="text-xs text-[#35536D] dark:text-[#B6CBE0] mt-0.5">{copy.subtitle}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="flex items-center gap-1.5 text-xs text-[#0F766E] dark:text-[#2DD4BF] bg-[#E8F8F4] dark:bg-[#0B2528] border border-[#A7E2D6] dark:border-[#184F52] rounded-lg px-3 py-1.5">
            <ShieldCheck className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF] shrink-0" />
            <span>{copy.nonDiagnosticTag}</span>
          </div>
          {messages.length > 1 && (
            <button
              type="button"
              onClick={handleResetChat}
              disabled={isSending}
              className="px-3 py-1.5 rounded-lg border border-[#D0E3EA] dark:border-[#1C2F47] bg-white dark:bg-[#09111E] hover:bg-[#EAF4F8] dark:hover:bg-[#15253B] text-xs font-semibold text-[#35536D] dark:text-[#B6CBE0] flex items-center gap-1.5 disabled:opacity-50 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{copy.resetChat}</span>
            </button>
          )}
        </div>
      </section>

      {/* Starter Prompt Chips */}
      <div className="flex flex-wrap gap-2">
        {copy.starterPrompts.map((q) => (
          <button
            key={q}
            type="button"
            disabled={isSending}
            onClick={() => void sendMessage(q)}
            className="text-left px-3.5 py-2 rounded-xl bg-white dark:bg-[#0F1A2B] hover:bg-[#EAF4F8] dark:hover:bg-[#15253B] border border-[#D5E6EC] dark:border-[#1C2F47] hover:border-[#A7E2D6] dark:hover:border-[#184F52] shadow-xs dark:shadow-none text-xs font-medium text-[#1E3B54] dark:text-[#E2EDF8] transition-colors disabled:opacity-60"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Chat Thread */}
      <section className="bg-white dark:bg-[#0F1A2B] border border-[#D5E6EC] dark:border-[#1C2F47] shadow-xs dark:shadow-none rounded-2xl flex flex-col h-[520px]">
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className={`flex items-start gap-3 ${
                msg.role === 'user' ? 'flex-row-reverse' : ''
              }`}
            >
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                  msg.role === 'user'
                    ? 'bg-[#0284C7] text-white'
                    : 'bg-[#E8F8F4] dark:bg-[#0B2528] border border-[#A7E2D6] dark:border-[#184F52] text-[#0F766E] dark:text-[#2DD4BF]'
                }`}
              >
                {msg.role === 'user' ? (
                  <UserRound className="w-4 h-4" />
                ) : (
                  <Bot className="w-4 h-4" />
                )}
              </div>

              <div
                className={`max-w-[82%] sm:max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line break-words ${
                  msg.role === 'user'
                    ? 'bg-gradient-to-r from-[#0284C7] to-[#0D9488] text-white'
                    : 'bg-[#F5FAFC] dark:bg-[#09111E] border border-[#DCEBF0] dark:border-[#16263A] text-[#0F2438] dark:text-[#E2EDF8]'
                }`}
              >
                <p>{msg.text}</p>
                <p
                  className={`mt-1.5 text-[11px] font-mono ${
                    msg.role === 'user' ? 'text-sky-100/90' : 'text-[#58758E] dark:text-[#7B96B2]'
                  }`}
                >
                  {msg.timestamp}
                </p>
              </div>
            </motion.div>
          ))}

          {isSending && (
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-[#E8F8F4] dark:bg-[#0B2528] border border-[#A7E2D6] dark:border-[#184F52] flex items-center justify-center text-[#0F766E] dark:text-[#2DD4BF]">
                <Loader2 className="w-4 h-4 animate-spin" />
              </div>
              <div className="rounded-2xl bg-[#F5FAFC] dark:bg-[#09111E] border border-[#DCEBF0] dark:border-[#16263A] px-4 py-3 text-xs text-[#58758E] dark:text-[#7B96B2]">
                {copy.thinking}
              </div>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 flex items-center gap-2 text-xs text-rose-900 dark:text-rose-200"
            >
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Input Bar */}
        <form
          onSubmit={handleSubmit}
          className="p-3 sm:p-4 border-t border-[#DCEBF0] dark:border-[#16263A] flex items-center gap-2 sm:gap-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={copy.placeholder}
            maxLength={1500}
            className="min-w-0 flex-1 rounded-xl border border-[#D0E3EA] dark:border-[#1C2F47] bg-[#F5FAFC] dark:bg-[#09111E] px-3.5 sm:px-4 py-2.5 text-sm text-[#0F2438] dark:text-[#F0F6FC] placeholder:text-[#7B96AE] dark:placeholder:text-[#6481A0] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/40 focus:border-[#14B8A6]"
          />
          <button
            type="submit"
            disabled={isSending || !input.trim()}
            className="px-3.5 sm:px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#059669] to-[#0D9488] hover:from-[#10B981] hover:to-[#14B8A6] text-white text-sm font-semibold flex items-center gap-2 transition-all disabled:opacity-50 shrink-0"
          >
            {isSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            <span className="hidden sm:inline">{copy.send}</span>
          </button>
        </form>
      </section>
    </motion.div>
  );
};
