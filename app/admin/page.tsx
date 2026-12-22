"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function AdminDashboardPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [totalUnread, setTotalUnread] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAdmin = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return router.push("/");

      const { data: profile } = await supabase
        .from("profiles")
        .select("role, email")
        .eq("id", user.id)
        .single();

      if (!profile || profile.role !== "admin") return router.push("/");

      setEmail(profile.email || user.email || "");

      const { data: convs } = await supabase.from("conversations").select("id");
      const { data: reads } = await supabase
        .from("conversation_reads")
        .select("conversation_id, last_read_at")
        .eq("user_id", user.id);

      const readMap: Record<string, string> = {};
      reads?.forEach((r) => {
        readMap[r.conversation_id] = r.last_read_at;
      });

      let sum = 0;
      if (convs) {
        for (const c of convs) {
          let query = supabase
            .from("messages")
            .select("id", { count: "exact", head: true })
            .eq("conversation_id", c.id)
            .neq("sender_id", user.id);
          if (readMap[c.id]) {
            query = query.gt("created_at", readMap[c.id]);
          }
          const { count } = await query;
          sum += count || 0;
        }
      }
      setTotalUnread(sum);
      setLoading(false);
    };

    checkAdmin();
  }, [router]);

  if (loading) {
    return <div style={{ padding: "40px", textAlign: "center", fontFamily: "sans-serif" }}>読み込み中...</div>;
  }

  return (
    <div style={{ minHeight: "100vh", background: "#f9fafb", padding: "24px", fontFamily: "sans-serif" }}>
      <div style={{ maxWidth: "680px", margin: "0 auto", background: "#ffffff", borderRadius: "12px", border: "1px solid #e5e7eb", padding: "28px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #e5e7eb", paddingBottom: "16px", marginBottom: "24px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <span style={{ background: "#fef3c7", color: "#92400e", fontSize: "12px", fontWeight: "bold", padding: "4px 12px", borderRadius: "999px" }}>
              管理者ダッシュボード
            </span>
            <span style={{ fontSize: "14px", color: "#4b5563" }}>{email}</span>
          </div>
          <Link href="/" style={{ fontSize: "14px", color: "#2563eb", textDecoration: "none" }}>
            トップへ戻る
          </Link>
        </div>

        <h1 style={{ fontSize: "20px", fontWeight: "bold", color: "#1f2937", marginBottom: "20px" }}>管理者メニュー</h1>

        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <Link
            href="/admin/members"
            style={{ display: "block", padding: "18px 20px", borderRadius: "8px", background: "#eff6ff", border: "1px solid #bfdbfe", textDecoration: "none", fontWeight: "bold", color: "#1e3a8a" }}
          >
            1. 会員一覧・管理 →
          </Link>

          <Link
            href="/admin/newsletters"
            style={{ display: "block", padding: "18px 20px", borderRadius: "8px", background: "#eff6ff", border: "1px solid #bfdbfe", textDecoration: "none", fontWeight: "bold", color: "#1e3a8a" }}
          >
            2. メルマガ作成・随時配信・予約 →
          </Link>

          <Link
            href="/admin/chat"
            style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "18px 20px", borderRadius: "8px", background: "#eff6ff", border: "1px solid #bfdbfe", textDecoration: "none", fontWeight: "bold", color: "#1e3a8a" }}
          >
            <span>3. 会員との個別チャット →</span>
            {totalUnread > 0 && (
              <span style={{ background: "#ef4444", color: "#ffffff", fontSize: "12px", fontWeight: "bold", padding: "3px 10px", borderRadius: "999px" }}>
                未読 {totalUnread}件
              </span>
            )}
          </Link>
        </div>

        <div style={{ marginTop: "28px", paddingTop: "16px", borderTop: "1px solid #f3f4f6" }}>
          <Link href="/newsletters" style={{ fontSize: "14px", color: "#2563eb", textDecoration: "none" }}>
            ※会員視点で「届いたメルマガ一覧」を確認する →
          </Link>
        </div>
      </div>
    </div>
  );
}
