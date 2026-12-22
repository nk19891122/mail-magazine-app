'use client';

import { useEffect, useState, useRef } from 'react';
import { createClient } from '@supabase/supabase-js';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

type Profile = {
  id: string;
  email: string;
  display_name: string | null;
  role: string;
};

type Message = {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  created_at: string;
};

export default function AdminChatPage() {
  const router = useRouter();
  const [adminId, setAdminId] = useState<string>('');
  const [members, setMembers] = useState<Profile[]>([]);
  const [selectedMember, setSelectedMember] = useState<Profile | null>(null);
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

      const { data: myProfile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (!myProfile || myProfile.role !== 'admin') {
        router.push('/');
        return;
      }

      setAdminId(user.id);

      const { data: memberList } = await supabase
        .from('profiles')
        .select('*')
        .neq('id', user.id)
        .order('created_at', { ascending: false });

      if (memberList) {
        setMembers(memberList);
      }
      setLoading(false);
    };

    init();
  }, [router]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const selectMember = async (member: Profile) => {
    setSelectedMember(member);
    setMessages([]);
    setConversationId(null);

    const { data: existingConvs } = await supabase
      .from('conversations')
      .select('id')
      .eq('member_id', member.id)
      .limit(1);

    let convId = existingConvs && existingConvs.length > 0 ? existingConvs[0].id : null;

    if (!convId) {
      const { data: newConv, error } = await supabase
        .from('conversations')
        .insert({ member_id: member.id, staff_id: adminId })
        .select('id')
        .single();

      if (error) {
        alert('チャットルームの作成に失敗しました: ' + error.message);
        return;
      }
      convId = newConv.id;
    }

    setConversationId(convId);
    await fetchMessages(convId);
  };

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
    if (!newMessage.trim() || !conversationId || !adminId || sending) return;

    setSending(true);
    const { error } = await supabase.from('messages').insert({
      conversation_id: conversationId,
      sender_id: adminId,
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
      <div className="max-w-5xl mx-auto bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-4 border-b border-gray-200 flex justify-between items-center bg-gray-50">
          <div>
            <span className="inline-block bg-yellow-100 text-yellow-800 text-xs font-bold px-2.5 py-0.5 rounded mb-1">
              管理者専用
            </span>
            <h1 className="text-xl font-bold text-gray-800">会員との個別チャット</h1>
          </div>
          <Link href="/admin" className="text-sm text-blue-600 hover:underline">
            ← 管理者メニューへ戻る
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 h-[600px]">
          <div className="border-r border-gray-200 overflow-y-auto bg-gray-50">
            <div className="p-3 text-xs font-bold text-gray-500 border-b border-gray-200">
              会員一覧（クリックして選択）
            </div>
            {members.length === 0 ? (
              <p className="p-4 text-sm text-gray-500">他の会員がまだ登録されていません。</p>
            ) : (
              members.map((m) => (
                <button
                  key={m.id}
                  onClick={() => selectMember(m)}
                  className={`w-full text-left p-4 border-b border-gray-200 transition ${
                    selectedMember?.id === m.id ? 'bg-blue-100 font-bold' : 'hover:bg-white'
                  }`}
                >
                  <div className="text-sm text-gray-900">
                    {m.display_name || '名前未設定'}
                  </div>
                  <div className="text-xs text-gray-500 truncate">{m.email}</div>
                </button>
              ))
            )}
          </div>

          <div className="md:col-span-2 flex flex-col h-full bg-white">
            {!selectedMember ? (
              <div className="flex-1 flex items-center justify-center text-gray-400 text-sm">
                左の一覧からチャットする会員を選択してください
              </div>
            ) : (
              <>
                <div className="p-3 border-b border-gray-200 bg-blue-50 flex justify-between items-center">
                  <div>
                    <span className="font-bold text-gray-800">
                      {selectedMember.display_name || '名前未設定'}
                    </span>
                    <span className="text-xs text-gray-500 ml-2">({selectedMember.email})</span>
                  </div>
                  <button
                    onClick={() => conversationId && fetchMessages(conversationId)}
                    className="text-xs bg-white border border-gray-300 px-2.5 py-1 rounded hover:bg-gray-100"
                  >
                    最新の状態に更新
                  </button>
                </div>

                <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-gray-50">
                  {messages.length === 0 ? (
                    <p className="text-center text-xs text-gray-400 mt-10">
                      まだメッセージはありません。最初のメッセージを送ってみましょう。
                    </p>
                  ) : (
                    messages.map((msg) => {
                      const isMe = msg.sender_id === adminId;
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
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
