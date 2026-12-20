"use client";

import { useState, useEffect } from "react";
import { supabase } from "../../lib/supabase";

type Newsletter = {
  id: string;
  title: string;
  content: string;
  status: string;
  scheduled_at: string | null;
  published_at: string | null;
  created_at: string;
};

export default function MemberNewslettersPage() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [newsletters, setNewsletters] = useState<Newsletter[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      const currentUser = session?.user ?? null;
      setUser(currentUser);

      if (currentUser) {
        const { data } = await supabase
          .from("newsletters")
          .select("*")
          .order("created_at", { ascending: false });

        if (data) {
          const now = new Date();
          const visibleList = data.filter((item) => {
            if (item.status === "published") return true;
            if (item.status === "scheduled" && item.scheduled_at) {
              return new Date(item.scheduled_at) <= now;
            }
            return false;
          });
          setNewsletters(visibleList);
        }
      }
      setLoading(false);
    };

    init();
  }, []);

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

  if (!user) {
    return (
      <main style={{ maxWidth: "600px", margin: "40px auto", padding: "20px", fontFamily: "sans-serif" }}>
        <p style={{ marginBottom: "16px" }}>メルマガを閲覧するにはログインが必要です。</p>
        <a href="/" style={{ color: "#2563eb", textDecoration: "underline" }}>トップページでログインする</a>
      </main>
    );
  }

  return (
    <main style={{ maxWidth: "720px", margin: "40px auto", padding: "20px", fontFamily: "sans-serif" }}>
      <div style={{ border: "1px solid #e5e7eb", borderRadius: "12px", padding: "24px", background: "#ffffff" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", borderBottom: "1px solid #f3f4f6", paddingBottom: "16px" }}>
          <div>
            <span style={{ padding: "4px 10px", borderRadius: "9999px", fontSize: "12px", fontWeight: "bold", background: "#dbeafe", color: "#1e40af" }}>
              会員限定コンテンツ
            </span>
            <h1 style={{ fontSize: "20px", margin: "8px 0 0 0", color: "#111827" }}>
              届いたメルマガ一覧（{newsletters.length} 通）
            </h1>
          </div>
          <a href="/admin" style={{ fontSize: "13px", color: "#2563eb", textDecoration: "underline" }}>
            ← メニューへ戻る
          </a>
        </div>

        {newsletters.length === 0 ? (
          <p style={{ color: "#6b7280", fontSize: "14px" }}>現在配信されているメルマガはありません。</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {newsletters.map((item) => {
              const isOpen = selectedId === item.id;
              return (
                <div
                  key={item.id}
                  style={{
                    border: "1px solid #e5e7eb",
                    borderRadius: "8px",
                    padding: "16px",
                    background: isOpen ? "#ffffff" : "#f9fafb",
                  }}
                >
                  <div
                    onClick={() => setSelectedId(isOpen ? null : item.id)}
                    style={{ cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px" }}
                  >
                    <div>
                      <p style={{ margin: "0 0 4px 0", fontSize: "12px", color: "#6b7280" }}>
                        {formatDate(item.published_at || item.scheduled_at)}
                      </p>
                      <h2 style={{ margin: 0, fontSize: "16px", color: "#111827" }}>
                        {item.title}
                      </h2>
                    </div>
                    <span style={{ fontSize: "13px", color: "#2563eb", fontWeight: "bold", whiteSpace: "nowrap" }}>
                      {isOpen ? "閉じる ▲" : "読む ▼"}
                    </span>
                  </div>

                  {isOpen && (
                    <div
                      style={{
                        marginTop: "14px",
                        paddingTop: "14px",
                        borderTop: "1px solid #e5e7eb",
                        fontSize: "15px",
                        lineHeight: "1.7",
                        color: "#374151",
                        whiteSpace: "pre-wrap",
                      }}
                    >
                      {item.content}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
