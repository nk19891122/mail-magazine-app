"use client";

import { useEffect, useState, useRef } from "react";
import { supabase } from "../../lib/supabase";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Message = {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  created_at: string;
};

export default function MemberChatPage() {
  const router = useRouter();
  const [userId, setUserId] = useState<string>("");
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push("/");
        return;
      }

      setUserId(user.id);

      const { data: existingConvs } = await supabase
        .from("conversations")
        .select("id")
        .eq("member_id", user.id)
        .limit(1);

      let convId = existingConvs && existingConvs.length > 0 ? existingConvs[0].id : null;

      if (!convId) {
        const { data: admins } = await supabase
          .from("profiles")
          .select("id")
          .eq("role", "admin")
          .limit(1);

        const staffId = admins && admins.length > 0 ? admins[0].id : null;

        const { data: newConv, error } = await supabase
          .from("conversations")
          .insert({ member_id: user.id, staff_id: staffId })
          .select("id")
          .single();

        if (!error && newConv) {
          convId = newConv.id;
        }
      }

      if (convId) {
        setConversationId(convId);
        await fetchMessages(convId);
      }

      setLoading(false);
    };

    init();
  }, [router]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const fetchMessages = async (convId: string) => {
    const { data } = await supabase
      .from("messages")
      .select("*")
      .eq("conversation_id", convId)
      .order("created_at", { ascending: true });

    if (data) {
      setMessages(data);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !conversationId || !userId || sending) return;

    setSending(true);
    const { error } = await supabase.from("messages").insert({
      conversation_id: conversationId,
      sender_id: userId,
      content: newMessage.trim(),
    });

    if (error) {
      alert("送信エラー: " + error.message);
    } else {
      setNewMessage("");
      await fetchMessages(conversationId);
    }
    setSending(false);
  };

  if (loading) {
    return <div style={{ padding: "40px", textAlign: "center", fontFamily: "sans-serif" }}>読み込み中...</div>;
  }

  return (
    <div style={{ minHeight: "100vh", background: "#f9fafb", padding: "24px", fontFamily: "sans-serif" }}>
      <div style={{ maxWidth: "640px", margin: "0 auto", background: "#ffffff", borderRadius: "12px", border: "1px solid #e5e7eb", overflow: "hidden", display: "flex", flexDirection: "column", height: "620px" }}>
        <div style={{ padding: "16px 20px", borderBottom: "1px solid #e5e7eb", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#eff6ff" }}>
          <div>
            <h1 style={{ fontSize: "18px", fontWeight: "bold", color: "#1f2937", margin: 0 }}>事務局・講師との個別チャット</h1>
            <p style={{ fontSize: "12px", color: "#6b7280", margin: "4px 0 0 0" }}>質問や相談を直接メッセージで送れます</p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <button
              onClick={() => conversationId && fetchMessages(conversationId)}
              style={{ fontSize: "12px", background: "#ffffff", border: "1px solid #d1d5db", padding: "6px 12px", borderRadius: "6px", cursor: "pointer" }}
            >
              更新
            </button>
            <Link href="/" style={{ fontSize: "14px", color: "#2563eb", textDecoration: "none" }}>
              ← トップへ
            </Link>
          </div>
        </div>

        <div style={{ flex: 1, padding: "20px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "12px", background: "#f9fafb" }}>
          {messages.length === 0 ? (
            <p style={{ textAlign: "center", fontSize: "13px", color: "#9ca3af", marginTop: "40px" }}>
              まだメッセージはありません。下の入力欄からお気軽にメッセージをお送りください。
            </p>
          ) : (
            messages.map((msg) => {
              const isMe = msg.sender_id === userId;
              return (
                <div
                  key={msg.id}
                  style={{ display: "flex", flexDirection: "column", alignItems: isMe ? "flex-end" : "flex-start" }}
                >
                  <div
                    style={{
                      maxWidth: "75%",
                      padding: "10px 16px",
                      borderRadius: "16px",
                      fontSize: "14px",
                      whiteSpace: "pre-wrap",
                      background: isMe ? "#2563eb" : "#ffffff",
                      color: isMe ? "#ffffff" : "#1f2937",
                      border: isMe ? "none" : "1px solid #e5e7eb",
                    }}
                  >
                    {msg.content}
                  </div>
                  <span style={{ fontSize: "11px", color: "#9ca3af", marginTop: "4px" }}>
                    {new Date(msg.created_at).toLocaleString("ja-JP")}
                  </span>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        <form onSubmit={handleSend} style={{ padding: "12px 16px", borderTop: "1px solid #e5e7eb", display: "flex", gap: "8px", background: "#ffffff" }}>
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="メッセージを入力..."
            style={{ flex: 1, border: "1px solid #d1d5db", borderRadius: "8px", padding: "10px 14px", fontSize: "14px" }}
          />
          <button
            type="submit"
            disabled={sending || !newMessage.trim()}
            style={{
              background: "#2563eb",
              color: "#ffffff",
              padding: "10px 20px",
              borderRadius: "8px",
              fontSize: "14px",
              fontWeight: "bold",
              border: "none",
              cursor: "pointer",
              opacity: sending || !newMessage.trim() ? 0.5 : 1,
            }}
          >
            送信
          </button>
        </form>
      </div>
    </div>
  );
}
