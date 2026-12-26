"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { getAdmin } from "@/lib/auth";

const API = process.env.NEXT_PUBLIC_API_URL || "https://api.pelayananasrama.my.id";

type Pakaian = {
  KodePakaian: string;
  JenisPakaian: string;
  HargaPakaian: number;
};

type Siswa = {
  NamaMI: string;
};

const TAS_LIST = ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10"];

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
  const [matrix, setMatrix] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [lastNo, setLastNo] = useState("");
  const matrixRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const a = getAdmin();
    setAdmin(a);
  }, []);

  useEffect(() => {
    if (!tingkat) {
      setKamarList([]);
      setKamar("");
      return;
    }
    fetch(`${API}/api/laundry/kamar?tingkat=${tingkat}`)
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
    if (!TAS_LIST.includes(noTas)) {
      setMsg("No Tas pilih Tas 01 sampai Tas 10.");
      return;
    }
    setLoading(true);
    setMsg("");
    setMatrix({});
    fetch(
      `${API}/api/laundry/load?tingkat=${tingkat}&kamar=${encodeURIComponent(kamar)}&status=${status}&tanggal=${tanggal}`
    )
      .then((r) => r.json())
      .then((j) => {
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
        if (siswa.length === 0) {
          setMsg("Tidak ada siswa di kamar ini.");
        } else {
          // Tunggu card matriks ke-render dulu, baru scroll ke sana
          setTimeout(() => {
            matrixRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
          }, 150);
        }
      })
      .catch(() => setMsg("Gagal load matriks. Cek backend /api/laundry/load."))
      .finally(() => setLoading(false));
  }

  function setCell(jenis: string, nama: string, val: string) {
    const n = val === "" ? 0 : Math.max(0, parseInt(val, 10) || 0);
    setMatrix((prev) => ({ ...prev, [`${jenis}||${nama}`]: n }));
  }

  function handleMatrixKeyDown(e: any, rowIdx: number, colIdx: number) {
    let nextRow = rowIdx;
    let nextCol = colIdx;

    if (e.key === "Enter") {
      const dir = e.shiftKey ? -1 : 1;
      nextRow = rowIdx + dir;

      // Enter di baris paling bawah: pindah ke siswa berikutnya, baris paling atas
      if (nextRow >= pakaianList.length) {
        nextRow = 0;
        nextCol = colIdx + 1;
      }

      // Shift+Enter di baris paling atas: pindah ke siswa sebelumnya, baris paling bawah
      if (nextRow < 0) {
        nextRow = pakaianList.length - 1;
        nextCol = colIdx - 1;
      }
    } else if (e.key === "ArrowDown") {
      nextRow = rowIdx + 1;
    } else if (e.key === "ArrowUp") {
      nextRow = rowIdx - 1;
    } else if (e.key === "ArrowRight") {
      nextCol = colIdx + 1;
    } else if (e.key === "ArrowLeft") {
      nextCol = colIdx - 1;
    } else {
      return;
    }

    // Matikan fungsi bawaan: panah atas bawah tidak lagi ubah angka
    e.preventDefault();

    const next = document.querySelector<HTMLInputElement>(
      `input[data-matrix-row="${nextRow}"][data-matrix-col="${nextCol}"]`
    );

    if (next) {
      next.focus();
      next.select();
    }
  }

  const perJenis = useMemo(() => {
    return pakaianList.map((p) => {
      const qty = siswaList.reduce((s, sw) => s + (matrix[`${p.JenisPakaian}||${sw.NamaMI}`] || 0), 0);
      return { ...p, qty, total: qty * p.HargaPakaian };
    });
  }, [pakaianList, siswaList, matrix]);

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
    const level = admin?.LevelAdmin || admin?.levelAdmin || "";
    const asramaAdmin = admin?.AsramaAdmin || admin?.asramaAdmin || "";
    if (level !== "Creator" && asramaAdmin !== "Persahabatan") {
      setMsg("Hanya petugas Persahabatan yang boleh simpan Laundry.");
      return;
    }

    const noTas2 = noTas.padStart(2, "0");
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
      const res = await fetch(`${API}/api/laundry/simpan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          TglTransaksi: tanggal,
          TingkatMI: `Kelas ${tingkat}`,
          KamarMI: kamar,
          Asrama: "Persahabatan",
          Jumlah: siswaList.length,
          JumlahInput: detail.length,
          NoTas: `Tas ${noTas2}`,
          StatusLaundry: status,
          NamaAdmin: admin?.NamaAdmin || admin?.namaAdmin,
          JumlahPakaian: totalPakaian,
          TotalHargaPakaian: totalHarga,
          detail,
          perJenis: perJenis
            .filter((x) => x.qty > 0)
            .map((x) => ({ JenisPakaian: x.JenisPakaian, Jumlah: x.qty, TotalHarga: x.total })),
        }),
      });
      const j = await res.json();
      if (!res.ok) {
        throw new Error(j.message || j.error || "Gagal simpan.");
      }
      setLastNo(j.NoTransaksi || "");
      setMsg(`Tersimpan: ${j.NoTransaksi || ""} - NoUrut mulai ${j.NoUrutAwal ?? ""}`);
      setMatrix({});
    } catch (e: any) {
      setMsg(e.message || "Gagal simpan.");
    } finally {
      setSaving(false);
    }
  }

  const blocked = admin && admin.LevelAdmin !== "Creator" && admin.AsramaAdmin !== "Persahabatan";
  const isSavedMsg = msg.startsWith("Tersimpan");

  return (
    <div className="min-h-screen bg-slate-100 p-4 md:p-6">
      <div className="mx-auto max-w-7xl space-y-4">
        <div className="rounded-2xl border bg-white p-4 shadow-sm md:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold text-slate-900">Pendataan Loundry - Input</h1>
              <p className="mt-1 text-sm text-slate-600">MI - Persahabatan</p>
            </div>
            <div className="rounded-full bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white">
              NoTransaksi: N / Ldy-PN / {ddmmYY} <span className="font-normal opacity-80">(dibuat backend)</span>
            </div>
          </div>
          {admin && (
            <p className="mt-3 text-sm text-slate-600">
              Petugas: <b className="text-slate-900">{admin.NamaAdmin || admin.namaAdmin}</b> - {admin.LevelAdmin || admin.levelAdmin} - {admin.AsramaAdmin || admin.asramaAdmin}
            </p>
          )}
          {blocked && (
            <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              Akun ini Asrama-nya bukan Persahabatan, tidak bisa simpan Laundry.
            </div>
          )}
          {lastNo && (
            <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
              Terakhir tersimpan: <b>{lastNo}</b>
            </div>
          )}
          {msg && (
            <div className={`mt-3 rounded-lg border px-3 py-2 text-sm ${isSavedMsg ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-amber-200 bg-amber-50 text-amber-800"}`}>
              {msg}
            </div>
          )}
        </div>

        <div className="rounded-2xl border bg-white p-4 shadow-sm md:p-5">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-900 text-sm font-bold text-white">1</span>
            <h2 className="text-base font-bold text-slate-900">Data Nota</h2>
            <span className="text-sm text-slate-500">Isi dulu, baru Load Matriks</span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-5">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-700">Tanggal Transaksi</span>
              <input
                type="date"
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
              <span className="mt-1 block text-xs text-slate-500">Tampil: {tanggalDisplay}</span>
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-700">Tingkat MI</span>
              <select
                value={tingkat}
                onChange={(e) => setTingkat(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              >
                <option value="">Pilih Tingkat</option>
                {["01", "02", "03", "04", "05", "06"].map((t) => (
                  <option key={t} value={t}>Kelas {t}</option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-700">Kamar</span>
              <select
                value={kamar}
                onChange={(e) => setKamar(e.target.value)}
                disabled={!tingkat}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100 focus:border-slate-900 focus:outline-none"
              >
                <option value="">Pilih Kamar</option>
                {kamarList.map((k) => (
                  <option key={k} value={k}>{k}</option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-700">No Tas</span>
              <select
                value={noTas}
                onChange={(e) => setNoTas(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              >
                <option value="">Pilih No Tas</option>
                {TAS_LIST.map((t) => (
                  <option key={t} value={t}>Tas {t}</option>
                ))}
              </select>
              <span className="mt-1 block text-xs text-slate-500">Pilih Tas 01 - Tas 10</span>
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-700">Status</span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              >
                <option value="Harian">Harian</option>
                <option value="Seragam">Seragam</option>
              </select>
            </label>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              onClick={handleLoad}
              disabled={loading}
              className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
            >
              {loading ? "Loading..." : "Load Matriks"}
            </button>
            <span className="text-xs text-slate-500">Tingkat, Kamar, No Tas, dan Status harus terisi dulu.</span>
          </div>
        </div>

        {siswaList.length === 0 && !loading && (
          <div className="rounded-2xl border border-dashed bg-white p-5 text-center text-sm text-slate-500">
            Belum ada matriks. Isi Langkah 1 lalu klik Load Matriks.
          </div>
        )}

        {siswaList.length > 0 && (
          <div ref={matrixRef} className="scroll-mt-4 rounded-2xl border bg-white p-4 shadow-sm md:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-900 text-sm font-bold text-white">2</span>
                <h2 className="text-base font-bold text-slate-900">Isi Matriks</h2>
              </div>
              <p className="text-sm text-slate-600">
                Anggota kamar: <b className="text-slate-900">{siswaList.length}</b> - JumlahPakaian: <b className="text-slate-900">{totalPakaian}</b> - TotalHarga: <b className="text-slate-900">{totalHarga.toLocaleString("id-ID")}</b>
              </p>
            </div>
            <p className="mt-2 text-xs text-slate-500">Baris = Jenis Pakaian. Kolom = Nama siswa. Kosongkan = 0. Enter turun, Tab ke kanan, tombol panah pindah cell.</p>

            <div className="mt-4 overflow-auto rounded-xl border" style={{ maxHeight: 520 }}>
              <table className="w-full border-collapse" style={{ minWidth: 900 }}>
                <thead>
                  <tr>
                    <th className="sticky left-0 top-0 z-10 bg-slate-100 px-3 py-2 text-left text-xs font-bold text-slate-700" style={{ minWidth: 190 }}>
                      Jenis Pakaian / Harga
                    </th>
                    {siswaList.map((s) => (
                      <th key={s.NamaMI} className="sticky top-0 bg-slate-100 px-2 py-2 text-center text-xs font-bold text-slate-700" style={{ minWidth: 90 }}>
                        {s.NamaMI}
                      </th>
                    ))}
                    <th className="sticky top-0 bg-slate-200 px-3 py-2 text-center text-xs font-bold">Qty</th>
                    <th className="sticky top-0 bg-slate-200 px-3 py-2 text-right text-xs font-bold">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {perJenis.map((p, rowIdx) => (
                    <tr key={p.JenisPakaian} className="border-t">
                      <td className="sticky left-0 bg-white px-3 py-2 text-sm font-medium text-slate-800">
                        {p.JenisPakaian}
                        <span className="block text-xs font-normal text-slate-500">{p.HargaPakaian.toLocaleString("id-ID")}</span>
                      </td>
                      {siswaList.map((s, colIdx) => (
                        <td key={s.NamaMI} className="px-1 py-1 text-center">
                          <input
                            type="number"
                            min={0}
                            data-matrix-row={rowIdx}
                            data-matrix-col={colIdx}
                            value={matrix[`${p.JenisPakaian}||${s.NamaMI}`] || ""}
                            onChange={(e) => setCell(p.JenisPakaian, s.NamaMI, e.target.value)}
                             onKeyDown={(e) => handleMatrixKeyDown(e, rowIdx, colIdx)}
                            onFocus={(e) => e.currentTarget.select()}
                            placeholder="0"
                            className="w-full rounded-md border border-slate-300 px-2 py-1.5 text-center text-sm focus:border-slate-900 focus:outline-none"
                          />
                        </td>
                      ))}
                      <td className="px-3 py-2 text-center text-sm font-bold">{p.qty}</td>
                      <td className="px-3 py-2 text-right text-sm">{p.total.toLocaleString("id-ID")}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t bg-slate-50">
                    <td className="px-3 py-2 text-sm font-bold">Total per siswa</td>
                    {perSiswa.map((s) => (
                      <td key={s.NamaMI} className="px-2 py-2 text-center text-sm">
                        <b>{s.qty}</b>
                        <span className="block text-xs text-slate-500">{s.harga.toLocaleString("id-ID")}</span>
                      </td>
                    ))}
                    <td className="px-3 py-2 text-center text-sm font-bold">{totalPakaian}</td>
                    <td className="px-3 py-2 text-right text-sm font-bold">{totalHarga.toLocaleString("id-ID")}</td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-3">
              <div className="text-sm text-slate-700">
                Total: <b className="text-base text-slate-900">{totalPakaian} pakaian</b> - <b className="text-base text-slate-900">Rp {totalHarga.toLocaleString("id-ID")}</b>
              </div>
              <button
                onClick={handleSimpan}
                disabled={saving || !!blocked}
                className="rounded-lg bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
              >
                {saving ? "Menyimpan..." : "Simpan"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}