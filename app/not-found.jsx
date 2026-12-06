import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="shell" style={{ paddingTop: 60 }}>
      <div className="empty">
        <img src="/logos/emblem-128.png" alt="" className="empty-seal" />
        <h1 style={{ fontSize: 22, margin: 0 }}>这一页走丢了</h1>
        <p className="muted">页面不存在，或者内容已经被删掉了。</p>
        <Link href="/" className="btn btn-primary btn-sm">回到广场</Link>
      </div>
    </div>
  );
}
