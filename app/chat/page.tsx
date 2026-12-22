'use client';

import { useEffect, useState, useRef } from 'react';
import { createClient } from '@supabase/supabase-js';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

type Message = {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  created_at: string;
};

export default function MemberChatPage() {
  const router = useRouter();
  const [userId, setUserId] = useState<string>('');
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push('/');
        return;
      }

      setUserId(user.id);

      const { data: existingConvs } = await supabase
        .from('conversations')
        .select('id')
        .eq('member_id', user.id)
        .limit(1);

      let convId = existingConvs && existingConvs.length > 0 ? existingConvs[0].id : null;

      if (!convId) {
        const { data: admins } = await supabase
          .from('profiles')
          .select('id')
          .eq('role', 'admin')
          .limit(1);

        const staffId = admins && admins.length > 0 ? admins[0].id : null;

        const { data: newConv, error } = await supabase
          .from('conversations')
          .insert({ member_id: user.id, staff_id: staffId })
          .select('id')
          .single();

        if (!error && newConv) {
          convId = newConv.id;
        }
      }

      if (convId) {
        setConversationId(convId);
        await fetchMessages(convId);
      }

      setLoading(false);
    };

    init();
  }, [router]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchMessages = async (convId: string) => {
    const { data } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', convId)
      .order('created_at', { ascending: true });

    if (data) {
      setMessages(data);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !conversationId || !userId || sending) return;

    setSending(true);
    const { error } = await supabase.from('messages').insert({
      conversation_id: conversationId,
      sender_id: userId,
      content: newMessage.trim(),
    });

    if (error) {
      alert('送信エラー: ' + error.message);
    } else {
      setNewMessage('');
      await fetchMessages(conversationId);
    }
    setSending(false);
  };

  if (loading) {
    return <div className="p-8 text-center">読み込み中...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-2xl mx-auto bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden flex flex-col h-[650px]">
        <div className="p-4 border-b border-gray-200 flex justify-between items-center bg-blue-50">
          <div>
            <h1 className="text-lg font-bold text-gray-800">事務局・講師との個別チャット</h1>
            <p className="text-xs text-gray-500">質問や相談を直接メッセージで送れます</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => conversationId && fetchMessages(conversationId)}
              className="text-xs bg-white border border-gray-300 px-2.5 py-1 rounded hover:bg-gray-100"
            >
              更新
            </button>
            <Link href="/" className="text-sm text-blue-600 hover:underline">
              ← トップへ
            </Link>
          </div>
        </div>

        <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-gray-50">
          {messages.length === 0 ? (
            <p className="text-center text-xs text-gray-400 mt-10">
              まだメッセージはありません。下の入力欄からお気軽にメッセージをお送りください。
            </p>
          ) : (
            messages.map((msg) => {
              const isMe = msg.sender_id === userId;
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[75%] px-4 py-2 rounded-2xl text-sm whitespace-pre-wrap ${
                      isMe
                        ? 'bg-blue-600 text-white rounded-br-none'
                        : 'bg-white border border-gray-200 text-gray-800 rounded-bl-none'
                    }`}
                  >
                    {msg.content}
                  </div>
                  <span className="text-[10px] text-gray-400 mt-1">
                    {new Date(msg.created_at).toLocaleString('ja-JP')}
                  </span>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        <form onSubmit={handleSend} className="p-3 border-t border-gray-200 flex gap-2 bg-white">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="メッセージを入力..."
            className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
          />
          <button
            type="submit"
            disabled={sending || !newMessage.trim()}
            className="bg-blue-600 text-white px-5 py-2 rounded-lg text-sm font-bold hover:bg-blue-700 disabled:opacity-50"
          >
            送信
          </button>
        </form>
      </div>
    </div>
  );
}
