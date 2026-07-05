import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams } from "wouter";
import { Send, Plus, Trash2, MessageSquare } from "lucide-react";
import { Button, IconButton } from "@/components/button";
import { Textarea } from "@/components/text-input";
import { apiUrl } from "@/lib/utils";

type Message = {
  id?: string;
  role: "user" | "assistant" | "system";
  content: string;
};

type Conversation = {
  id: string;
  title: string;
  createdAt: string;
};

export default function Playground() {
  const params = useParams();
  const queryClient = useQueryClient();
  const [convId, setConvId] = useState<string | null>(params?.convId ?? null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [selectedModel, setSelectedModel] = useState("gpt-4o-mini");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: conversations = [] } = useQuery<Conversation[]>({
    queryKey: ["/api/conversations"],
  });

  const { data: models = [] } = useQuery<any[]>({
    queryKey: ["/api/models"],
  });

  const { data: storedMessages } = useQuery<Message[]>({
    queryKey: [`/api/conversations/${convId}/messages`],
    enabled: !!convId,
  });

  useEffect(() => {
    if (storedMessages) {
      setMessages(storedMessages);
    }
  }, [storedMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const createConversation = useMutation({
    mutationFn: async () => {
      const res = await fetch(apiUrl("/api/conversations"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ title: "New conversation" }),
      });
      return res.json();
    },
    onSuccess: (conv) => {
      setConvId(conv.id);
      setMessages([]);
      queryClient.invalidateQueries({ queryKey: ["/api/conversations"] });
    },
  });

  const deleteConversation = useMutation({
    mutationFn: async (id: string) => {
      await fetch(apiUrl(`/api/conversations/${id}`), {
        method: "DELETE",
        credentials: "include",
      });
    },
    onSuccess: () => {
      if (convId) {
        setConvId(null);
        setMessages([]);
      }
      queryClient.invalidateQueries({ queryKey: ["/api/conversations"] });
    },
  });

  const saveMessage = async (convId: string, role: string, content: string) => {
    await fetch(apiUrl(`/api/conversations/${convId}/messages`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ role, content }),
    });
  };

  const sendMessage = async () => {
    if (!input.trim() || isStreaming) return;

    const userMsg: Message = { role: "user", content: input.trim() };
    const currentMessages = [...messages, userMsg];
    setMessages(currentMessages);
    setInput("");
    setIsStreaming(true);

    try {
      // Create conversation if none exists
      let currentConvId = convId;
      if (currentConvId === null) {
        const res = await fetch(apiUrl("/api/conversations"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ title: input.trim().slice(0, 100) }),
        });
        const conv = await res.json();
        currentConvId = conv.id;
        setConvId(conv.id);
        queryClient.invalidateQueries({ queryKey: ["/api/conversations"] });
      }

      // Save user message
      await saveMessage(currentConvId!, "user", userMsg.content);

      // Send to API
      const res = await fetch(apiUrl("/v1/chat/completions"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          model: selectedModel,
          messages: currentMessages.map((m) => ({ role: m.role, content: m.content })),
          stream: true,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: { message: "Request failed" } }));
        setMessages((prev) => [...prev, { role: "assistant", content: `Error: ${err.error?.message || "Unknown error"}` }]);
        setIsStreaming(false);
        return;
      }

      const reader = res.body?.getReader();
      if (!reader) return;

      const decoder = new TextDecoder();
      let assistantContent = "";
      let buffer = "";

      setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const data = line.slice(6).trim();
            if (data === "[DONE]") continue;
            try {
              const parsed = JSON.parse(data);
              const content = parsed.choices?.[0]?.delta?.content || "";
              if (content) {
                assistantContent += content;
                setMessages((prev) => {
                  const updated = [...prev];
                  updated[updated.length - 1] = { role: "assistant", content: assistantContent };
                  return updated;
                });
              }
            } catch {}
          }
        }
      }

      if (assistantContent && currentConvId) {
        await saveMessage(currentConvId, "assistant", assistantContent);
      }
    } catch (err) {
      setMessages((prev) => [...prev, { role: "assistant", content: "Error: Failed to send message" }]);
    }

    setIsStreaming(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
      <div className="flex h-[calc(100vh-4rem)] -m-6 sm:-m-8">
        {/* Conversation sidebar */}
        <div className="w-64 border-r shrink-0 p-3 flex flex-col">
          <Button
            design="outline"
            size="small"
            onClick={() => createConversation.mutate()}
            className="mb-3 h-auto rounded-lg border-dashed border-foreground/20 px-3 py-2 text-[13px] text-muted-foreground hover:border-foreground/20 hover:text-foreground"
          >
            <Plus className="h-3.5 w-3.5" />
            New conversation
          </Button>
          <div className="flex-1 overflow-y-auto space-y-1">
            {conversations.map((conv) => (
              <div
                key={conv.id}
                className={cn(
                  "flex items-center gap-2 px-2.5 py-2 rounded-lg text-[13px] cursor-pointer group",
                  conv.id === convId
                    ? "bg-muted font-medium"
                    : "hover:bg-muted/50 text-muted-foreground"
                )}
                onClick={() => {
                  setConvId(conv.id);
                  queryClient.invalidateQueries({ queryKey: [`/api/conversations/${conv.id}/messages`] });
                }}
              >
                <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate flex-1">{conv.title}</span>
                <IconButton
                  design="ghost"
                  aria-label="Delete conversation"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteConversation.mutate(conv.id);
                  }}
                  className="h-auto w-auto p-0.5 rounded opacity-0 group-hover:opacity-100 hover:bg-transparent hover:text-destructive"
                >
                  <Trash2 className="h-3 w-3" />
                </IconButton>
              </div>
            ))}
          </div>
        </div>

        {/* Chat area */}
        <div className="flex-1 flex flex-col">
          {/* Model selector */}
          <div className="border-b px-4 py-2 flex items-center gap-2">
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              className="h-8 rounded-lg border px-2.5 text-[12px] bg-background"
            >
              <option value="gpt-4o-mini">gpt-4o-mini</option>
              <option value="gpt-4o">gpt-4o</option>
              <option value="claude-sonnet-4">claude-sonnet-4</option>
              <option value="gemini-2.0-flash">gemini-2.0-flash</option>
              {models.filter((m: any) => m.isEnabled).map((m: any) => (
                <option key={m.id} value={m.modelId}>{m.modelId}</option>
              ))}
            </select>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.length === 0 && (
              <div className="h-full flex items-center justify-center text-center">
                <div>
                  <h2 className="text-lg font-semibold text-muted-foreground mb-2">Playground</h2>
                  <p className="text-[13px] text-muted-foreground max-w-md">
                    Test different models and prompts. Type a message below to start a conversation.
                  </p>
                </div>
              </div>
            )}
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[70%] rounded-xl px-4 py-2.5 ${
                    msg.role === "user"
                      ? "bg-brand text-brand-foreground"
                      : "bg-muted"
                  }`}
                >
                  <p className="text-[13px] whitespace-pre-wrap">{msg.content}</p>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="border-t p-4">
            <div className="flex items-end gap-2">
              <Textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type a message..."
                className="flex-1 rounded-xl text-[13px] resize-none"
              />
              <Button
                design="normal"
                onClick={sendMessage}
                disabled={!input.trim() || isStreaming}
                className="h-9 w-9 px-0 rounded-xl bg-brand text-brand-foreground hover:bg-brand hover:opacity-90 active:bg-brand disabled:opacity-30 transition-opacity"
              >
                {isStreaming ? (
                  <span className="h-4 w-4 border-2 border-background border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>
  );
}

function cn(...classes: any[]) {
  return classes.filter(Boolean).join(" ");
}
