"use client";

import { useState, useEffect } from "react";
import { supabase } from "../../../lib/supabase";

type Profile = {
  id: string;
  email: string | null;
  display_name: string | null;
  role: string | null;
  created_at: string;
};

export default function MembersPage() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [members, setMembers] = useState<Profile[]>([]);
  const [editingNames, setEditingNames] = useState<{ [key: string]: string }>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      const currentUser = session?.user;

      if (!currentUser) {
        setLoading(false);
        return;
      }

      const { data: myProfile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", currentUser.id)
        .single();

      if (myProfile?.role === "admin") {
        setIsAdmin(true);
        await fetchMembers();
      }
      setLoading(false);
    };

    init();
  }, []);

  const fetchMembers = async () => {
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false });

    if (data) {
      setMembers(data);
      const initialNames: { [key: string]: string } = {};
      data.forEach((m) => {
        initialNames[m.id] = m.display_name || "";
      });
      setEditingNames(initialNames);
    }
  };

  const handleSaveName = async (id: string) => {
    setSavingId(id);
    const newName = editingNames[id] || "";
    const { error } = await supabase
      .from("profiles")
      .update({ display_name: newName })
      .eq("id", id);

    if (error) {
      alert("保存エラー: " + error.message);
    } else {
      alert("表示名を保存しました");
      await fetchMembers();
    }
    setSavingId(null);
  };

  const handleToggleRole = async (id: string, currentRole: string | null) => {
    const nextRole = currentRole === "admin" ? "member" : "admin";
    if (!confirm(`権限を「${nextRole === "admin" ? "管理者" : "一般会員"}」に変更しますか？`)) {
      return;
    }

    setSavingId(id);
    const { error } = await supabase
      .from("profiles")
      .update({ role: nextRole })
      .eq("id", id);

    if (error) {
      alert("変更エラー: " + error.message);
    } else {
      await fetchMembers();
    }
    setSavingId(null);
  };

  if (loading) {
    return <p style={{ padding: "24px" }}>読み込み中...</p>;
  }

  if (!isAdmin) {
    return (
      <main style={{ maxWidth: "600px", margin: "40px auto", padding: "20px", fontFamily: "sans-serif" }}>
        <p style={{ color: "#dc2626", marginBottom: "16px" }}>管理者権限がありません。</p>
        <a href="/admin" style={{ color: "#2563eb", textDecoration: "underline" }}>戻る</a>
      </main>
    );
  }

  return (
    <main style={{ maxWidth: "800px", margin: "40px auto", padding: "20px", fontFamily: "sans-serif" }}>
      <div style={{ border: "1px solid #e5e7eb", borderRadius: "12px", padding: "24px", background: "#ffffff" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", borderBottom: "1px solid #f3f4f6", paddingBottom: "16px" }}>
          <div>
            <span style={{ padding: "4px 10px", borderRadius: "9999px", fontSize: "12px", fontWeight: "bold", background: "#fef08a", color: "#854d0e" }}>
              管理者専用
            </span>
            <h1 style={{ fontSize: "20px", margin: "8px 0 0 0", color: "#111827" }}>
              会員一覧・管理（全 {members.length} 名）
            </h1>
          </div>
          <a href="/admin" style={{ fontSize: "13px", color: "#2563eb", textDecoration: "underline" }}>
            ← 管理者メニューへ戻る
          </a>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {members.map((member) => (
            <div
              key={member.id}
              style={{
                border: "1px solid #e5e7eb",
                borderRadius: "8px",
                padding: "16px",
                background: "#f9fafb",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                <div>
                  <span
                    style={{
                      padding: "2px 8px",
                      borderRadius: "9999px",
                      fontSize: "11px",
                      fontWeight: "bold",
                      marginRight: "8px",
                      background: member.role === "admin" ? "#fef08a" : "#dbeafe",
                      color: member.role === "admin" ? "#854d0e" : "#1e40af",
                    }}
                  >
                    {member.role === "admin" ? "管理者" : "一般会員"}
                  </span>
                  <strong style={{ fontSize: "15px", color: "#111827" }}>
                    {member.email || "メール未登録"}
                  </strong>
                </div>
                <button
                  onClick={() => handleToggleRole(member.id, member.role)}
                  disabled={savingId === member.id}
                  style={{
                    padding: "6px 10px",
                    fontSize: "12px",
                    background: "#ffffff",
                    border: "1px solid #d1d5db",
                    borderRadius: "6px",
                    cursor: "pointer",
                  }}
                >
                  {member.role === "admin" ? "一般会員に戻す" : "管理者にする"}
                </button>
              </div>

              <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                <input
                  type="text"
                  placeholder="表示名（ニックネーム等）を入力"
                  value={editingNames[member.id] ?? ""}
                  onChange={(e) =>
                    setEditingNames({ ...editingNames, [member.id]: e.target.value })
                  }
                  style={{
                    flex: 1,
                    padding: "8px 10px",
                    fontSize: "14px",
                    border: "1px solid #d1d5db",
                    borderRadius: "6px",
                  }}
                />
                <button
                  onClick={() => handleSaveName(member.id)}
                  disabled={savingId === member.id}
                  style={{
                    padding: "8px 14px",
                    fontSize: "13px",
                    background: "#2563eb",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "6px",
                    fontWeight: "bold",
                    cursor: "pointer",
                  }}
                >
                  表示名を保存
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
