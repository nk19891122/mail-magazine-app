'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function AdminDashboardPage() {
  const router = useRouter();
  const [email, setEmail] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAdmin = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push('/');
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('role, email')
        .eq('id', user.id)
        .single();

      if (!profile || profile.role !== 'admin') {
        router.push('/');
        return;
      }

      setEmail(profile.email || user.email || '');
      setLoading(false);
    };

    checkAdmin();
  }, [router]);

  if (loading) {
    return <div className="p-8 text-center">読み込み中...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-3xl mx-auto bg-white rounded-xl shadow-sm border border-gray-200 p-6 md:p-8">
        <div className="flex justify-between items-center border-b border-gray-200 pb-4 mb-6">
          <div className="flex items-center gap-3">
            <span className="bg-yellow-100 text-yellow-800 text-xs font-bold px-3 py-1 rounded-full">
              管理者ダッシュボード
            </span>
            <span className="text-sm text-gray-600">{email}</span>
          </div>
          <Link href="/" className="text-sm text-blue-600 hover:underline">
            トップへ戻る
          </Link>
        </div>

        <h1 className="text-xl font-bold text-gray-800 mb-6">管理者メニュー</h1>

        <div className="space-y-4">
          <Link
            href="/admin/members"
            className="block p-5 rounded-lg bg-blue-50/70 border border-blue-200 hover:bg-blue-100/70 transition font-bold text-blue-900"
          >
            1. 会員一覧・管理 →
          </Link>

          <Link
            href="/admin/newsletters"
            className="block p-5 rounded-lg bg-blue-50/70 border border-blue-200 hover:bg-blue-100/70 transition font-bold text-blue-900"
          >
            2. メルマガ作成・随時配信・予約 →
          </Link>

          <Link
            href="/admin/chat"
            className="block p-5 rounded-lg bg-blue-50/70 border border-blue-200 hover:bg-blue-100/70 transition font-bold text-blue-900"
          >
            3. 会員との個別チャット →
          </Link>
        </div>

        <div className="mt-8 pt-4 border-t border-gray-100">
          <Link href="/newsletters" className="text-sm text-blue-600 hover:underline">
            ※会員視点で「届いたメルマガ一覧」を確認する →
          </Link>
        </div>
      </div>
    </div>
  );
}
