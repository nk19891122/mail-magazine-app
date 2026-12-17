"use client";

import { useState, useEffect } from "react";
import { supabase } from "../lib/supabase";

export default function Home() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);
  const [message, setMessage] = useState("");
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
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
        maxWidth: "400px"
      }}>
        {user ? (
          <div style={{ textAlign: "center" }}>
            <h2 style={{ marginBottom: "12px", color: "#059669" }}>ログイン中</h2>
            <p style={{ marginBottom: "20px", fontSize: "14px", color: "#374151" }}>
              メールアドレス：{user.email}
            </p>
            <button
              onClick={handleLogout}
              style={{
                width: "100%",
                padding: "12px",
                background: "#ef4444",
                color: "#fff",
                border: "none",
                borderRadius: "8px",
                fontSize: "16px",
                cursor: "pointer"
              }}
            >
              ログアウト
            </button>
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
