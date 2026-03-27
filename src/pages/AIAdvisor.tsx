import { useState, useRef, useEffect } from "react";
import PageHeader from "@/components/PageHeader";
import PremiumGate from "@/components/PremiumGate";
import { Bot, Send, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";

type Msg = { role: "user" | "assistant"; content: string };

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-chat`;

const AIChatContent = () => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [context, setContext] = useState<any>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    // Load chat history + user context
    const load = async () => {
      const [chatRes, tanahRes, hasilRes, kosRes, profileRes] = await Promise.all([
        supabase.from("chat_history").select("role, content").eq("user_id", user.id).order("created_at", { ascending: true }),
        supabase.from("tanah").select("keluasan").eq("user_id", user.id),
        supabase.from("hasil").select("hasil_kg, pendapatan_rm").eq("user_id", user.id),
        supabase.from("kos").select("jumlah_rm").eq("user_id", user.id),
        supabase.from("profiles").select("nama, negeri, jenis_tanaman").eq("user_id", user.id).maybeSingle(),
      ]);
      if (chatRes.data) setMessages(chatRes.data as Msg[]);
      setContext({
        keluasan: (tanahRes.data || []).reduce((s, t) => s + Number(t.keluasan), 0),
        hasil: (hasilRes.data || []).reduce((s, h) => s + Number(h.hasil_kg), 0),
        pendapatan: (hasilRes.data || []).reduce((s, h) => s + Number(h.pendapatan_rm), 0),
        kos: (kosRes.data || []).reduce((s, k) => s + Number(k.jumlah_rm), 0),
        negeri: profileRes.data?.negeri || "",
        jenisTanaman: profileRes.data?.jenis_tanaman || "",
      });
    };
    load();
  }, [user]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const send = async () => {
    if (!input.trim() || isLoading || !user) return;
    const userMsg: Msg = { role: "user", content: input.trim() };
    setInput("");
    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    await supabase.from("chat_history").insert({ user_id: user.id, role: "user", content: userMsg.content });

    let assistantSoFar = "";
    try {
      const resp = await fetch(CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ messages: [...messages, userMsg], context }),
      });

      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}));
        throw new Error(err.error || "Ralat AI");
      }

      const reader = resp.body!.getReader();
      const decoder = new TextDecoder();
      let textBuffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        textBuffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
          let line = textBuffer.slice(0, newlineIndex);
          textBuffer = textBuffer.slice(newlineIndex + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (line.startsWith(":") || line.trim() === "") continue;
          if (!line.startsWith("data: ")) continue;
          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") break;
          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              assistantSoFar += content;
              setMessages((prev) => {
                const last = prev[prev.length - 1];
                if (last?.role === "assistant") {
                  return prev.map((m, i) => (i === prev.length - 1 ? { ...m, content: assistantSoFar } : m));
                }
                return [...prev, { role: "assistant", content: assistantSoFar }];
              });
            }
          } catch {
            textBuffer = line + "\n" + textBuffer;
            break;
          }
        }
      }

      if (assistantSoFar) {
        await supabase.from("chat_history").insert({ user_id: user.id, role: "assistant", content: assistantSoFar });
      }
    } catch (e: any) {
      toast.error(e.message || "Ralat berlaku");
    } finally {
      setIsLoading(false);
    }
  };

  const clearHistory = async () => {
    if (!user) return;
    await supabase.from("chat_history").delete().eq("user_id", user.id);
    setMessages([]);
    toast.success("Sejarah chat dipadam");
  };

  return (
    <div className="flex flex-col h-screen pb-16">
      <div className="px-5 pt-6">
        <div className="flex items-center justify-between max-w-lg mx-auto">
          <PageHeader title="AI Advisor Pro" subtitle="Pakar pertanian AI dengan konteks anda" />
          {messages.length > 0 && (
            <button onClick={clearHistory} className="text-muted-foreground hover:text-destructive">
              <Trash2 className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto px-5">
        <div className="max-w-lg mx-auto space-y-3 pb-4">
          {messages.length === 0 && (
            <div className="flex flex-col items-center py-12 text-center">
              <div className="w-16 h-16 rounded-2xl gradient-hero flex items-center justify-center mb-4">
                <Bot className="w-8 h-8 text-primary-foreground" />
              </div>
              <p className="text-sm font-bold text-foreground mb-2">AI Advisor Pro</p>
              <p className="text-xs text-muted-foreground max-w-xs">
                AI menggabungkan data tanah, hasil, kos dan cuaca anda untuk cadangan paling tepat.
              </p>
              <div className="flex flex-wrap gap-2 mt-4 justify-center">
                {["Cadangan baja bulan ini?", "Anggar hasil musim depan", "Kos terlalu tinggi, apa solusi?"].map((q) => (
                  <button key={q} onClick={() => { setInput(q); }} className="text-xs bg-accent text-accent-foreground px-3 py-2 rounded-xl hover:bg-accent/80">
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${msg.role === "user" ? "bg-primary text-primary-foreground rounded-br-md" : "bg-card border border-border text-foreground rounded-bl-md"}`}>
                {msg.role === "assistant" ? (
                  <div className="prose prose-sm max-w-none"><ReactMarkdown>{msg.content}</ReactMarkdown></div>
                ) : msg.content}
              </div>
            </div>
          ))}

          {isLoading && messages[messages.length - 1]?.role !== "assistant" && (
            <div className="flex justify-start">
              <div className="bg-card border border-border rounded-2xl rounded-bl-md px-4 py-3">
                <div className="flex gap-1">
                  <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                  <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                  <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="px-5 py-3 border-t border-border bg-background">
        <div className="max-w-lg mx-auto flex gap-2">
          <Input placeholder="Tanya soalan pertanian..." value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} className="h-12 rounded-2xl flex-1" disabled={isLoading} />
          <Button onClick={send} disabled={isLoading || !input.trim()} className="h-12 w-12 rounded-2xl p-0 shrink-0">
            <Send className="w-5 h-5" />
          </Button>
        </div>
      </div>
    </div>
  );
};

const AIAdvisor = () => (
  <PremiumGate feature="AI Advisor Pro">
    <AIChatContent />
  </PremiumGate>
);

export default AIAdvisor;
