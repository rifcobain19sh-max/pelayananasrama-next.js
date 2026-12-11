"use client";
import { useEffect, useState } from "react";

type Kasus = { KodeKasus: string; TipeKasus: string; NamaKasus: string };

export default function PelanggaranPage() {
  const [list, setList] = useState<Kasus[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/pelanggaran/kasus`)
      .then((r) => r.json())
      .then((d) => { setList(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return <p style={{ padding: 20 }}>Loading...</p>;

  return (
    <div style={{ padding: 20, fontFamily: "sans-serif" }}>
      <h1>Daftar Kasus Pelanggaran</h1>
      <p>API: {process.env.NEXT_PUBLIC_API_URL}</p>
      <table border={1} cellPadding={8} style={{ borderCollapse: "collapse", marginTop: 12 }}>
        <thead><tr><th>Kode</th><th>Tipe</th><th>Nama Kasus</th></tr></thead>
        <tbody>
          {list.map((k) => (
            <tr key={k.KodeKasus}><td>{k.KodeKasus}</td><td>{k.TipeKasus}</td><td>{k.NamaKasus}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}