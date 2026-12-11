"use client";
import { useEffect, useState } from "react";

type Kasus = { KodeKasus: string; TipeKasus: string; NamaKasus: string };

export default function Pelanggaran() {
  const API = process.env.NEXT_PUBLIC_API_URL;
  const [list, setList] = useState<Kasus[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API}/api/pelanggaran/kasus`)
      .then((r) => r.json())
      .then((d) => setList(d))
      .catch(() => setList([]))
      .finally(() => setLoading(false));
  }, [API]);

  return (
    <div style={{ padding: 24, fontFamily: "Arial", maxWidth: 800, margin: "0 auto" }}>
      <h2>Daftar Kasus Pelanggaran</h2>
      <p style={{ fontSize: 13, color: "#666" }}>API: {API}</p>
      {loading ? <p>Loading...</p> : (
        <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 16 }}>
          <thead>
            <tr style={{ background: "#1e3a5f", color: "#fff" }}>
              <th style={{ padding: 10, textAlign: "left", border: "1px solid #ccc" }}>Kode</th>
              <th style={{ padding: 10, textAlign: "left", border: "1px solid #ccc" }}>Tipe</th>
              <th style={{ padding: 10, textAlign: "left", border: "1px solid #ccc" }}>Nama Kasus</th>
            </tr>
          </thead>
          <tbody>
            {list.map((k, i) => (
              <tr key={k.KodeKasus} style={{ background: i % 2 === 0 ? "#f7f9fc" : "#fff" }}>
                <td style={{ padding: 8, border: "1px solid #ddd", fontWeight: "bold" }}>{k.KodeKasus}</td>
                <td style={{ padding: 8, border: "1px solid #ddd" }}>{k.TipeKasus}</td>
                <td style={{ padding: 8, border: "1px solid #ddd" }}>{k.NamaKasus}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}