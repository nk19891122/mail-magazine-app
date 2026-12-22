"use client";

import { useState, useEffect } from "react";
import { supabase } from "../lib/supabase";

export default function Home() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [user, setUser] = useState<any>(null);
  const [isSignUp, setIsSignUp] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    if (isSignUp) {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) {
        setMessage("登録エラー: " + error.message);
      } else {
        setMessage("登録が完了しました！そのままログインできます。");
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) {
        setMessage("ログインエラー: " + error.message);
      }
    }
    setLoading(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  return (
    <main style={{ maxWidth: "480px", margin: "40px auto", padding: "20px", fontFamily: "sans-serif" }}>
      <h1 style={{ fontSize: "24px", marginBottom: "8px" }}>メールマガジンアプリ</h1>
      <p style={{ color: "#6b7280", marginBottom: "24px", fontSize: "14px" }}>
        メルマガ・会員管理・個別チャットアプリ
      </p>

      {user ? (
        <div style={{ border: "1px solid #e5e7eb", borderRadius: "12px", padding: "24px", background: "#ffffff" }}>
          <p style={{ marginBottom: "16px", fontSize: "15px" }}>
            ログイン中：<strong>{user.email}</strong>
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <a
              href="/newsletters"
              style={{
                display: "block",
                textAlign: "center",
                padding: "12px",
                background: "#2563eb",
                color: "#ffffff",
                borderRadius: "8px",
                textDecoration: "none",
                fontWeight: "bold",
              }}
            >
              届いたメルマガを見る
            </a>
            <a
              href="/chat"
              style={{
                display: "block",
                textAlign: "center",
                padding: "12px",
                background: "#10b981",
                color: "#ffffff",
                borderRadius: "8px",
                textDecoration: "none",
                fontWeight: "bold",
              }}
            >
              事務局・講師との個別チャット
            </a>
            <a
              href="/admin"
              style={{
                display: "block",
                textAlign: "center",
                padding: "12px",
                background: "#eff6ff",
                color: "#1d4ed8",
                border: "1px solid #bfdbfe",
                borderRadius: "8px",
                textDecoration: "none",
                fontWeight: "bold",
              }}
            >
              管理者ダッシュボードへ移動
            </a>
            <button
              onClick={handleLogout}
              style={{
                padding: "10px",
                background: "#f3f4f6",
                color: "#374151",
                border: "1px solid #d1d5db",
                borderRadius: "8px",
                cursor: "pointer",
              }}
            >
              ログアウト
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleAuth} style={{ border: "1px solid #e5e7eb", borderRadius: "12px", padding: "24px" }}>
          <h2 style={{ fontSize: "18px", marginBottom: "16px" }}>
            {isSignUp ? "新規会員登録" : "ログイン"}
          </h2>

          <div style={{ marginBottom: "12px" }}>
            <label style={{ display: "block", fontSize: "13px", marginBottom: "4px" }}>メールアドレス</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{ width: "100%", padding: "10px", border: "1px solid #d1d5db", borderRadius: "6px" }}
            />
          </div>

          <div style={{ marginBottom: "16px" }}>
            <label style={{ display: "block", fontSize: "13px", marginBottom: "4px" }}>パスワード（6文字以上）</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{ width: "100%", padding: "10px", border: "1px solid #d1d5db", borderRadius: "6px" }}
            />
          </div>

          {message && (
            <p style={{ color: "#dc2626", fontSize: "13px", marginBottom: "12px" }}>{message}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              width: "100%",
              padding: "12px",
              background: "#2563eb",
              color: "#ffffff",
              border: "none",
              borderRadius: "8px",
              fontWeight: "bold",
              cursor: "pointer",
              marginBottom: "12px",
            }}
          >
            {loading ? "処理中..." : isSignUp ? "登録する" : "ログインする"}
          </button>

          <button
            type="button"
            onClick={() => {
              setIsSignUp(!isSignUp);
              setMessage("");
            }}
            style={{
              width: "100%",
              background: "none",
              border: "none",
              color: "#2563eb",
              fontSize: "13px",
              textDecoration: "underline",
              cursor: "pointer",
            }}
          >
            {isSignUp ? "すでにアカウントをお持ちの方はこちら（ログイン）" : "初めての方はこちら（新規会員登録）"}
          </button>
        </form>
      )}
    </main>
  );
}
