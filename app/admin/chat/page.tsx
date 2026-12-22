"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function AdminChatPage() {
  const router = useRouter();
  const [adminId, setAdminId] = useState("");
  const [members, setMembers] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [convId, setConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return router.push("/");
      const { data: me } = await supabase.from("profiles").select("*").eq("id", user.id).single();
      if (!me || me.role !== "admin") return router.push("/");
      setAdminId(user.id);
      const { data: list } = await supabase.from("profiles").select("*").order("created_at", { ascending: false });
      if (list) setMembers(list);
      setLoading(false);
    };
    init();
  }, [router]);

  const loadMessages = async (cid: string) => {
    const { data } = await supabase.from("messages").select("*").eq("conversation_id", cid).order("created_at", { ascending: true });
    if (data) setMessages(data);
  };

  const selectMember = async (m: any) => {
    setSelected(m);
    setMessages([]);
    const { data: convs } = await supabase.from("conversations").select("id").eq("member_id", m.id).limit(1);
    let cid = convs && convs.length > 0 ? convs[0].id : null;
    if (!cid) {
      const { data: created, error } = await supabase.from("conversations").insert({ member_id: m.id, staff_id: adminId }).select("id").single();
      if (error) return alert("作成エラー: " + error.message);
      cid = created.id;
    }
    setConvId(cid);
    await loadMessages(cid);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || !convId) return;
    const { error } = await supabase.from("messages").insert({ conversation_id: convId, sender_id: adminId, content: text.trim() });
    if (error) return alert("送信エラー: " + error.message);
    setText("");
    await loadMessages(convId);
  };

  if (loading) return <div style={{ padding: "40px", textAlign: "center" }}>読み込み中...</div>;

  return (
    <div style={{ maxWidth: "900px", margin: "24px auto", padding: "20px", fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
        <h1 style={{ fontSize: "22px", margin: 0 }}>会員との個別チャット（管理者）</h1>
        <Link href="/admin" style={{ color: "#2563eb", fontSize: "14px" }}>← 管理者メニューへ戻る</Link>
      </div>

      <div style={{ display: "flex", border: "1px solid #d1d5db", borderRadius: "10px", height: "540px", background: "#fff", overflow: "hidden" }}>
        <div style={{ width: "260px", borderRight: "1px solid #e5e7eb", overflowY: "auto", background: "#f9fafb" }}>
          <div style={{ padding: "12px", fontSize: "12px", fontWeight: "bold", borderBottom: "1px solid #e5e7eb", color: "#4b5563" }}>
            会員一覧（クリックして選択）
          </div>
          {members.map((m) => (
            <button
              key={m.id}
              onClick={() => selectMember(m)}
              style={{
                width: "100%", textAlign: "left", padding: "12px", border: "none", borderBottom: "1px solid #e5e7eb",
                background: selected?.id === m.id ? "#dbeafe" : "transparent", cursor: "pointer"
              }}
            >
              <div style={{ fontWeight: "bold", fontSize: "14px" }}>{m.display_name || "名前未設定"}</div>
              <div style={{ fontSize: "12px", color: "#6b7280" }}>{m.email}</div>
            </button>
          ))}
        </div>

        <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
          {!selected ? (
            <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", color: "#9ca3af", fontSize: "14px" }}>
              左の一覧から会員を選択してください
            </div>
          ) : (
            <>
              <div style={{ padding: "12px 16px", background: "#eff6ff", borderBottom: "1px solid #e5e7eb", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong style={{ fontSize: "15px" }}>{selected.display_name || selected.email}</strong>
                <button onClick={() => convId && loadMessages(convId)} style={{ fontSize: "12px", padding: "4px 10px", cursor: "pointer" }}>更新</button>
              </div>

              <div style={{ flex: 1, padding: "16px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "10px", background: "#f9fafb" }}>
                {messages.map((msg) => {
                  const isMe = msg.sender_id === adminId;
                  return (
                    <div key={msg.id} style={{ alignSelf: isMe ? "flex-end" : "flex-start", maxWidth: "75%" }}>
                      <div style={{
                        padding: "10px 14px", borderRadius: "12px", fontSize: "14px", whiteSpace: "pre-wrap",
                        background: isMe ? "#2563eb" : "#ffffff", color: isMe ? "#ffffff" : "#111827",
                        border: isMe ? "none" : "1px solid #d1d5db"
                      }}>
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
                <input
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="メッセージを入力..."
                  style={{ flex: 1, padding: "10px", border: "1px solid #d1d5db", borderRadius: "6px" }}
                />
                <button type="submit" style={{ padding: "10px 20px", background: "#2563eb", color: "#fff", border: "none", borderRadius: "6px", fontWeight: "bold", cursor: "pointer" }}>
                  送信
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
