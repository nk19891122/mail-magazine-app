"use client";

import { useEffect, useState, useRef } from "react";
import { supabase } from "../../../lib/supabase";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Profile = {
  id: string;
  email: string;
  display_name: string | null;
  role: string;
};

type Message = {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  created_at: string;
};

export default function AdminChatPage() {
  const router = useRouter();
  const [adminId, setAdminId] = useState<string>("");
  const [members, setMembers] = useState<Profile[]>([]);
  const [selectedMember, setSelectedMember] = useState<Profile | null>(null);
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

      const { data: myProfile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (!myProfile || myProfile.role !== "admin") {
        router.push("/");
        return;
      }

      setAdminId(user.id);

      const { data: memberList } = await supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false });

      if (memberList) {
        setMembers(memberList);
      }
      setLoading(false);
    };

    init();
  }, [router]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const selectMember = async (member: Profile) => {
    setSelectedMember(member);
    setMessages([]);
    setConversationId(null);

    const { data: existingConvs } = await supabase
      .from("conversations")
      .select("id")
      .eq("member_id", member.id)
      .limit(1);

    let convId = existingConvs && existingConvs.length > 0 ? existingConvs[0].id : null;

    if (!convId) {
      const { data: newConv, error } = await supabase
        .from("conversations")
        .insert({ member_id: member.id, staff_id: adminId })
        .select("id")
        .single();

      if (error) {
        alert("チャットルームの作成に失敗しました: " + error.message);
        return;
      }
      convId = newConv.id;
    }

    setConversationId(convId);
    await fetchMessages(convId);
  };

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
    if (!newMessage.trim() || !conversationId || !adminId || sending) return;

    setSending(true);
    const { error } = await supabase.from("messages").insert({
      conversation_id: conversationId,
      sender_id: adminId,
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
      <div style={{ maxWidth: "960px", margin: "0 auto", background: "#ffffff", borderRadius: "12px", border: "1px solid #e5e7eb", overflow: "hidden" }}>
        <div style={{ padding: "16px 24px", borderBottom: "1px solid #e5e7eb", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f9fafb" }}>
          <div>
            <span style={{ display: "inline-block", background: "#fef3c7", color: "#92400e", fontSize: "12px", fontWeight: "bold", padding: "2px 10px", borderRadius: "999px", marginBottom: "4px" }}>
              管理者専用
            </span>
            <h1 style={{ fontSize: "20px", fontWeight: "bold", color: "#1f2937", margin: 0 }}>会員との個別チャット</h1>
          </div>
          <Link href="/admin" style={{ fontSize: "14px", color: "#2563eb", textDecoration: "none" }}>
            ← 管理者メニューへ戻る
          </Link>
        </div>

        <div style={{ display: "flex", height: "560px" }}>
          <div style={{ width: "300px", borderRight: "1px solid #e5e7eb", overflowY: "auto", background: "#f9fafb" }}>
            <div style={{ padding: "12px 16px", fontSize: "12px", fontWeight: "bold", color: "#6b7280", borderBottom: "1px solid #e5e7eb" }}>
              会員一覧（クリックして選択）
            </div>
            {members.length === 0 ? (
              <p style={{ padding: "16px", fontSize: "14px", color: "#6b7280" }}>会員が登録されていません。</p>
            ) : (
              members.map((m) => (
                <button
                  key={m.id}
                  onClick={() => selectMember(m)}
                  style={{
                    width: "100%",
                    textAlign: "left",
                    padding: "14px 16px",
                    border: "none",
                    borderBottom: "1px solid #e5e7eb",
                    background: selectedMember?.id === m.id ? "#dbeafe" : "transparent",
                    fontWeight: selectedMember?.id === m.id ? "bold" : "normal",
                    cursor: "pointer",
                  }}
                >
                  <div style={{ fontSize: "14px", color: "#111827" }}>
                    {m.display_name || "名前未設定"} {m.role === "admin" ? "（管理者）" : ""}
                  </div>
                  <div style={{ fontSize: "12px", color: "#6b7280", marginTop: "2px" }}>{m.email}</div>
                </button>
              ))
            )}
          </div>

          <div style={{ flex: 1, display: "flex", flexDirection: "column", background: "#ffffff" }}>
            {!selectedMember ? (
              <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", color: "#9ca3af", fontSize: "14px" }}>
                左の一覧からチャットする会員を選択してください
              </div>
            ) : (
              <>
                <div style={{ padding: "12px 20px", borderBottom: "1px solid #e5e7eb", background: "#eff6ff", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <span style={{ fontWeight: "bold", color: "#1f2937", fontSize: "15px" }}>
                      {selectedMember.display_name || "名前未設定"}
                    </span>
                    <span style={{ fontSize: "12px", color: "#6b7280", marginLeft: "8px" }}>({selectedMember.email})</span>
                  </div>
                  <button
                    onClick={() => conversationId && fetchMessages(conversationId)}
                    style={{ fontSize: "12px", background: "#ffffff", border: "1px solid #d1d5db", padding: "6px 12px", borderRadius: "6px", cursor: "pointer" }}
                  >
                    最新の状態に更新
                  </button>
                </div>

                <div style={{ flex: 1, padding: "20px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "12px", background: "#f9fafb" }}>
                  {messages.length === 0 ? (
                    <p style={{ textAlign: "center", fontSize: "13px", color: "#9ca3af", marginTop: "40px" }}>
                      まだメッセージはありません。最初のメッセージを送ってみましょう。
                    </p>
                  ) : (
                    messages.map((msg) => {
                      const isMe = msg.sender_id === adminId;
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
