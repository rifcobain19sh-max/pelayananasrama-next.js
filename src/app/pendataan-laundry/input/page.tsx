"use client";

import { useEffect, useMemo, useState } from "react";
import { getAdmin } from "@/lib/auth";

type Pakaian = {
  KodePakaian: string;
  JenisPakaian: string;
  HargaPakaian: number;
};

type Siswa = {
  NamaMI: string;
};

export default function InputPendataanLaundry() {
  const [admin, setAdmin] = useState<any>(null);
  const [tanggal, setTanggal] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  });
  const [tingkat, setTingkat] = useState("");
  const [kamarList, setKamarList] = useState<string[]>([]);
  const [kamar, setKamar] = useState("");
  const [noTas, setNoTas] = useState("");
  const [status, setStatus] = useState<"Harian" | "Seragam">("Harian");
  const [pakaianList, setPakaianList] = useState<Pakaian[]>([]);
  const [siswaList, setSiswaList] = useState<Siswa[]>([]);
  // key: `${JenisPakaian}||${NamaMI}` -> qty
  const [matrix, setMatrix] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [lastNo, setLastNo] = useState("");

  useEffect(() => {
    const a = getAdmin();
    setAdmin(a);
  }, []);

  // Kamar ikut Tingkat, kayak cbxTingkat -> cbxKamar di VB
  useEffect(() => {
    if (!tingkat) {
      setKamarList([]);
      setKamar("");
      return;
    }
    fetch(`/api/laundry/kamar?tingkat=${tingkat}`)
      .then((r) => r.json())
      .then((j) => {
        const list = (j.data || j || []).map((x: any) => x.KamarMI ?? x.kamar ?? x);
        setKamarList(list);
        setKamar("");
      })
      .catch(() => setKamarList([]));
  }, [tingkat]);

  const tanggalDisplay = useMemo(() => {
    const [y, m, d] = tanggal.split("-");
    if (!y || !m || !d) return "-";
    return `${d}/${m}/${y}`;
  }, [tanggal]);

  const ddmmYY = useMemo(() => {
    const [y, m, d] = tanggal.split("-");
    if (!y || !m || !d) return "";
    return `${d}${m}${y.slice(2)}`;
  }, [tanggal]);

  function handleLoad() {
    if (!tingkat || !kamar || !noTas || !status) {
      setMsg("Lengkapi Tingkat, Kamar, No Tas, dan Status dulu.");
      return;
    }
    if (!/^\d{1,2}$/.test(noTas)) {
      setMsg("No Tas isi angka 1-2 digit.");
      return;
    }
    setLoading(true);
    setMsg("");
    setMatrix({});
    fetch(
      `/api/laundry/load?tingkat=${tingkat}&kamar=${encodeURIComponent(kamar)}&status=${status}&tanggal=${tanggal}`
    )
      .then((r) => r.json())
      .then((j) => {
        // sp_SimpanLoad: result 1 = pakaian ORDER BY KodePakaian, result 2 = siswa ORDER BY NamaMI
        const pakaian: Pakaian[] = (j.pakaian || []).map((x: any) => ({
          KodePakaian: x.KodePakaian,
          JenisPakaian: x.JenisPakaian,
          HargaPakaian: Number(x.HargaPakaian || 0),
        }));
        const siswa: Siswa[] = (j.siswa || []).map((x: any) => ({
          NamaMI: x.NamaMI,
        }));
        setPakaianList(pakaian);
        setSiswaList(siswa);
        if (siswa.length === 0) setMsg("Tidak ada siswa di kamar ini.");
      })
      .catch(() => setMsg("Gagal load matriks. Cek backend /api/laundry/load."))
      .finally(() => setLoading(false));
  }

  function setCell(jenis: string, nama: string, val: string) {
    const n = val === "" ? 0 : Math.max(0, parseInt(val, 10) || 0);
    setMatrix((prev) => ({ ...prev, [`${jenis}||${nama}`]: n }));
  }

  // Total per jenis (baris) — ini yang jadi UPDATE [Jenis] + [P_Jenis] di header
  const perJenis = useMemo(() => {
    return pakaianList.map((p) => {
      const qty = siswaList.reduce((s, sw) => s + (matrix[`${p.JenisPakaian}||${sw.NamaMI}`] || 0), 0);
      return { ...p, qty, total: qty * p.HargaPakaian };
    });
  }, [pakaianList, siswaList, matrix]);

  // Total per siswa (kolom) — ini yang jadi TVP Detail
  const perSiswa = useMemo(() => {
    return siswaList.map((sw) => {
      let qty = 0;
      let harga = 0;
      for (const p of pakaianList) {
        const q = matrix[`${p.JenisPakaian}||${sw.NamaMI}`] || 0;
        qty += q;
        harga += q * p.HargaPakaian;
      }
      return { ...sw, qty, harga };
    });
  }, [siswaList, pakaianList, matrix]);

  const totalPakaian = useMemo(() => perJenis.reduce((s, x) => s + x.qty, 0), [perJenis]);
  const totalHarga = useMemo(() => perJenis.reduce((s, x) => s + x.total, 0), [perJenis]);

  async function handleSimpan() {
    if (siswaList.length === 0 || pakaianList.length === 0) {
      setMsg("Load matriks dulu.");
      return;
    }
    if (totalPakaian === 0) {
      setMsg("Matriks masih kosong, isi dulu minimal 1 pakaian.");
      return;
    }
    if (!admin?.NamaAdmin && !admin?.namaAdmin) {
      setMsg("Petugas kosong, login dulu.");
      return;
    }
    // Kunci Asrama kayak desktop: non-Creator gak boleh simpan Asrama lain
    const level = admin?.LevelAdmin || admin?.levelAdmin || "";
    const asramaAdmin = admin?.AsramaAdmin || admin?.asramaAdmin || "";
    if (level !== "Creator" && asramaAdmin !== "Persahabatan") {
      setMsg("Hanya petugas Persahabatan yang boleh simpan Laundry.");
      return;
    }

    const noTas2 = noTas.padStart(2, "0");
    // TVP urut alfabetis NamaMI — JANGAN di-sort lain, biar NoUrut alfabetis kayak desktop
    const detail = perSiswa
      .filter((x) => x.qty > 0)
      .map((x) => ({
        NamaMI: x.NamaMI,
        JmlPakaianSiswa: x.qty,
        JmlHargaSiswa: x.harga,
      }));

    setSaving(true);
    setMsg("");
    try {
      const res = await fetch("/api/laundry/simpan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          TglTransaksi: tanggal, // YYYY-MM-DD, backend kirim ke SP sebagai TglTransaksiDate + TglTransaksi string
          TingkatMI: tingkat,
          KamarMI: kamar,
          Jumlah: siswaList.length, // Jumlah = anggota kamar, bukan yang laundry
          NoTas: noTas2,
          StatusLaundry: status,
          NamaAdmin: admin?.NamaAdmin || admin?.namaAdmin,
          JumlahPakaian: totalPakaian,
          TotalHargaPakaian: totalHarga,
          detail, // TVP TVP_DetailLaundry (IdMI di-resolve backend dari TBL_MI)
          perJenis: perJenis
            .filter((x) => x.qty > 0)
            .map((x) => ({ JenisPakaian: x.JenisPakaian, Jumlah: x.qty, TotalHarga: x.total })),
        }),
      });
      const j = await res.json();
      if (!res.ok) {
        // Pesan duplikat dari SP: "Data transaksi ini sudah pernah diinput sebelumnya."
        throw new Error(j.message || j.error || "Gagal simpan.");
      }
      setLastNo(j.NoTransaksi || "");
      setMsg(`Tersimpan: ${j.NoTransaksi || ""} — NoUrut mulai ${j.NoUrutAwal ?? ""}`);
      setMatrix({});
    } catch (e: any) {
      setMsg(e.message || "Gagal simpan.");
    } finally {
      setSaving(false);
    }
  }

  const blocked = admin && admin.LevelAdmin !== "Creator" && admin.AsramaAdmin !== "Persahabatan";

  return (
    <div style={{ padding: 16 }}>
      <h1>Pendataan Loundry — Input</h1>
      <p>MI — Persahabatan — NoTransaksi: <b>N / Ldy-PN / {ddmmYY}</b> (global kumulatif, dibuat backend)</p>
      {admin && (
        <p>Petugas: <b>{admin.NamaAdmin || admin.namaAdmin}</b> — {admin.LevelAdmin || admin.levelAdmin} — {admin.AsramaAdmin || admin.asramaAdmin}</p>
      )}
      {blocked && <p style={{ color: "red" }}>Akun ini Asrama-nya bukan Persahabatan, tidak bisa simpan Laundry.</p>}
      {lastNo && <p style={{ color: "green" }}>Terakhir tersimpan: <b>{lastNo}</b></p>}
      {msg && <p>{msg}</p>}

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "end" }}>
        <label>
          Tanggal Transaksi<br />
          <input type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} />
          <span> — {tanggalDisplay}</span>
        </label>
        <label>
          Tingkat MI<br />
          <select value={tingkat} onChange={(e) => setTingkat(e.target.value)}>
            <option value="">Pilih Tingkat</option>
            {["01", "02", "03", "04", "05", "06"].map((t) => (
              <option key={t} value={t}>Kelas {t}</option>
            ))}
          </select>
        </label>
        <label>
          Kamar<br />
          <select value={kamar} onChange={(e) => setKamar(e.target.value)} disabled={!tingkat}>
            <option value="">Pilih Kamar</option>
            {kamarList.map((k) => (
              <option key={k} value={k}>{k}</option>
            ))}
          </select>
        </label>
        <label>
          No Tas<br />
          <input value={noTas} onChange={(e) => setNoTas(e.target.value.replace(/[^0-9]/g, "").slice(0, 2))} placeholder="01" style={{ width: 70 }} />
        </label>
        <label>
          Status<br />
          <select value={status} onChange={(e) => setStatus(e.target.value as any)}>
            <option value="Harian">Harian</option>
            <option value="Seragam">Seragam</option>
          </select>
        </label>
        <button onClick={handleLoad} disabled={loading}>{loading ? "Loading..." : "Load Matriks"}</button>
      </div>

      {siswaList.length > 0 && (
        <>
          <p>Jumlah (anggota kamar): <b>{siswaList.length}</b> — JumlahPakaian (isi matriks): <b>{totalPakaian}</b> — TotalHarga: <b>{totalHarga.toLocaleString("id-ID")}</b></p>
          <div style={{ overflow: "auto", maxHeight: 520, border: "1px solid #ddd" }}>
            <table style={{ borderCollapse: "collapse", minWidth: 800 }}>
              <thead>
                <tr>
                  <th style={{ position: "sticky", top: 0, background: "#f5f5f5", textAlign: "left" }}>Jenis Pakaian / Harga</th>
                  {siswaList.map((s) => (
                    <th key={s.NamaMI} style={{ position: "sticky", top: 0, background: "#f5f5f5", minWidth: 90 }}>{s.NamaMI}</th>
                  ))}
                  <th style={{ position: "sticky", top: 0, background: "#eee" }}>Qty</th>
                  <th style={{ position: "sticky", top: 0, background: "#eee" }}>Total</th>
                </tr>
              </thead>
              <tbody>
                {perJenis.map((p) => (
                  <tr key={p.JenisPakaian}>
                    <td>{p.JenisPakaian} — {p.HargaPakaian.toLocaleString("id-ID")}</td>
                    {siswaList.map((s) => (
                      <td key={s.NamaMI}>
                        <input
                          type="number"
                          min={0}
                          value={matrix[`${p.JenisPakaian}||${s.NamaMI}`] || ""}
                          onChange={(e) => setCell(p.JenisPakaian, s.NamaMI, e.target.value)}
                          placeholder="0"
                          style={{ width: 70 }}
                        />
                      </td>
                    ))}
                    <td><b>{p.qty}</b></td>
                    <td>{p.total.toLocaleString("id-ID")}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td><b>Total per siswa</b></td>
                  {perSiswa.map((s) => (
                    <td key={s.NamaMI}><b>{s.qty}</b> / {s.harga.toLocaleString("id-ID")}</td>
                  ))}
                  <td><b>{totalPakaian}</b></td>
                  <td><b>{totalHarga.toLocaleString("id-ID")}</b></td>
                </tr>
              </tfoot>
            </table>
          </div>
          <div style={{ marginTop: 12 }}>
            <button onClick={handleSimpan} disabled={saving || !!blocked}>
              {saving ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}