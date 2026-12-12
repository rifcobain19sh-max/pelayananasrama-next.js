"use client";
import { useEffect, useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL || "https://api.pelayananasrama.my.id";

type Siswa = { ID: string; Nama: string; Gender: string; Kamar: string; Asrama: string; Instansi: string; Tingkat: string; Kelas: string; Asal: string };
type Kasus = { KodeKasus: string; TipeKasus: string; NamaKasus: string };
type Detail = { IdDetail: number; KodeKasus: string; DeskripsiKasus: string };
type Item = { TipeKasus: string; KodeKasus: string; NamaKasus: string; DeskripsiKasus: string };


export default function InputPelanggaran() {
  const [id, setId] = useState("");
  const [siswa, setSiswa] = useState<Siswa | null>(null);
  const [tanggal, setTanggal] = useState("");
  const [namaAdmin, setNamaAdmin] = useState("");
  const [levelAdmin, setLevelAdmin] = useState("CREATOR");
  const [asramaAdmin, setAsramaAdmin] = useState("Persahabatan");
  const [kasusList, setKasusList] = useState<Kasus[]>([]);
  const [kode, setKode] = useState("");
  const [detailList, setDetailList] = useState<Detail[]>([]);
  const [deskripsi, setDeskripsi] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [hasil, setHasil] = useState("");
  const [pesan, setPesan] = useState("");

  useEffect(() => {
    setTanggal(new Date().toISOString().slice(0, 10));
    fetch(`${API}/api/pelanggaran/kasus`).then(r => r.json()).then(setKasusList).catch(() => {});
  }, []);

  async function cariSiswa() {
    setPesan(""); setSiswa(null);
    if (!id.trim()) { setPesan("Masukkan No Induk dulu"); return; }
    const r = await fetch(`${API}/api/pelanggaran/siswa/${id.trim()}`);
    if (!r.ok) { setPesan("Data siswa tidak ditemukan"); return; }
    setSiswa(await r.json());
  }

  async function pilihKasus(k: string) {
    setKode(k); setDeskripsi(""); setDetailList([]);
    if (!k) return;
    const r = await fetch(`${API}/api/pelanggaran/kasus-detail/${k}`);
    setDetailList(await r.json());
  }

  function tambah() {
    const k = kasusList.find(x => x.KodeKasus === kode);
    if (!k || !deskripsi) { setPesan("Pilih kasus + deskripsi dulu"); return; }
    if (items.some(x => x.KodeKasus === kode && x.DeskripsiKasus === deskripsi)) { setPesan("Data sudah ada di daftar!"); return; }
    setItems([...items, { TipeKasus: k.TipeKasus, KodeKasus: k.KodeKasus, NamaKasus: k.NamaKasus, DeskripsiKasus: deskripsi }]);
    setPesan("");
  }

  async function simpan() {
    if (!siswa || items.length === 0) { setPesan("Data belum lengkap"); return; }
    const tanggalKasusText = new Date(tanggal + "T00:00:00").toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" });
    const r = await fetch(`${API}/api/pelanggaran`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tanggalKasus: tanggal, tanggalKasusText, id: siswa.ID, namaAdmin, levelAdmin, asramaAdmin, items })
    });
    const j = await r.json();
    if (!r.ok) { setPesan(j.error || "Gagal simpan"); return; }
    setHasil(j.noTransaksi.join(", "));
    setPesan(`Berhasil disimpan - ${items.length} kasus`);
  }

  return (
    <main style={{ maxWidth: 800, margin: "30px auto", padding: "0 16px", fontFamily: "Arial, sans-serif" }}>
      <h1>Input Pelanggaran</h1>
      <div style={{ display: "flex", gap: 8 }}>
        <input value={id} onChange={e => setId(e.target.value)} onKeyDown={e => e.key === "Enter" && cariSiswa()} placeholder="No Induk - Enter untuk cari" style={inp} />
        <button onClick={cariSiswa} style={btn}>Cari</button>
      </div>
      {siswa && <div style={{ border: "1px solid #ddd", borderRadius: 8, padding: 12, marginTop: 12 }}>
        <b>{siswa.Nama}</b> — {siswa.ID}<br />{siswa.Tingkat} | {siswa.Kelas} | {siswa.Kamar} | {siswa.Asrama} | {siswa.Asal} | {siswa.Instansi}
      </div>}
      <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
        <input type="date" value={tanggal} onChange={e => setTanggal(e.target.value)} style={inp} />
        <input value={namaAdmin} onChange={e => setNamaAdmin(e.target.value)} placeholder="Nama Admin" style={inp} />
      </div>
      <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
        <input value={levelAdmin} onChange={e => setLevelAdmin(e.target.value)} placeholder="Level Admin" style={inp} />
        <input value={asramaAdmin} onChange={e => setAsramaAdmin(e.target.value)} placeholder="Asrama Admin" style={inp} />
      </div>
      <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
        <select value={kode} onChange={e => pilihKasus(e.target.value)} style={inp}>
          <option value="">-- Pilih Kasus --</option>
          {kasusList.map(k => <option key={k.KodeKasus} value={k.KodeKasus}>{k.KodeKasus} - {k.NamaKasus} ({k.TipeKasus})</option>)}
        </select>
      </div>
      <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
        <select value={deskripsi} onChange={e => setDeskripsi(e.target.value)} style={inp}>
          <option value="">-- Pilih Deskripsi --</option>
          {detailList.map(d => <option key={d.IdDetail} value={d.DeskripsiKasus}>{d.DeskripsiKasus}</option>)}
        </select>
        <button onClick={tambah} style={btn}>+ Tambah</button>
      </div>
      {items.length > 0 && <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 12 }}>
        <thead><tr><th style={th}>Tipe</th><th style={th}>Kode</th><th style={th}>Nama</th><th style={th}>Deskripsi</th><th style={th}></th></tr></thead>
        <tbody>{items.map((it, i) => <tr key={i}><td style={td}>{it.TipeKasus}</td><td style={td}>{it.KodeKasus}</td><td style={td}>{it.NamaKasus}</td><td style={td}>{it.DeskripsiKasus}</td><td style={td}><button onClick={() => setItems(items.filter((_, j) => j !== i))}>Hapus</button></td></tr>)}</tbody>
      </table>}
      <button onClick={simpan} style={{ ...btn, marginTop: 16, padding: "10px 24px" }}>Simpan</button>
      {pesan && <p>{pesan}</p>}
      {hasil && <p style={{ background: "#e6ffe6", padding: 12, borderRadius: 8 }}><b>NoTransaksi: {hasil}</b></p>}
    </main>
  );
}
const inp: React.CSSProperties = { flex: 1, padding: 10, border: "1px solid #ccc", borderRadius: 8 };
const btn: React.CSSProperties = { padding: "10px 16px", background: "#1e3a5f", color: "#fff", border: "none", borderRadius: 8, cursor: "pointer" };
const th: React.CSSProperties = { border: "1px solid #ddd", padding: 8, textAlign: "left", background: "#1e3a5f", color: "#fff" };
const td: React.CSSProperties = { border: "1px solid #ddd", padding: 8 };