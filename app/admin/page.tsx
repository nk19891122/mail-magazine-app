"use client";

import { useState, useEffect } from "react";
import { supabase } from "../../lib/supabase";

export default function AdminPage() {
  const [user, setUser] = useState<any>(null);
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      const currentUser = session?.user ?? null;
      setUser(currentUser);

      if (currentUser) {
        const { data } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", currentUser.id)
          .single();

        if (data) {
          setRole(data.role);
        }
      }
      setLoading(false);
    };

    checkUser();
  }, []);

  const handleMakeAdmin = async () => {
    if (!user) return;
    setUpdating(true);

    const { error } = await supabase
      .from("profiles")
      .upsert({ id: user.id, email: user.email, role: "admin" });

    if (error) {
      alert("エラーが発生しました: " + error.message);
    } else {
      setRole("admin");
      alert("管理者（admin）に変更しました！");
    }
    setUpdating(false);
  };

  if (loading) {
    return <p style={{ padding: "24px" }}>読み込み中...</p>;
  }

  return (
    <main style={{ maxWidth: "600px", margin: "40px auto", padding: "20px", fontFamily: "sans-serif" }}>
      <div style={{ border: "1px solid #e5e7eb", borderRadius: "12px", padding: "24px", background: "#ffffff" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", borderBottom: "1px solid #f3f4f6", paddingBottom: "16px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span
              style={{
                padding: "4px 10px",
                borderRadius: "9999px",
                fontSize: "12px",
                fontWeight: "bold",
                background: role === "admin" ? "#fef08a" : "#dbeafe",
                color: role === "admin" ? "#854d0e" : "#1e40af",
              }}
            >
              {role === "admin" ? "管理者ダッシュボード" : "会員マイページ"}
            </span>
            <p style={{ margin: 0, fontSize: "14px", color: "#374151" }}>
              {user ? user.email : "未ログイン"}
            </p>
          </div>
          <a href="/" style={{ fontSize: "13px", color: "#2563eb", textDecoration: "underline" }}>
            トップへ戻る
          </a>
        </div>

        <h1 style={{ fontSize: "20px", marginBottom: "16px", color: "#111827" }}>
          {role === "admin" ? "管理者メニュー" : "会員メニュー"}
        </h1>

        {user && role !== "admin" && (
          <div style={{ marginBottom: "20px", padding: "16px", background: "#fffbeb", border: "1px solid #fde68a", borderRadius: "8px" }}>
            <p style={{ margin: "0 0 12px 0", fontSize: "14px", color: "#92400e" }}>
              現在、このアカウントは管理者権限を持っていません。
            </p>
            <button
              onClick={handleMakeAdmin}
              disabled={updating}
              style={{
                padding: "10px 16px",
                background: "#eab308",
                color: "#ffffff",
                border: "none",
                borderRadius: "6px",
                fontWeight: "bold",
                cursor: "pointer",
              }}
            >
              {updating ? "変更中..." : "このアカウントを管理者（admin）にする"}
            </button>
          </div>
        )}

        {role === "admin" ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <a
              href="/admin/members"
              style={{
                display: "block",
                padding: "16px",
                background: "#eff6ff",
                border: "1px solid #bfdbfe",
                borderRadius: "8px",
                fontSize: "15px",
                fontWeight: "bold",
                color: "#1e40af",
                textDecoration: "none",
              }}
            >
              1. 会員一覧・管理 →
            </a>
            <a
              href="/admin/newsletters"
              style={{
                display: "block",
                padding: "16px",
                background: "#eff6ff",
                border: "1px solid #bfdbfe",
                borderRadius: "8px",
                fontSize: "15px",
                fontWeight: "bold",
                color: "#1e40af",
                textDecoration: "none",
              }}
            >
              2. メルマガ作成・随時配信・予約 →
            </a>
            <div style={{ padding: "16px", background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: "8px", fontSize: "15px", color: "#6b7280" }}>
              3. 会員との個別チャット（次に作成）
            </div>
            <div style={{ marginTop: "8px", paddingTop: "12px", borderTop: "1px solid #f3f4f6" }}>
              <a
                href="/newsletters"
                style={{ fontSize: "13px", color: "#2563eb", textDecoration: "underline" }}
              >
                ※会員視点で「届いたメルマガ一覧」を確認する →
              </a>
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <a
              href="/newsletters"
              style={{
                display: "block",
                padding: "16px",
                background: "#eff6ff",
                border: "1px solid #bfdbfe",
                borderRadius: "8px",
                fontSize: "15px",
                fontWeight: "bold",
                color: "#1e40af",
                textDecoration: "none",
              }}
            >
              1. 届いたメルマガ一覧 →
            </a>
            <div style={{ padding: "16px", background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: "8px", fontSize: "15px", color: "#6b7280" }}>
              2. 管理者との個別チャット（次に作成）
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

