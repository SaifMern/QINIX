import { useEffect, useRef, useState, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { motion } from "framer-motion";
import { Send, Plus, Loader2, MessageSquare, Trash2, Sparkles, ExternalLink, ThumbsUp, ThumbsDown, BookmarkPlus, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { ToastAction } from "@/components/ui/toast";
import { useNavigate } from "react-router-dom";
import { SUPABASE_URL } from "@/integrations/supabase/config";

interface Conversation {
  id: string;
  title: string;
  updated_at: string;
}

interface Citation {
  id: string;
  label: string;
  url?: string;
  type: string;
  excerpt?: string;
}

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: Citation[];
  rating?: "up" | "down" | null;
  promoted_to_kb_id?: string | null;
}

const SUGGESTIONS = [
  "What are the latest restrictions on bonus advertising in our active territories?",
  "Summarize key regulatory changes detected in the last 30 days.",
  "What disclaimers must we include for sportsbook ads?",
  "Are there affiliate marketing rules we should be aware of?",
];

const CITATION_RE = /\[(S|U|KB|LIVE)(\d+)\]/g;

function renderWithCitations(
  children: ReactNode,
  citations: Citation[],
  onPick: (c: Citation) => void,
): ReactNode {
  const map = new Map(citations.map((c) => [c.id, c]));
  const walk = (node: ReactNode, key: string): ReactNode => {
    if (typeof node === "string") {
      const parts: ReactNode[] = [];
      let last = 0;
      let m: RegExpExecArray | null;
      const re = new RegExp(CITATION_RE.source, "g");
      while ((m = re.exec(node)) !== null) {
        const id = `${m[1]}${m[2]}`;
        const cit = map.get(id);
        if (m.index > last) parts.push(node.slice(last, m.index));
        if (cit) {
          parts.push(
            <button
              key={`${key}-${m.index}`}
              type="button"
              onClick={() => onPick(cit)}
              className="inline-flex align-baseline mx-0.5 px-1.5 py-0 text-[10px] font-medium rounded bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
              title={cit.label}
            >
              {id}
            </button>,
          );
        } else {
          parts.push(m[0]);
        }
        last = m.index + m[0].length;
      }
      if (last < node.length) parts.push(node.slice(last));
      return parts.length ? <>{parts}</> : node;
    }
    if (Array.isArray(node)) return node.map((n, i) => walk(n, `${key}-${i}`));
    return node;
  };
  return walk(children, "c");
}

export default function RegulatoryChat({ organizationId }: { organizationId: string | null }) {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [loadingConv, setLoadingConv] = useState(false);
  const [previewCitation, setPreviewCitation] = useState<Citation | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (organizationId) loadConversations();
     
  }, [organizationId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const loadConversations = async () => {
    if (!organizationId) return;
    const { data } = await supabase
      .from("regulatory_chat_conversations")
      .select("id, title, updated_at")
      .eq("organization_id", organizationId)
      .is("hidden_at", null)
      .order("updated_at", { ascending: false });
    setConversations(data || []);
  };

  const loadMessages = async (convId: string) => {
    setLoadingConv(true);
    setActiveId(convId);
    const { data } = await supabase
      .from("regulatory_chat_messages")
      .select("id, role, content, citations, rating, promoted_to_kb_id")
      .eq("conversation_id", convId)
      .order("created_at", { ascending: true });
    setMessages(
      (data || []).map((m: any) => ({
        id: m.id,
        role: m.role as "user" | "assistant",
        content: m.content,
        citations: Array.isArray(m.citations) ? (m.citations as unknown as Citation[]) : [],
        rating: m.rating ?? null,
        promoted_to_kb_id: m.promoted_to_kb_id ?? null,
      })),
    );
    setLoadingConv(false);
  };

  const newConversation = () => {
    setActiveId(null);
    setMessages([]);
    setInput("");
  };

  // Soft-delete: hide from sidebar but keep messages so the org-wide
  // learning pool retains the Q/A and ratings.
  const deleteConversation = async (id: string) => {
    const { error } = await supabase
      .from("regulatory_chat_conversations")
      .update({ hidden_at: new Date().toISOString() })
      .eq("id", id);
    if (error) {
      toast({ title: "Could not remove conversation", description: error.message, variant: "destructive" });
      return;
    }
    if (activeId === id) newConversation();
    setConversations((prev) => prev.filter((c) => c.id !== id));
    toast({ title: "Conversation removed", description: "Hidden from your list. Insights remain available to compliance." });
  };

  const sendMessage = async (text: string) => {
    if (!text.trim() || !organizationId || streaming) return;
    setStreaming(true);

    let convId = activeId;
    try {
      // Create conversation on first message
      if (!convId) {
        const { data: userData } = await supabase.auth.getUser();
        if (!userData.user) throw new Error("Not authenticated");
        const { data: newConv, error } = await supabase
          .from("regulatory_chat_conversations")
          .insert({
            organization_id: organizationId,
            user_id: userData.user.id,
            title: text.slice(0, 60),
          })
          .select("id, title, updated_at")
          .single();
        if (error || !newConv) throw error || new Error("Failed to create conversation");
        convId = newConv.id;
        setActiveId(convId);
        setConversations((prev) => [newConv, ...prev]);
      }

      // Persist user message
      const userMsg: Message = { id: crypto.randomUUID(), role: "user", content: text };
      setMessages((prev) => [...prev, userMsg, { id: "streaming", role: "assistant", content: "" }]);
      setInput("");

      await supabase.from("regulatory_chat_messages").insert({
        conversation_id: convId,
        role: "user",
        content: text,
      });

      // Build history (exclude the streaming placeholder and the just-added user msg)
      const history = messages.map((m) => ({ role: m.role, content: m.content }));

      // Stream from edge function
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      const url = `${SUPABASE_URL}/functions/v1/regulatory-chat`;
      const resp = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          conversation_id: convId,
          organization_id: organizationId,
          question: text,
          history,
        }),
      });

      if (!resp.ok || !resp.body) {
        const errText = await resp.text().catch(() => "");
        let errMsg = "Failed to get response";
        let isQuota = false;
        try {
          const parsed = JSON.parse(errText);
          errMsg = parsed.error || errMsg;
          isQuota = parsed.code === "chat_quota_exceeded";
        } catch {}
        if (resp.status === 429) errMsg = "Rate limit exceeded, try again shortly.";
        toast({
          title: isQuota ? "Question quota reached" : "Error",
          description: errMsg,
          variant: "destructive",
          action: isQuota ? (
            <ToastAction altText="Buy top-up" onClick={() => navigate("/dashboard/billing#addons")}>
              Buy top-up
            </ToastAction>
          ) : undefined,
        });
        setMessages((prev) => prev.filter((m) => m.id !== "streaming"));
        return;
      }

      let citations: Citation[] = [];

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let assistantText = "";
      let done = false;

      while (!done) {
        const { done: d, value } = await reader.read();
        if (d) break;
        buffer += decoder.decode(value, { stream: true });

        let nl: number;
        while ((nl = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, nl);
          buffer = buffer.slice(nl + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (!line.startsWith("data: ")) continue;
          const json = line.slice(6).trim();
          if (json === "[DONE]") {
            done = true;
            break;
          }
          try {
            const parsed = JSON.parse(json);
            if (Array.isArray(parsed.citations)) {
              citations = parsed.citations as Citation[];
              continue;
            }
            const delta = parsed.choices?.[0]?.delta?.content;
            if (delta) {
              assistantText += delta;
              setMessages((prev) =>
                prev.map((m) => (m.id === "streaming" ? { ...m, content: assistantText } : m)),
              );
            }
          } catch {
            buffer = line + "\n" + buffer;
            break;
          }
        }
      }

      // Persist assistant message
      const { data: saved } = await supabase
        .from("regulatory_chat_messages")
        .insert({
          conversation_id: convId,
          role: "assistant",
          content: assistantText,
          citations: citations as any,
        })
        .select("id")
        .single();

      setMessages((prev) =>
        prev.map((m) =>
          m.id === "streaming"
            ? { id: saved?.id || crypto.randomUUID(), role: "assistant", content: assistantText, citations }
            : m,
        ),
      );

      // Bump conversation updated_at
      await supabase
        .from("regulatory_chat_conversations")
        .update({ updated_at: new Date().toISOString() })
        .eq("id", convId);
      loadConversations();
    } catch (e) {
      console.error(e);
      toast({
        title: "Error",
        description: e instanceof Error ? e.message : "Something went wrong",
        variant: "destructive",
      });
      setMessages((prev) => prev.filter((m) => m.id !== "streaming"));
    } finally {
      setStreaming(false);
    }
  };

  const rateMessage = async (m: Message, rating: "up" | "down") => {
    if (!organizationId) return;
    const next = m.rating === rating ? null : rating;
    setMessages((prev) => prev.map((x) => (x.id === m.id ? { ...x, rating: next } : x)));
    const { error } = await supabase
      .from("regulatory_chat_messages")
      .update({ rating: next, rated_at: new Date().toISOString() })
      .eq("id", m.id);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }
    // Adjust insight vote totals: find the most recent insight matching this answer
    const { data: insight } = await supabase
      .from("regulatory_insights")
      .select("id, upvotes, downvotes")
      .eq("organization_id", organizationId)
      .eq("answer", m.content)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (insight) {
      const delta = (prev: "up" | "down" | null, nxt: "up" | "down" | null) => {
        let up = 0, down = 0;
        if (prev === "up") up -= 1;
        if (prev === "down") down -= 1;
        if (nxt === "up") up += 1;
        if (nxt === "down") down += 1;
        return { up, down };
      };
      const d = delta(m.rating ?? null, next);
      await supabase
        .from("regulatory_insights")
        .update({
          upvotes: Math.max(0, (insight.upvotes ?? 0) + d.up),
          downvotes: Math.max(0, (insight.downvotes ?? 0) + d.down),
        })
        .eq("id", insight.id);
    }
  };

  const promoteToKb = async (m: Message) => {
    if (!organizationId) return;
    // Find prior user message (the question) by walking backwards
    const idx = messages.findIndex((x) => x.id === m.id);
    const question = idx > 0 ? messages.slice(0, idx).reverse().find((x) => x.role === "user")?.content : "";
    const title = (question || "Insight").slice(0, 80);
    const { data: kbRow, error } = await supabase
      .from("knowledge_base_docs")
      .insert({
        organization_id: organizationId,
        title: `Q&A: ${title}`,
        content_text: `Question: ${question}\n\nAnswer:\n${m.content}`,
        is_active: true,
      })
      .select("id")
      .single();
    if (error) {
      toast({ title: "Could not promote", description: error.message, variant: "destructive" });
      return;
    }
    await supabase
      .from("regulatory_chat_messages")
      .update({ promoted_to_kb_id: kbRow.id })
      .eq("id", m.id);
    setMessages((prev) => prev.map((x) => (x.id === m.id ? { ...x, promoted_to_kb_id: kbRow.id } : x)));
    toast({ title: "Promoted to Knowledge Base", description: "This answer is now part of your policy library." });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-4 h-[calc(100vh-220px)] min-h-[500px]">
      {/* Sidebar */}
      <Card className="flex flex-col p-3 overflow-hidden">
        <Button onClick={newConversation} variant="default" size="sm" className="mb-3 w-full">
          <Plus className="w-4 h-4 mr-2" /> New chat
        </Button>
        <ScrollArea className="flex-1">
          <div className="space-y-1">
            {conversations.length === 0 && (
              <p className="text-xs text-muted-foreground px-2 py-3">No conversations yet.</p>
            )}
            {conversations.map((c) => (
              <div
                key={c.id}
                className={`group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-md px-2 py-2 cursor-pointer text-sm hover:bg-secondary ${
                  activeId === c.id ? "bg-secondary" : ""
                }`}
                onClick={() => loadMessages(c.id)}
              >
                <MessageSquare className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                <span className="min-w-0 truncate">{c.title}</span>
                <button
                  type="button"
                  className="inline-flex shrink-0 items-center justify-center rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (confirm("Remove this conversation from your list?")) {
                      deleteConversation(c.id);
                    }
                  }}
                  aria-label="Delete conversation"
                  title="Delete conversation"
                >
                  <Trash2 className="w-4 h-4" />
                  <span className="sr-only">Delete conversation</span>
                </button>
              </div>
            ))}
          </div>
        </ScrollArea>
      </Card>

      {/* Chat area */}
      <Card className="flex flex-col overflow-hidden">
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-6">
          {loadingConv ? (
            <div className="flex items-center justify-center h-full">
              <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
            </div>
          ) : messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center max-w-xl mx-auto">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                <Sparkles className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-lg font-semibold mb-2">Ask Regulatory</h3>
              <p className="text-sm text-muted-foreground mb-6">
                Ask questions about regulations across your active sources, monitored updates, and internal policies.
                Answers are grounded in your organization's data with inline citations.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 w-full">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => sendMessage(s)}
                    className="text-left text-sm border border-border rounded-md p-3 hover:bg-secondary hover:border-primary/30 transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-6 max-w-3xl mx-auto">
              {messages.map((m) => (
                <motion.div
                  key={m.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={m.role === "user" ? "flex justify-end" : ""}
                >
                  {m.role === "user" ? (
                    <div className="bg-primary text-primary-foreground rounded-2xl rounded-tr-sm px-4 py-2.5 max-w-[80%]">
                      <p className="text-sm whitespace-pre-wrap">{m.content}</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="prose prose-sm dark:prose-invert max-w-none prose-p:my-2 prose-ul:my-2 prose-headings:mt-4">
                        {m.content ? (
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                            components={{
                              p: ({ children }) => <p>{renderWithCitations(children, m.citations || [], setPreviewCitation)}</p>,
                              li: ({ children }) => <li>{renderWithCitations(children, m.citations || [], setPreviewCitation)}</li>,
                            }}
                          >
                            {m.content}
                          </ReactMarkdown>
                        ) : (
                          <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                        )}
                      </div>
                      {m.citations && m.citations.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-border">
                          <span className="text-xs text-muted-foreground mr-1">Sources:</span>
                          {m.citations.slice(0, 12).map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => setPreviewCitation(c)}
                              className="focus:outline-none"
                            >
                              <Badge variant="outline" className="text-xs gap-1 cursor-pointer hover:bg-secondary">
                                [{c.id}] {c.label.slice(0, 40)}
                                {c.url && <ExternalLink className="w-3 h-3" />}
                              </Badge>
                            </button>
                          ))}
                        </div>
                      )}
                      {!String(m.id).startsWith("streaming") && m.content && (
                        <div className="flex items-center gap-1 pt-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            className={`h-7 px-2 ${m.rating === "up" ? "text-primary" : "text-muted-foreground"}`}
                            onClick={() => rateMessage(m, "up")}
                            title="Helpful — boost this insight"
                          >
                            <ThumbsUp className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className={`h-7 px-2 ${m.rating === "down" ? "text-destructive" : "text-muted-foreground"}`}
                            onClick={() => rateMessage(m, "down")}
                            title="Not helpful — demote this insight"
                          >
                            <ThumbsDown className="w-3.5 h-3.5" />
                          </Button>
                          {m.promoted_to_kb_id ? (
                            <span className="inline-flex items-center gap-1 text-xs text-primary ml-2">
                              <Check className="w-3.5 h-3.5" /> In Knowledge Base
                            </span>
                          ) : (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2 text-muted-foreground"
                              onClick={() => promoteToKb(m)}
                              title="Save as a Knowledge Base policy"
                            >
                              <BookmarkPlus className="w-3.5 h-3.5 mr-1" /> Save to KB
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          )}
        </div>

        <div className="border-t border-border p-3">
          <Alert className="mb-2 py-2">
            <AlertDescription className="text-xs">
              Answers are AI-generated based on your sources and should be reviewed by qualified legal counsel before
              acting.
            </AlertDescription>
          </Alert>
          <div className="flex gap-2 items-end">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a regulatory question..."
              className="min-h-[60px] resize-none"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage(input);
                }
              }}
              disabled={streaming || !organizationId}
            />
            <Button
              onClick={() => sendMessage(input)}
              disabled={streaming || !input.trim() || !organizationId}
              size="icon"
              className="h-[60px] w-[60px]"
            >
              {streaming ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </Button>
          </div>
        </div>
      </Card>

      <Dialog open={!!previewCitation} onOpenChange={(o) => !o && setPreviewCitation(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Badge variant="outline" className="text-xs">[{previewCitation?.id}]</Badge>
              <span className="truncate">{previewCitation?.label}</span>
            </DialogTitle>
            <DialogDescription className="text-xs capitalize">
              {previewCitation?.type === "kb" ? "Internal knowledge base" : previewCitation?.type === "live" ? "Live-scraped source" : previewCitation?.type === "update" ? "Detected regulatory update" : "Active regulatory source"}
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="max-h-[60vh] pr-4">
            <div className="text-sm whitespace-pre-wrap text-foreground/90">
              {previewCitation?.excerpt || "No excerpt captured for this citation."}
            </div>
          </ScrollArea>
          {previewCitation?.url && (
            <div className="pt-2">
              <a href={previewCitation.url} target="_blank" rel="noopener noreferrer">
                <Button variant="outline" size="sm" className="gap-2">
                  <ExternalLink className="w-3 h-3" /> Open source
                </Button>
              </a>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
