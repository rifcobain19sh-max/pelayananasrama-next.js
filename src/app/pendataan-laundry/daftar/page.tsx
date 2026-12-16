"use client";

import { useEffect, useMemo, useState } from "react";
import { getAdmin } from "@/lib/auth";

const API = process.env.NEXT_PUBLIC_API_URL || "https://api.pelayananasrama.my.id";

type LaundryRow = {
  NoTransaksi: string;
  TglTransaksi: string;
  TglTransaksiDate: string;
  TingkatMI: string;
  KamarMI: string;
  Jumlah: number;
  NoTas: string;
  Tanggal: string;
  Jam: string;
  NamaAdmin: string;
  StatusLaundry: string | null;
  JumlahPakaian: number;
  TotalHargaPakaian: string | number;
};

type DetailRow = {
  NoUrut: number;
  IdMI: string;
  NamaMI: string;
  JmlPakaianSiswa: number;
  JmlHargaSiswa: number;
};

type DetailData = {
  header: LaundryRow;
  detail: DetailRow[];
  perJenis: { JenisPakaian: string; Jumlah: number; TotalHarga: number }[];
};

function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function fmtTanggal(val: string) {
  if (!val) return "-";
  // Terima YYYY-MM-DD atau dd/mm/yyyy atau string tanggal SQL
  if (val.includes("/")) return val.split(" ")[0];
  const s = val.split("T")[0].split(" ")[0];
  const [y, m, d] = s.split("-");
  if (!y || !m || !d) return val;
  return `${d}/${m}/${y}`;
}

function fmtRupiah(val: string | number) {
  const n = Number(val || 0);
  return n.toLocaleString("id-ID");
}

export default function DaftarPendataanLaundry() {
  const [admin, setAdmin] = useState<any>(null);
  const [dari, setDari] = useState(todayISO());
  const [sampai, setSampai] = useState(todayISO());
  const [tingkat, setTingkat] = useState("");
  const [kamarList, setKamarList] = useState<string[]>([]);
  const [kamar, setKamar] = useState("");
  const [status, setStatus] = useState(""); // "" = Semua, Harian / Seragam
  const [search, setSearch] = useState("");
  const [list, setList] = useState<LaundryRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");

  const [detailNo, setDetailNo] = useState("");
  const [detailData, setDetailData] = useState<DetailData | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [hapusNo, setHapusNo] = useState("");
  const [hapusAlasan, setHapusAlasan] = useState("");
  const [hapusSaving, setHapusSaving] = useState(false);

  useEffect(() => {
    setAdmin(getAdmin());
  }, []);

  // Kamar ikut Tingkat, kalau Tingkat kosong tampilkan semua kamar
  useEffect(() => {
    const q = tingkat ? `?tingkat=${tingkat}` : "";
        fetch(`${API}/api/laundry/kamar${q}`)
      .then((r) => r.json())
      .then((j) => {
        const arr = (j.data || j || []).map((x: any) => x.KamarMI ?? x.kamar ?? x);
        setKamarList(arr);
      })
      .catch(() => setKamarList([]));
  }, [tingkat]);

  const totalPage = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total, pageSize]);

  async function fetchDaftar(p = page) {
    setLoading(true);
    setMsg("");
    try {
      const qs = new URLSearchParams({
        asrama: "Persahabatan",
        tingkat,
        kamar,
        status,
        dari,
        sampai,
        search,
        page: String(p),
        pageSize: String(pageSize),
      });
            const res = await fetch(`${API}/api/laundry/daftar?${qs.toString()}`);
      const j = await res.json();
      if (!res.ok) throw new Error(j.message || j.error || "Gagal load daftar.");
      setList(j.data || []);
      setTotal(j.total || 0);
    } catch (e: any) {
      setMsg(e.message || "Gagal load daftar.");
      setList([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchDaftar(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleCari() {
    setPage(1);
    fetchDaftar(1);
  }

  function handlePage(next: number) {
    const p = Math.min(Math.max(1, next), totalPage);
    setPage(p);
    fetchDaftar(p);
  }

  async function handleDetail(no: string) {
    setDetailNo(no);
    setDetailData(null);
    setDetailLoading(true);
    try {
          const res = await fetch(`${API}/api/laundry/detail?noTransaksi=${encodeURIComponent(no)}`);
      const j = await res.json();
      if (!res.ok) throw new Error(j.message || "Gagal load detail.");
      setDetailData(j.data || j);
    } catch (e: any) {
      setMsg(e.message || "Gagal load detail.");
    } finally {
      setDetailLoading(false);
    }
  }

  async function handleHapus() {
    if (!hapusAlasan.trim()) {
      setMsg("Alasan hapus wajib diisi (log pola web).");
      return;
    }
    const namaAdmin = admin?.NamaAdmin || admin?.namaAdmin || "";
    if (!namaAdmin) {
      setMsg("Petugas kosong, login dulu.");
      return;
    }
    setHapusSaving(true);
    try {
            const res = await fetch(`${API}/api/laundry/hapus`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ NoTransaksi: hapusNo, Alasan: hapusAlasan.trim(), NamaAdmin: namaAdmin }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.message || j.error || "Gagal hapus.");
      setMsg(`Terhapus: ${hapusNo}`);
      setHapusNo("");
      setHapusAlasan("");
      fetchDaftar(page);
    } catch (e: any) {
      setMsg(e.message || "Gagal hapus.");
    } finally {
      setHapusSaving(false);
    }
  }

  const level = admin?.LevelAdmin || admin?.levelAdmin || "";
  const allowedDaftar = ["Creator", "Supervisor", "Administrator"].includes(level);

  if (admin && !allowedDaftar) {
    return (
      <div style={{ padding: 16 }}>
        <h1>Daftar Pendataan Loundry</h1>
        <p>Akun <b>{admin?.NamaAdmin || admin?.namaAdmin}</b> level <b>{level}</b> tidak boleh buka Daftar. Daftar hanya untuk Creator / Supervisor / Administrator.</p>
      </div>
    );
  }

  return (
    <div style={{ padding: 16 }}>
      <h1>Daftar Pendataan Loundry</h1>
      <p>MI — Persahabatan — filter tanggal default hari ini</p>
      {admin && (
        <p>Petugas: <b>{admin.NamaAdmin || admin.namaAdmin}</b> — {level} — {admin.AsramaAdmin || admin.asramaAdmin}</p>
      )}
      {msg && <p>{msg}</p>}

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "end", marginBottom: 12 }}>
        <label>
          Asrama<br />
          <input value="Persahabatan" disabled style={{ width: 140 }} />
        </label>
        <label>
          Tingkat MI<br />
          <select value={tingkat} onChange={(e) => { setTingkat(e.target.value); setKamar(""); }}>
            <option value="">Semua Tingkat</option>
            {["01", "02", "03", "04", "05", "06"].map((t) => (
              <option key={t} value={t}>Kelas {t}</option>
            ))}
          </select>
        </label>
        <label>
          Kamar<br />
          <select value={kamar} onChange={(e) => setKamar(e.target.value)}>
            <option value="">Semua Kamar</option>
            {kamarList.map((k) => (
              <option key={k} value={k}>{k}</option>
            ))}
          </select>
        </label>
        <label>
          Status<br />
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">Semua Status</option>
            <option value="Harian">Harian</option>
            <option value="Seragam">Seragam</option>
          </select>
        </label>
        <label>
          Dari<br />
          <input type="date" value={dari} onChange={(e) => setDari(e.target.value)} />
          <span> — {fmtTanggal(dari)}</span>
        </label>
        <label>
          Sampai<br />
          <input type="date" value={sampai} onChange={(e) => setSampai(e.target.value)} />
          <span> — {fmtTanggal(sampai)}</span>
        </label>
        <label>
          Search Nama / ID / NoTransaksi<br />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") handleCari(); }}
            placeholder="NamaMI / IdMI / NoTransaksi"
            style={{ width: 240 }}
          />
        </label>
        <button onClick={handleCari} disabled={loading}>{loading ? "Loading..." : "Cari"}</button>
      </div>

      <p>Total: <b>{total}</b> nota</p>

      <div style={{ overflow: "auto", border: "1px solid #ddd" }}>
        <table style={{ borderCollapse: "collapse", minWidth: 1100, width: "100%" }}>
          <thead>
            <tr style={{ background: "#f5f5f5" }}>
              <th style={{ textAlign: "left", padding: 8 }}>NoTransaksi</th>
              <th style={{ textAlign: "left", padding: 8 }}>Tanggal</th>
              <th style={{ textAlign: "left", padding: 8 }}>Tingkat</th>
              <th style={{ textAlign: "left", padding: 8 }}>Kamar</th>
              <th style={{ textAlign: "left", padding: 8 }}>NoTas</th>
              <th style={{ textAlign: "left", padding: 8 }}>Status</th>
              <th style={{ textAlign: "left", padding: 8 }}>Jumlah</th>
              <th style={{ textAlign: "left", padding: 8 }}>JumlahPakaian</th>
              <th style={{ textAlign: "left", padding: 8 }}>TotalHarga</th>
              <th style={{ textAlign: "left", padding: 8 }}>NamaAdmin</th>
              <th style={{ position: "sticky", right: 0, background: "#f5f5f5", padding: 8 }}>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {list.map((r) => (
              <tr key={r.NoTransaksi} style={{ borderTop: "1px solid #eee" }}>
                <td style={{ padding: 8 }}>{r.NoTransaksi}</td>
                <td style={{ padding: 8 }}>{fmtTanggal(r.TglTransaksiDate || r.TglTransaksi)}</td>
                <td style={{ padding: 8 }}>{r.TingkatMI}</td>
                <td style={{ padding: 8 }}>{r.KamarMI}</td>
                <td style={{ padding: 8 }}>{r.NoTas}</td>
                <td style={{ padding: 8 }}>{r.StatusLaundry || "-"}</td>
                <td style={{ padding: 8 }}>{r.Jumlah}</td>
                <td style={{ padding: 8 }}>{r.JumlahPakaian}</td>
                <td style={{ padding: 8 }}>{fmtRupiah(r.TotalHargaPakaian)}</td>
                <td style={{ padding: 8 }}>{r.NamaAdmin}</td>
                <td style={{ position: "sticky", right: 0, background: "#fff", padding: 8, whiteSpace: "nowrap" }}>
                  <button onClick={() => handleDetail(r.NoTransaksi)}>Detail</button>{" "}
                  <button onClick={() => { setHapusNo(r.NoTransaksi); setHapusAlasan(""); }}>Hapus</button>
                </td>
              </tr>
            ))}
            {list.length === 0 && !loading && (
              <tr><td colSpan={11} style={{ padding: 8 }}>Tidak ada data.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div style={{ marginTop: 12, display: "flex", gap: 8, alignItems: "center" }}>
        <button onClick={() => handlePage(page - 1)} disabled={page <= 1}>Prev</button>
        <span>Halaman {page} / {totalPage}</span>
        <button onClick={() => handlePage(page + 1)} disabled={page >= totalPage}>Next</button>
      </div>

      {detailNo && (
        <div style={{ marginTop: 16, border: "1px solid #ddd", padding: 12 }}>
          <h2>Detail: {detailNo}</h2>
          <button onClick={() => { setDetailNo(""); setDetailData(null); }}>Tutup</button>
          {detailLoading && <p>Loading detail...</p>}
          {detailData && (
            <>
              <p>
                Tanggal: <b>{fmtTanggal(detailData.header.TglTransaksiDate || detailData.header.TglTransaksi)}</b> — Tingkat: <b>{detailData.header.TingkatMI}</b> — Kamar: <b>{detailData.header.KamarMI}</b> — NoTas: <b>{detailData.header.NoTas}</b> — Status: <b>{detailData.header.StatusLaundry || "-"}</b> — Jumlah: <b>{detailData.header.Jumlah}</b> — JumlahPakaian: <b>{detailData.header.JumlahPakaian}</b> — Total: <b>{fmtRupiah(detailData.header.TotalHargaPakaian)}</b> — Admin: <b>{detailData.header.NamaAdmin}</b>
              </p>
              <h3>Per Jenis (qty &gt; 0)</h3>
              <ul>
                {(detailData.perJenis || []).filter((x) => x.Jumlah > 0).map((x) => (
                  <li key={x.JenisPakaian}>{x.JenisPakaian}: {x.Jumlah} x {fmtRupiah(x.TotalHarga / Math.max(1, x.Jumlah))} = {fmtRupiah(x.TotalHarga)}</li>
                ))}
              </ul>
              <h3>Per Siswa (urut NoUrut)</h3>
              <table style={{ borderCollapse: "collapse", minWidth: 600 }}>
                <thead>
                  <tr style={{ background: "#f5f5f5" }}>
                    <th style={{ textAlign: "left", padding: 8 }}>NoUrut</th>
                    <th style={{ textAlign: "left", padding: 8 }}>IdMI</th>
                    <th style={{ textAlign: "left", padding: 8 }}>NamaMI</th>
                    <th style={{ textAlign: "left", padding: 8 }}>JmlPakaian</th>
                    <th style={{ textAlign: "left", padding: 8 }}>JmlHarga</th>
                  </tr>
                </thead>
                <tbody>
                  {detailData.detail.map((d) => (
                    <tr key={d.NoUrut} style={{ borderTop: "1px solid #eee" }}>
                      <td style={{ padding: 8 }}>{d.NoUrut}</td>
                      <td style={{ padding: 8 }}>{d.IdMI}</td>
                      <td style={{ padding: 8 }}>{d.NamaMI}</td>
                      <td style={{ padding: 8 }}>{d.JmlPakaianSiswa}</td>
                      <td style={{ padding: 8 }}>{fmtRupiah(d.JmlHargaSiswa)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p>Catatan: <b>NoUrut</b> di Detail ini adalah `NoUrut` tersimpan per grup `Tingkat + Status + Tanggal`, bukan nomor urut 1..N di nota ini — sama kayak desktop.</p>
            </>
          )}
        </div>
      )}

      {hapusNo && (
        <div style={{ marginTop: 16, border: "1px solid #e00", padding: 12 }}>
          <h2>Hapus: {hapusNo}</h2>
          <p>Hapus ini akan hapus header + detail, kurangi rekap, rapihin `NoUrut`, dan catat log pola web. Tidak bisa di-undo.</p>
          <label>
            Alasan hapus (wajib, masuk log web)<br />
            <textarea
              value={hapusAlasan}
              onChange={(e) => setHapusAlasan(e.target.value)}
              rows={3}
              style={{ width: "100%", maxWidth: 520 }}
              placeholder="Contoh: Salah kamar / salah tanggal / duplikat input"
            />
          </label>
          <div style={{ marginTop: 8, display: "flex", gap: 8 }}>
            <button onClick={() => { setHapusNo(""); setHapusAlasan(""); }}>Batal</button>
            <button onClick={handleHapus} disabled={hapusSaving}>{hapusSaving ? "Menghapus..." : "Ya, Hapus"}</button>
          </div>
        </div>
      )}
    </div>
  );
}