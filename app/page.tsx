"use client";

import { useState, useEffect } from "react";
import { supabase } from "../lib/supabase";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export default function Home() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [user, setUser] = useState<any>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pushStatus, setPushStatus] = useState<"idle" | "enabled" | "loading">("idle");
  const [isSignUp, setIsSignUp] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const loadUserInfo = async (currentUser: any) => {
    if (!currentUser) {
      setIsAdmin(false);
      setUnreadCount(0);
      return;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", currentUser.id)
      .single();
    setIsAdmin(profile?.role === "admin");

    const { data: convs } = await supabase
      .from("conversations")
      .select("id")
      .eq("member_id", currentUser.id)
      .limit(1);

    if (convs && convs.length > 0) {
      const cid = convs[0].id;
      const { data: readData } = await supabase
        .from("conversation_reads")
        .select("last_read_at")
        .eq("conversation_id", cid)
        .eq("user_id", currentUser.id)
        .maybeSingle();

      let query = supabase
        .from("messages")
        .select("id", { count: "exact", head: true })
        .eq("conversation_id", cid)
        .neq("sender_id", currentUser.id);

      if (readData?.last_read_at) {
        query = query.gt("created_at", readData.last_read_at);
      }

      const { count } = await query;
      setUnreadCount(count || 0);
    }

    if ("serviceWorker" in navigator && "PushManager" in window) {
      try {
        const reg = await navigator.serviceWorker.register("/sw.js");
        const sub = await reg.pushManager.getSubscription();
        if (sub) setPushStatus("enabled");
      } catch {}
    }
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      const u = session?.user ?? null;
      setUser(u);
      loadUserInfo(u);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user ?? null;
      setUser(u);
      loadUserInfo(u);
    });

    return () => subscription.unsubscribe();
  }, []);

  const enablePushNotification = async () => {
    if (!user) return;
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      alert("このブラウザはプッシュ通知に対応していません。iPhoneの場合はSafariで開き「ホーム画面に追加」したアイコンから開いてお試しください。");
      return;
    }
    const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!publicKey) {
      alert("公開鍵（NEXT_PUBLIC_VAPID_PUBLIC_KEY）が設定されていません。");
      return;
    }

    setPushStatus("loading");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        alert("通知が許可されませんでした。スマホの設定から通知を許可してください。");
        setPushStatus("idle");
        return;
      }

      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;

      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });

      const subJson = sub.toJSON();
      if (subJson.endpoint && subJson.keys?.p256dh && subJson.keys?.auth) {
        await supabase.from("push_subscriptions").upsert(
          {
            user_id: user.id,
            endpoint: subJson.endpoint,
            p256dh: subJson.keys.p256dh,
            auth: subJson.keys.auth,
          },
          { onConflict: "endpoint" }
        );
        setPushStatus("enabled");
        alert("スマホのプッシュ通知をONにしました！");
      }
    } catch (err: any) {
      alert("通知設定エラー: " + err.message);
      setPushStatus("idle");
    }
  };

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
      const { error } = await supabase.auth.signInWithPassword({ email, password });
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
      <h1 style={{ fontSize: "24px", marginBottom: "8px" }}>中川塾 会員アプリ</h1>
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
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                gap: "8px",
                padding: "12px",
                background: "#10b981",
                color: "#ffffff",
                borderRadius: "8px",
                textDecoration: "none",
                fontWeight: "bold",
              }}
            >
              <span>事務局・講師との個別チャット</span>
              {unreadCount > 0 && (
                <span style={{ background: "#ef4444", color: "#fff", fontSize: "12px", padding: "2px 8px", borderRadius: "999px" }}>
                  新着 {unreadCount}件
                </span>
              )}
            </a>

            <button
              onClick={enablePushNotification}
              disabled={pushStatus === "loading"}
              style={{
                padding: "12px",
                background: pushStatus === "enabled" ? "#f0fdf4" : "#fef3c7",
                color: pushStatus === "enabled" ? "#166534" : "#92400e",
                border: pushStatus === "enabled" ? "1px solid #bbf7d0" : "1px solid #fde68a",
                borderRadius: "8px",
                fontWeight: "bold",
                cursor: "pointer",
              }}
            >
              {pushStatus === "enabled"
                ? "🔔 プッシュ通知：ON（設定済み）"
                : pushStatus === "loading"
                ? "設定中..."
                : "🔔 スマホのプッシュ通知をONにする"}
            </button>

            {isAdmin && (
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
            )}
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
