"use client";

import { useState, useEffect } from "react";
import { supabase } from "../lib/supabase";

export default function Home() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);
  const [message, setMessage] = useState("");
  const [user, setUser] = useState<any>(null);
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchUserRole = async (userId: string) => {
    const { data, error } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .single();

    if (!error && data) {
      setRole(data.role);
    } else {
      setRole("member");
    }
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      if (currentUser) {
        fetchUserRole(currentUser.id);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      if (currentUser) {
        fetchUserRole(currentUser.id);
      } else {
        setRole(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    if (isSignUp) {
      const { error } = await supabase.auth.signUp({
        email,
        password,
      });
      if (error) {
        setMessage("登録エラー: " + error.message);
      } else {
        setMessage("登録が完了しました！（確認メールが届いている場合はメール内のリンクをクリックしてください）");
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) {
        setMessage("ログインエラー: " + error.message);
      } else {
        setMessage("ログインしました！");
      }
    }
    setLoading(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setRole(null);
    setMessage("ログアウトしました。");
  };

  return (
    <main style={{
      minHeight: "100vh",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      background: "#f5f7fb",
      fontFamily: "sans-serif",
      padding: "20px"
    }}>
      <h1 style={{ marginBottom: "8px", color: "#1f2937" }}>メールマガジンアプリ</h1>
      <p style={{ marginBottom: "24px", color: "#6b7280" }}>メルマガ・会員管理・個別チャットアプリ</p>

      <div style={{
        background: "#fff",
        padding: "32px",
        borderRadius: "12px",
        boxShadow: "0 2px 12px rgba(0,0,0,0.08)",
        width: "100%",
        maxWidth: "480px"
      }}>
        {user ? (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", borderBottom: "1px solid #e5e7eb", paddingBottom: "12px" }}>
              <div>
                <span style={{
                  display: "inline-block",
                  padding: "4px 10px",
                  borderRadius: "999px",
                  fontSize: "12px",
                  fontWeight: "bold",
                  background: role === "admin" ? "#fef3c7" : "#dbeafe",
                  color: role === "admin" ? "#92400e" : "#1e40af",
                  marginBottom: "4px"
                }}>
                  {role === "admin" ? "管理者アカウント" : "会員アカウント"}
                </span>
                <p style={{ margin: 0, fontSize: "14px", color: "#374151" }}>{user.email}</p>
              </div>
              <button
                onClick={handleLogout}
                style={{
                  padding: "8px 14px",
                  background: "#ef4444",
                  color: "#fff",
                  border: "none",
                  borderRadius: "6px",
                  fontSize: "13px",
                  cursor: "pointer"
                }}
              >
                ログアウト
              </button>
            </div>

            {role === "admin" ? (
              <div>
                <h2 style={{ fontSize: "18px", marginBottom: "12px", color: "#111827" }}>管理者メニュー</h2>
                <p style={{ fontSize: "14px", color: "#6b7280", marginBottom: "16px" }}>
                  ここから会員管理・メルマガ配信・個別チャットを操作できます。（各機能はこれから順番に追加します）
                </p>
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  <div style={{ padding: "14px", background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: "8px", fontWeight: "bold", color: "#374151" }}>
                    1. 会員一覧・管理（準備中）
                  </div>
                  <div style={{ padding: "14px", background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: "8px", fontWeight: "bold", color: "#374151" }}>
                    2. メルマガ作成・一斉配信・予約（準備中）
                  </div>
                  <div style={{ padding: "14px", background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: "8px", fontWeight: "bold", color: "#374151" }}>
                    3. 会員との個別チャット（準備中）
                  </div>
                </div>
              </div>
            ) : (
              <div>
                <h2 style={{ fontSize: "18px", marginBottom: "12px", color: "#111827" }}>会員マイページ</h2>
                <p style={{ fontSize: "14px", color: "#6b7280", marginBottom: "16px" }}>
                  届いたメルマガの閲覧や、スタッフへの個別相談ができます。（各機能はこれから順番に追加します）
                </p>
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  <div style={{ padding: "14px", background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: "8px", fontWeight: "bold", color: "#374151" }}>
                    ・ 配信されたメルマガ一覧（準備中）
                  </div>
                  <div style={{ padding: "14px", background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: "8px", fontWeight: "bold", color: "#374151" }}>
                    ・ スタッフへの個別チャット（準備中）
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handleAuth}>
            <h2 style={{ marginBottom: "20px", textAlign: "center", color: "#111827" }}>
              {isSignUp ? "新規会員登録" : "ログイン"}
            </h2>

            <div style={{ marginBottom: "16px" }}>
              <label style={{ display: "block", marginBottom: "6px", fontSize: "14px", color: "#374151" }}>
                メールアドレス
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="example@email.com"
                style={{
                  width: "100%",
                  padding: "10px",
                  border: "1px solid #d1d5db",
                  borderRadius: "8px",
                  fontSize: "16px",
                  boxSizing: "border-box"
                }}
              />
            </div>

            <div style={{ marginBottom: "20px" }}>
              <label style={{ display: "block", marginBottom: "6px", fontSize: "14px", color: "#374151" }}>
                パスワード（6文字以上）
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                placeholder="6文字以上のパスワード"
                style={{
                  width: "100%",
                  padding: "10px",
                  border: "1px solid #d1d5db",
                  borderRadius: "8px",
                  fontSize: "16px",
                  boxSizing: "border-box"
                }}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{
                width: "100%",
                padding: "12px",
                background: "#2563eb",
                color: "#fff",
                border: "none",
                borderRadius: "8px",
                fontSize: "16px",
                fontWeight: "bold",
                cursor: "pointer",
                marginBottom: "16px"
              }}
            >
              {loading ? "処理中..." : isSignUp ? "登録する" : "ログインする"}
            </button>

            <div style={{ textAlign: "center" }}>
              <button
                type="button"
                onClick={() => {
                  setIsSignUp(!isSignUp);
                  setMessage("");
                }}
                style={{
                  background: "none",
                  border: "none",
                  color: "#2563eb",
                  textDecoration: "underline",
                  cursor: "pointer",
                  fontSize: "14px"
                }}
              >
                {isSignUp ? "すでにアカウントをお持ちの方はこちら（ログイン）" : "初めての方はこちら（新規会員登録）"}
              </button>
            </div>
          </form>
        )}

        {message && (
          <p style={{
            marginTop: "16px",
            padding: "10px",
            background: "#f3f4f6",
            borderRadius: "6px",
            fontSize: "14px",
            color: "#1f2937",
            textAlign: "center"
          }}>
            {message}
          </p>
        )}
      </div>
    </main>
  );
}
