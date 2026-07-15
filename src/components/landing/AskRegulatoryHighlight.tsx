import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Button } from "@/components/ui/button";
import { ArrowRight, MessagesSquare, ShieldCheck, Sparkles, Loader2, Lock, Send } from "lucide-react";
import { Link } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { SUPABASE_URL } from "@/integrations/supabase/config";

const SUGGESTIONS = [
  "What disclaimers does the UKGC require on Google Search ads?",
  "Does the MGA allow 'risk-free' language in Meta ads?",
  "Which jurisdictions mandate an 18+ age gate on every creative?",
];

const STORAGE_KEY = "qinix_demo_chat_count";
const CLIENT_ID_KEY = "qinix_demo_client_id";
const FREE_LIMIT = 2;
const DEMO_ENDPOINT = `${SUPABASE_URL}/functions/v1/regulatory-chat-public`;

// Stable per-browser identifier persisted in localStorage AND as a 1-year cookie.
// Used server-side as a fallback rate-limit key (combined with UA + Accept-Language)
// so abuse via IPv6/CGNAT IP rotation still gets caught.
function getOrCreateClientId(): string {
  try {
    let id = localStorage.getItem(CLIENT_ID_KEY);
    if (!id) {
      id = (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`);
      localStorage.setItem(CLIENT_ID_KEY, id);
    }
    // Mirror to a long-lived cookie so the ID survives localStorage clears
    // when a cookie store is still around (and vice-versa).
    if (typeof document !== "undefined" && !document.cookie.includes(`${CLIENT_ID_KEY}=`)) {
      document.cookie = `${CLIENT_ID_KEY}=${id}; path=/; max-age=31536000; SameSite=Lax`;
    }
    return id;
  } catch {
    return "anon";
  }
}

// Best-effort fire-and-forget analytics tracking
function trackDemoEvent(event_type: string, metadata: Record<string, unknown> = {}) {
  try {
    fetch(DEMO_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-demo-client-id": getOrCreateClientId(),
      },
      body: JSON.stringify({ action: "track", event_type, metadata }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // ignore
  }
}

interface DemoMessage {
  role: "user" | "assistant";
  content: string;
}

const AskRegulatoryHighlight = () => {
  const { toast } = useToast();
  const [messages, setMessages] = useState<DemoMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [usedCount, setUsedCount] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stored = parseInt(localStorage.getItem(STORAGE_KEY) || "0", 10);
    setUsedCount(Number.isFinite(stored) ? stored : 0);
    trackDemoEvent("demo_viewed");
     
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  const remaining = Math.max(0, FREE_LIMIT - usedCount);
  const limitReached = usedCount >= FREE_LIMIT;

  const send = async (text: string, source: "input" | "suggestion" = "input") => {
    const q = text.trim();
    if (!q || loading) return;
    if (limitReached) {
      trackDemoEvent("limit_reached_client", { trigger: "send_attempt" });
      toast({
        title: "Demo limit reached",
        description: "Book a demo to continue and ground answers in your live sources.",
      });
      return;
    }

    if (source === "suggestion") {
      trackDemoEvent("suggestion_clicked", { length: q.length });
    }

    const newHistory = [...messages, { role: "user" as const, content: q }];
    setMessages(newHistory);
    setInput("");
    setLoading(true);

    try {
      const resp = await fetch(DEMO_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-demo-client-id": getOrCreateClientId(),
        },
        body: JSON.stringify({
          action: "ask",
          question: q,
          history: messages.map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        // Server enforced IP limit, force the client into limit_reached state too
        if (resp.status === 429 && data?.code === "demo_ip_limit") {
          setUsedCount(FREE_LIMIT);
          localStorage.setItem(STORAGE_KEY, String(FREE_LIMIT));
        }
        throw new Error(data?.error || "Demo unavailable");
      }
      const answer = String(data.answer || "");
      setMessages([...newHistory, { role: "assistant", content: answer }]);
      const next = usedCount + 1;
      setUsedCount(next);
      localStorage.setItem(STORAGE_KEY, String(next));
    } catch (e) {
      toast({
        title: "Couldn't get an answer",
        description: e instanceof Error ? e.message : "Please try again.",
        variant: "destructive",
      });
      setMessages(messages); // roll back
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="py-24 bg-secondary/30 overflow-hidden">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center max-w-6xl mx-auto">
          {/* Left: Value Proposition */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-accent/10 border border-accent/20 mb-6">
              <MessagesSquare className="w-4 h-4 text-accent" />
              <span className="text-sm font-medium text-accent">Live demo · No sign-up required</span>
            </div>

            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-foreground mb-6 leading-tight">
              Ask Regulatory <span className="text-accent">Anything</span>
            </h2>

            <p className="text-lg text-muted-foreground mb-8 leading-relaxed">
              Try the real assistant right here. Get instant answers grounded in publicly known
              regulator guidance, with citations, then book a demo to wire it to your live sources,
              internal policies and active territories so your team can decide faster.
            </p>

            <ul className="space-y-4 mb-8">
              {[
                "Natural language queries, no keyword guessing",
                "Cites the regulator, the policy, the section",
                "In-product version is grounded in your KB and active territories",
                "Available to every team member, compliance, marketing, legal",
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                  <span className="text-sm text-foreground/80">{item}</span>
                </li>
              ))}
            </ul>

            <Button variant="hero" size="lg" asChild>
              <Link
                to="/contact"
                onClick={() => trackDemoEvent("signup_clicked", { placement: "hero" })}
              >
                Book a demo now
                <ArrowRight className="w-5 h-5" />
              </Link>
            </Button>
          </motion.div>

          {/* Right: Live Demo Chat */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <div className="rounded-2xl border border-border bg-card shadow-xl shadow-accent/5 overflow-hidden flex flex-col h-[560px]">
              {/* Chat Header */}
              <div className="px-5 py-4 border-b border-border bg-muted/50 flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-accent" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">Ask Regulatory · Demo</p>
                  <p className="text-[10px] text-muted-foreground">
                    {limitReached
                      ? "Demo limit reached"
                      : `${remaining} free question${remaining === 1 ? "" : "s"} remaining`}
                  </p>
                </div>
                <div className="ml-auto flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
                  <span className="text-[10px] text-muted-foreground">Live AI</span>
                </div>
              </div>

              {/* Messages */}
              <div ref={scrollRef} className="flex-1 overflow-y-auto p-5 space-y-4">
                {messages.length === 0 && (
                  <div className="space-y-3">
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                      Try a question
                    </p>
                    {SUGGESTIONS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => send(s, "suggestion")}
                        disabled={loading || limitReached}
                        className="w-full text-left text-sm border border-border rounded-lg p-3 hover:bg-secondary hover:border-accent/40 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}

                {messages.map((m, i) => (
                  <div key={i} className={m.role === "user" ? "flex justify-end" : "flex items-start gap-3"}>
                    {m.role === "assistant" && (
                      <div className="w-6 h-6 rounded-md bg-accent/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Sparkles className="w-3 h-3 text-accent" />
                      </div>
                    )}
                    <div
                      className={
                        m.role === "user"
                          ? "max-w-[85%] bg-primary/10 rounded-2xl rounded-tr-sm px-4 py-2.5 text-sm text-foreground"
                          : "max-w-[90%] bg-muted rounded-2xl rounded-tl-sm px-4 py-3 text-sm text-foreground/90 prose prose-sm dark:prose-invert prose-p:my-1 prose-headings:my-2 prose-ul:my-1 max-w-none"
                      }
                    >
                      {m.role === "assistant" ? (
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown>
                      ) : (
                        m.content
                      )}
                    </div>
                  </div>
                ))}

                {loading && (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Thinking…
                  </div>
                )}

                {limitReached && !loading && (
                  <div className="rounded-xl border border-accent/30 bg-accent/5 p-5 text-center">
                    <Lock className="w-5 h-5 text-accent mx-auto mb-2" />
                    <p className="text-sm font-semibold text-foreground mb-1">
                      You've used your free demo questions
                    </p>
                    <p className="text-xs text-muted-foreground mb-4">
                      Book a demo today to see it grounded in your live sources,
                      internal policies, and active territories.
                    </p>
                    <Button variant="hero" size="sm" asChild>
                      <Link
                        to="/contact"
                        onClick={() => trackDemoEvent("signup_clicked", { placement: "limit_card" })}
                      >
                        Book a demo today <ArrowRight className="w-4 h-4" />
                      </Link>
                    </Button>
                  </div>
                )}
              </div>

              {/* Input */}
              <div className="px-4 py-3 border-t border-border bg-muted/30">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    send(input);
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={limitReached ? "Book a demo to continue…" : "Ask a compliance question…"}
                    disabled={loading || limitReached}
                    className="flex-1 bg-background border border-border rounded-full px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 disabled:opacity-50"
                    maxLength={500}
                  />
                  <button
                    type="submit"
                    disabled={loading || limitReached || !input.trim()}
                    className="w-9 h-9 rounded-full bg-accent flex items-center justify-center text-accent-foreground disabled:opacity-40 disabled:cursor-not-allowed hover:bg-accent/90 transition-colors"
                    aria-label="Send"
                  >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  </button>
                </form>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default AskRegulatoryHighlight;
