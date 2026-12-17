export default function Home() {
  return (
    <main style={{
      minHeight: "100vh",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      background: "#f5f7fb",
      fontFamily: "sans-serif"
    }}>
      <h1>メールマガジンアプリ</h1>
      <p>メルマガ・会員管理・個別チャットアプリ</p>
      <div style={{
        background: "#fff",
        padding: "30px",
        borderRadius: "12px",
        boxShadow: "0 2px 12px rgba(0,0,0,0.08)"
      }}>
        <h2>ようこそ！</h2>
        <p>アプリの準備が進んでいます。</p>
      </div>
    </main>
  );
}
