import MessageBubble from "./MessageBubble";

import { useDispatch, useSelector } from "react-redux";
import { getMessages, deleteMessageApi } from "../features/message.api";
import { sendPrompt } from "../features/agent.api";
import { setArtifacts, setMessages, setIsLoading, removeMessage, updateMessage } from "../redux/message.slice";
import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useRef, useState, useCallback } from "react";
import { ArrowDown, Code, FileText, Lightbulb, Sparkles, Bot } from "lucide-react";
function NeuralPulse() {
  return (
    <div className="relative w-8 h-8 flex items-center justify-center shrink-0">
      {/* Outer sweeping radar/pulse rings */}
      {[0, 0.6, 1.2].map((delay, i) => (
        <motion.span
          key={i}
          className="absolute inset-0 rounded-full border border-[var(--accent)]"
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 2, opacity: [0, 0.8, 0] }}
          transition={{
            duration: 2,
            repeat: Infinity,
            delay,
            ease: "cubic-bezier(0.4, 0, 0.2, 1)", // Standard Tailwind ease-out
          }}
        />
      ))}
      {/* Inner glowing orb */}
      <motion.div
        className="relative w-3 h-3 rounded-full bg-[var(--accent)]"
        style={{ boxShadow: "0 0 15px 2px var(--accent-glow)" }}
        animate={{ scale: [1, 1.3, 1], opacity: [0.8, 1, 0.8] }}
        transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
      >
        <div className="absolute inset-0 rounded-full bg-white opacity-50 blur-[1px]" />
      </motion.div>
    </div>
  );
}

const THINKING_STEPS = [
  "Analyzing context and prompt...",
  "Formulating solution architecture...",
  "Generating response and code...",
  "Finalizing output..."
];

function GeneratingIndicator() {
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setStepIndex((prev) => (prev + 1) % THINKING_STEPS.length);
    }, 2500);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex flex-col gap-3 max-w-[85%] py-3">
      <div className="flex items-center gap-3">
        <NeuralPulse />
        <AnimatePresence mode="wait">
          <motion.div
            key={stepIndex}
            initial={{ opacity: 0, x: -10, filter: "blur(4px)" }}
            animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, x: 10, filter: "blur(4px)" }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="text-[13.5px] font-semibold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-slate-200 to-slate-500"
          >
            {THINKING_STEPS[stepIndex]}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Sweeping OLED Cyan Gradient Skeleton Lines */}
      <div className="flex flex-col gap-2.5 pl-[44px] w-full max-w-[320px]">
        {[100, 85, 45].map((width, i) => (
          <div key={i} className="h-[8px] rounded-full bg-white/[0.04] overflow-hidden relative shadow-inner" style={{ width: `${width}%` }}>
            <motion.div
              className="absolute top-0 bottom-0 left-0 w-[60%] bg-gradient-to-r from-transparent via-[var(--accent)] to-transparent opacity-60"
              initial={{ x: "-100%" }}
              animate={{ x: "200%" }}
              transition={{
                duration: 1.5,
                repeat: Infinity,
                ease: "linear",
                delay: i * 0.15
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function MessageList({ onSelectSuggestion }) {

  const scrollRef = useRef(null);
  const bottomRef = useRef(null);
  const { messages, isLoading } = useSelector(state => state.message);
  const { selectedConversation } = useSelector(state => state.conversation);
  const dispatch = useDispatch();
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const isAutoScrollRef = useRef(true);

  const scrollToBottom = useCallback(() => {
    isAutoScrollRef.current = true;
    requestAnimationFrame(() => {
      bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    });
  }, []);

  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const isNearBottom = distanceFromBottom < 120;
    isAutoScrollRef.current = isNearBottom;
    setShowScrollBtn(!isNearBottom);
  }, []);

  useEffect(() => {
    if (isAutoScrollRef.current) {
      requestAnimationFrame(() => {
        bottomRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "end"
        });
      });
    }
  }, [messages.length, isLoading]);



  const handleDelete = async (messageId) => {
    dispatch(removeMessage(messageId));
    try {
      await deleteMessageApi(messageId);
    } catch (error) {
      console.error("Failed to delete message:", error);
    }
  };

  const handleRegenerate = async (assistantIndex) => {
    const userMessage = [...messages].slice(0, assistantIndex).reverse().find(m => m.role === "user");
    if (!userMessage || !selectedConversation) return;

    dispatch(setIsLoading(true));

    try {
      const formData = new FormData();
      formData.append("conversationId", selectedConversation._id);
      formData.append("prompt", userMessage.content);
      formData.append("agent", "auto");

      const data = await sendPrompt(formData);

      dispatch(updateMessage({
        index: assistantIndex,
        content: data.answer,
        images: data.images,
        artifacts: data.artifacts || []
      }));

      if (data.artifacts) {
        dispatch(setArtifacts(data.artifacts));
      }
    } catch (error) {
      console.error("Regenerate failed:", error);
    } finally {
      dispatch(setIsLoading(false));
    }
  };

  return (
    <div className="relative flex-1 overflow-hidden">
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="nexus-scrollbar h-full overflow-y-auto px-6 pt-[72px] pb-6 space-y-5"
      >
      {messages.length === 0 && !isLoading ? (
        <div className="min-h-full flex flex-col items-center px-4">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="flex flex-col items-center text-center max-w-2xl w-full mt-2 md:mt-4 mb-auto pb-4"
          >
            <div className="w-16 h-16 mb-6 rounded-2xl bg-gradient-to-br from-[#14b4dc]/20 to-[#0d9488]/20 flex items-center justify-center border border-[#14b4dc]/30 shadow-[0_0_30px_rgba(20,180,220,0.15)]">
              <Bot size={32} className="text-[#14b4dc]" />
            </div>
            
            <h1 className="text-3xl md:text-4xl font-semibold text-transparent bg-clip-text bg-gradient-to-r from-slate-100 to-slate-400 tracking-tight mb-3">
              How can I help you today?
            </h1>
            <p className="text-[15px] text-slate-500 max-w-md leading-relaxed mb-10">
              I'm NexusAI, your advanced assistant. Ask me to write code, analyze documents, or brainstorm ideas.
            </p>

            <div className="bg-[var(--bg-surface)] backdrop-blur-md border border-[var(--border)] p-3 rounded-2xl shadow-premium w-full max-w-3xl">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {[
                  { title: "Analyze a document", desc: "Upload a PDF and ask questions", icon: FileText, color: "text-[var(--accent)]", bg: "bg-[var(--accent-dim)]" },
                  { title: "Write a React app", desc: "Generate complete frontend code", icon: Code, color: "text-[var(--accent)]", bg: "bg-[var(--accent-dim)]" },
                  { title: "Explain a concept", desc: "Break down complex topics simply", icon: Lightbulb, color: "text-[var(--accent)]", bg: "bg-[var(--accent-dim)]" },
                  { title: "Brainstorm ideas", desc: "Get creative solutions and angles", icon: Sparkles, color: "text-[var(--accent)]", bg: "bg-[var(--accent-dim)]" }
                ].map((s, i) => (
                  <motion.button
                    key={i}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: i * 0.1, ease: "easeOut" }}
                    onClick={() => onSelectSuggestion && onSelectSuggestion(s.title)}
                    className="flex items-start gap-4 p-4 text-left rounded-xl bg-transparent border border-[var(--border)] hover:border-[var(--accent-glow)] hover:bg-[var(--accent-dim)] transition-colors duration-200 group cursor-pointer"
                  >
                    <div className={`p-2.5 rounded-lg ${s.bg}`}>
                      <s.icon size={18} className={s.color} />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)] tracking-tight">{s.title}</h3>
                      <p className="text-xs text-[var(--text-secondary)] mt-0.5">{s.desc}</p>
                    </div>
                  </motion.button>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      ) : (
        <>
          {messages.map((msg, i) => (
            <motion.div
              key={msg._id || i}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
            >
              <MessageBubble
                role={msg.role}
                content={msg.content}
                images={msg?.images || []}
                messageId={msg._id}
                isLast={i === messages.length - 1}
                onRegenerate={() => handleRegenerate(i)}
                onDelete={handleDelete}
              />
            </motion.div>
          ))}

          {isLoading && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
            >
              <GeneratingIndicator />
            </motion.div>
          )}
        
        </>
      )}
        <div ref={bottomRef} />
      </div>

      <AnimatePresence>
        {showScrollBtn && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 10 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            onClick={scrollToBottom}
            className="absolute bottom-5 left-1/2 -translate-x-1/2 z-30 flex items-center justify-center w-10 h-10 rounded-full bg-[#0f1e2e] border border-[rgba(20,180,220,0.2)] text-slate-300 hover:text-[#14b4dc] hover:border-[#14b4dc]/40 hover:bg-[#14b4dc]/5 shadow-lg shadow-black/30 cursor-pointer transition-colors duration-150"
            title="Scroll to bottom"
          >
            <ArrowDown size={16} />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}