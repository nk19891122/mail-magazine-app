"use client";

import { useState, useEffect } from "react";
import { supabase } from "../../../lib/supabase";

type Newsletter = {
  id: string;
  title: string;
  content: string;
  status: string;
  scheduled_at: string | null;
  published_at: string | null;
  created_at: string;
};

export default function AdminNewslettersPage() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [newsletters, setNewsletters] = useState<Newsletter[]>([]);

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [deliveryType, setDeliveryType] = useState<"now" | "schedule">("now");
  const [scheduledAt, setScheduledAt] = useState("");
  const [submitting, setSubmitting] = useState(false);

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
        await fetchNewsletters();
      }
      setLoading(false);
    };

    init();
  }, []);

  const fetchNewsletters = async () => {
    const { data } = await supabase
      .from("newsletters")
      .select("*")
      .order("created_at", { ascending: false });

    if (data) {
      setNewsletters(data);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;

    if (deliveryType === "schedule" && !scheduledAt) {
      alert("予約配信の日時を選択してください");
      return;
    }

    setSubmitting(true);
    const nowIso = new Date().toISOString();

    const payload =
      deliveryType === "now"
        ? {
            title,
            content,
            status: "published",
            published_at: nowIso,
            scheduled_at: null,
          }
        : {
            title,
            content,
            status: "scheduled",
            scheduled_at: new Date(scheduledAt).toISOString(),
            published_at: null,
          };

    const { error } = await supabase.from("newsletters").insert(payload);

    if (error) {
      alert("配信エラー: " + error.message);
    } else {
      alert(deliveryType === "now" ? "メルマガを配信しました！" : "メルマガの予約を登録しました！");
      setTitle("");
      setContent("");
      setScheduledAt("");
      await fetchNewsletters();
    }
    setSubmitting(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("このメルマガを削除しますか？")) return;
    const { error } = await supabase.from("newsletters").delete().eq("id", id);
    if (error) {
      alert("削除エラー: " + error.message);
    } else {
      await fetchNewsletters();
    }
  };

  const formatDate = (isoString: string | null) => {
    if (!isoString) return "";
    return new Date(isoString).toLocaleString("ja-JP", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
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
      <div style={{ border: "1px solid #e5e7eb", borderRadius: "12px", padding: "24px", background: "#ffffff", marginBottom: "24px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", borderBottom: "1px solid #f3f4f6", paddingBottom: "16px" }}>
          <div>
            <span style={{ padding: "4px 10px", borderRadius: "9999px", fontSize: "12px", fontWeight: "bold", background: "#fef08a", color: "#854d0e" }}>
              管理者専用
            </span>
            <h1 style={{ fontSize: "20px", margin: "8px 0 0 0", color: "#111827" }}>
              メルマガ作成・随時配信・予約
            </h1>
          </div>
          <a href="/admin" style={{ fontSize: "13px", color: "#2563eb", textDecoration: "underline" }}>
            ← 管理者メニューへ戻る
          </a>
        </div>

        <form onSubmit={handleCreate} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div>
            <label style={{ display: "block", fontSize: "13px", fontWeight: "bold", marginBottom: "4px" }}>
              件名（タイトル）
            </label>
            <input
              type="text"
              required
              placeholder="例：【重要】今週のお知らせ"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              style={{ width: "100%", padding: "10px", border: "1px solid #d1d5db", borderRadius: "6px", boxSizing: "border-box" }}
            />
          </div>

          <div>
            <label style={{ display: "block", fontSize: "13px", fontWeight: "bold", marginBottom: "4px" }}>
              本文
            </label>
            <textarea
              required
              rows={6}
              placeholder="メルマガの本文を入力してください..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              style={{ width: "100%", padding: "10px", border: "1px solid #d1d5db", borderRadius: "6px", boxSizing: "border-box", fontFamily: "inherit" }}
            />
          </div>

          <div style={{ padding: "12px", background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: "8px" }}>
            <label style={{ display: "block", fontSize: "13px", fontWeight: "bold", marginBottom: "8px" }}>
              配信タイミング
            </label>
            <div style={{ display: "flex", gap: "16px", marginBottom: deliveryType === "schedule" ? "12px" : "0" }}>
              <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "14px", cursor: "pointer" }}>
                <input
                  type="radio"
                  name="deliveryType"
                  checked={deliveryType === "now"}
                  onChange={() => setDeliveryType("now")}
                />
                今すぐ配信（随時配信）
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "14px", cursor: "pointer" }}>
                <input
                  type="radio"
                  name="deliveryType"
                  checked={deliveryType === "schedule"}
                  onChange={() => setDeliveryType("schedule")}
                />
                日時を指定して予約配信
              </label>
            </div>

            {deliveryType === "schedule" && (
              <input
                type="datetime-local"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                style={{ padding: "8px", border: "1px solid #d1d5db", borderRadius: "6px", fontSize: "14px" }}
              />
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            style={{
              padding: "12px",
              background: "#2563eb",
              color: "#ffffff",
              border: "none",
              borderRadius: "8px",
              fontSize: "15px",
              fontWeight: "bold",
              cursor: "pointer",
            }}
          >
            {submitting
              ? "処理中..."
              : deliveryType === "now"
              ? "この内容で今すぐ配信する"
              : "この内容で予約配信をセットする"}
          </button>
        </form>
      </div>

      <div style={{ border: "1px solid #e5e7eb", borderRadius: "12px", padding: "24px", background: "#ffffff" }}>
        <h2 style={{ fontSize: "18px", margin: "0 0 16px 0", color: "#111827" }}>
          配信済み・予約中のメルマガ一覧（{newsletters.length} 件）
        </h2>

        {newsletters.length === 0 ? (
          <p style={{ color: "#6b7280", fontSize: "14px" }}>まだメルマガはありません。</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {newsletters.map((item) => {
              const isScheduled =
                item.status === "scheduled" &&
                item.scheduled_at &&
                new Date(item.scheduled_at) > new Date();

              return (
                <div
                  key={item.id}
                  style={{
                    border: "1px solid #e5e7eb",
                    borderRadius: "8px",
                    padding: "16px",
                    background: "#f9fafb",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "8px", marginBottom: "8px" }}>
                    <div>
                      <span
                        style={{
                          padding: "2px 8px",
                          borderRadius: "9999px",
                          fontSize: "11px",
                          fontWeight: "bold",
                          marginRight: "8px",
                          background: isScheduled ? "#fef08a" : "#dcfce7",
                          color: isScheduled ? "#854d0e" : "#166534",
                        }}
                      >
                        {isScheduled ? "予約中" : "配信済み"}
                      </span>
                      <span style={{ fontSize: "12px", color: "#6b7280" }}>
                        {isScheduled
                          ? `予約日時: ${formatDate(item.scheduled_at)}`
                          : `配信日時: ${formatDate(item.published_at || item.scheduled_at)}`}
                      </span>
                    </div>
                                        <button onClick={() => handleDelete(item.id)} style={{ padding: "4px 8px", fontSize: "12px", color: "#dc2626", background: "#ffffff", border: "1px solid #fca5a5", borderRadius: "4px", cursor: "pointer" }}>
                      削除
                    </button>
                  </div>
                  <h3 style={{ fontSize: "16px", margin: "0 0 6px 0", color: "#111827" }}>{item.title}</h3>
                  <p style={{ fontSize: "14px", color: "#374151", margin: 0, whiteSpace: "pre-wrap" }}>{item.content}</p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}

