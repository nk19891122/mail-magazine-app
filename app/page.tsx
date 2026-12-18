"use client";

import { useState, useEffect } from "react";
import { supabase } from "../../lib/supabase";

export default function AdminPage() {
  const [user, setUser] = useState<any>(null);
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");

  const loadUserAndRole = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    const currentUser = session?.user ?? null;
    setUser(currentUser);

    if (currentUser) {
      const { data, error } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", currentUser.id)
        .single();
      if (error) {
        setMsg("取得状況: " + error.message);
      }
      setRole(data?.role ?? "member");
    }
    setLoading(false);
  };

  useEffect(() => {
    loadUserAndRole();
  }, []);

  const makeMeAdmin = async () => {
    if (!user) return;
    setMsg("更新中...");
    const { error } = await supabase
      .from("profiles")
      .upsert({ id: user.id, display_name: "管理者", role: "admin" });

    if (error) {
      setMsg("エラー: " + error.message);
    } else {
      setMsg("管理者（admin）に登録しました！");
      setRole("admin");
    }
  };

  if (loading) {
    return <div style={{ padding: "40px", textAlign: "center" }}>読み込み中...</div>;
  }

  return (
    <main style={{
      minHeight: "100vh",
      background: "#f5f7fb",
      fontFamily: "sans-serif",
      padding: "30px 20px"
    }}>
      <div style={{
        maxWidth: "600px",
        margin: "0 auto",
        background: "#fff",
        padding: "32px",
        borderRadius: "12px",
        boxShadow: "0 2px 12px rgba(0,0,0,0.08)"
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #e5e7eb", paddingBottom: "16px", marginBottom: "24px" }}>
          <div>
            <span style={{
              display: "inline-block",
              padding: "4px 12px",
              borderRadius: "999px",
              fontSize: "12px",
              fontWeight: "bold",
              background: role === "admin" ? "#fef3c7" : "#dbeafe",
              color: role === "admin" ? "#92400e" : "#1e40af",
              marginBottom: "6px"
            }}>
              {role === "admin" ? "管理者ダッシュボード" : "会員マイページ"}
            </span>
            <p style={{ margin: 0, fontSize: "14px", color: "#374151" }}>
              {user ? `${user.email} (ID: ${user.id.slice(0, 8)}...)` : "未ログイン"}
            </p>
          </div>
          <a href="/" style={{ fontSize: "13px", color: "#2563eb", textDecoration: "underline" }}>
            トップへ戻る
          </a>
        </div>

        {role !== "admin" && user && (
          <div style={{ marginBottom: "20px", padding: "14px", background: "#fffbeb", border: "1px solid #fde68a", borderRadius: "8px" }}>
            <p style={{ margin: "0 0 10px 0", fontSize: "13px", color: "#92400e" }}>
              現在一般会員として認識されています。下のボタンを押してこのアカウントを管理者に登録してください。
            </p>
            <button
              onClick={makeMeAdmin}
              style={{
                padding: "8px 16px",
                background: "#d97706",
                color: "#fff",
                border: "none",
                borderRadius: "6px",
                fontWeight: "bold",
                cursor: "pointer"
              }}
            >
              このアカウントを管理者（admin）にする
            </button>
          </div>
        )}

        {msg && (
          <p style={{ fontSize: "13px", color: "#4b5563", background: "#f3f4f6", padding: "8px 12px", borderRadius: "6px", marginBottom: "16px" }}>
            {msg}
          </p>
        )}

        <h1 style={{ fontSize: "20px", marginBottom: "16px", color: "#111827" }}>
          {role === "admin" ? "管理者メニュー" : "会員メニュー"}
        </h1>

        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div style={{ padding: "16px", background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: "8px", fontWeight: "bold", color: "#1f2937" }}>
            1. 会員一覧・管理（次で作成）
          </div>
          <div style={{ padding: "16px", background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: "8px", fontWeight: "bold", color: "#1f2937" }}>
            2. メルマガ作成・一斉配信・予約（次で作成）
          </div>
          <div style={{ padding: "16px", background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: "8px", fontWeight: "bold", color: "#1f2937" }}>
            3. 会員との個別チャット（次で作成）
          </div>
        </div>
      </div>
    </main>
  );
}
