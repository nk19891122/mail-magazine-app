"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function MemberChatPage() {
  const router = useRouter();
  const [userId, setUserId] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [convId, setConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);

  const loadMessages = async (cid: string, uid: string) => {
    const { data } = await supabase.from("messages").select("*").eq("conversation_id", cid).order("created_at", { ascending: true });
    if (data) {
      setMessages(data);
      await supabase.from("conversation_reads").upsert({ conversation_id: cid, user_id: uid, last_read_at: new Date().toISOString() }, { onConflict: "conversation_id,user_id" });
    }
  };

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return router.push("/");
      setUserId(user.id);
      setUserEmail(user.email || "");

      const { data: convs } = await supabase.from("conversations").select("id").eq("member_id", user.id).limit(1);
      let cid = convs && convs.length > 0 ? convs[0].id : null;
      if (!cid) {
        const { data: admins } = await supabase.from("profiles").select("id").eq("role", "admin").limit(1);
        const { data: created } = await supabase.from("conversations").insert({ member_id: user.id, staff_id: admins?.[0]?.id || null }).select("id").single();
        if (created) cid = created.id;
      }
      if (cid) {
        setConvId(cid);
        await loadMessages(cid, user.id);
      }
      setLoading(false);
    };
    init();
  }, [router]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || !convId) return;
    const content = text.trim();
    const { error } = await supabase.from("messages").insert({ conversation_id: convId, sender_id: userId, content });
    if (error) return alert("送信エラー: " + error.message);
    setText("");
    await loadMessages(convId, userId);

    fetch("/api/notify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        to: "info@keeprid.co.jp",
        subject: `【新着チャット】${userEmail} さんからメッセージが届きました`,
        text: `新しいチャットメッセージが届きました。\n\n送信者：${userEmail}\n内容：${content}`,
      }),
    }).catch(() => {});

    const { data: admins } = await supabase.from("profiles").select("id").eq("role", "admin");
    const adminIds = admins?.map((a) => a.id) || [];
    if (adminIds.length > 0) {
      fetch("/api/notify-push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userIds: adminIds,
          title: `新着チャット（${userEmail}）`,
          body: content,
          url: "/admin/chat",
        }),
      }).catch(() => {});
    }
  };

  if (loading) return <div style={{ padding: "40px", textAlign: "center" }}>読み込み中...</div>;

  return (
    <div style={{ maxWidth: "600px", margin: "24px auto", padding: "20px", fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
        <h1 style={{ fontSize: "20px", margin: 0 }}>事務局・講師との個別チャット</h1>
        <div style={{ display: "flex", gap: "12px" }}>
          <button onClick={() => convId && loadMessages(convId, userId)} style={{ fontSize: "12px", padding: "4px 10px" }}>更新</button>
          <Link href="/" style={{ fontSize: "14px", color: "#2563eb" }}>← トップへ</Link>
        </div>
      </div>

      <div style={{ border: "1px solid #d1d5db", borderRadius: "10px", height: "500px", display: "flex", flexDirection: "column", background: "#fff", overflow: "hidden" }}>
        <div style={{ flex: 1, padding: "16px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "10px", background: "#f9fafb" }}>
          {messages.map((msg) => {
            const isMe = msg.sender_id === userId;
            return (
              <div key={msg.id} style={{ alignSelf: isMe ? "flex-end" : "flex-start", maxWidth: "75%" }}>
                <div style={{ padding: "10px 14px", borderRadius: "12px", fontSize: "14px", background: isMe ? "#2563eb" : "#fff", color: isMe ? "#fff" : "#111827", border: isMe ? "none" : "1px solid #d1d5db" }}>
                  {msg.content}
                </div>
                <div style={{ fontSize: "10px", color: "#9ca3af", marginTop: "2px", textAlign: isMe ? "right" : "left" }}>
                  {new Date(msg.created_at).toLocaleString("ja-JP")}
                </div>
              </div>
            );
          })}
        </div>

        <form onSubmit={handleSend} style={{ padding: "12px", borderTop: "1px solid #e5e7eb", display: "flex", gap: "8px" }}>
          <input type="text" value={text} onChange={(e) => setText(e.target.value)} placeholder="メッセージを入力..." style={{ flex: 1, padding: "10px", border: "1px solid #d1d5db", borderRadius: "6px" }} />
          <button type="submit" style={{ padding: "10px 20px", background: "#2563eb", color: "#fff", border: "none", borderRadius: "6px", fontWeight: "bold", cursor: "pointer" }}>
            送信
          </button>
        </form>
      </div>
    </div>
  );
}
