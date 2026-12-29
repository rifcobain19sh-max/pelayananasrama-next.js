"use client";

import { useEffect, useMemo, useState } from "react";
import { getAdmin } from "@/lib/auth";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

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

type PakaianMaster = {
  JenisPakaian: string;
  HargaPakaian: number;
};

type NotaRow = {
  Jenis: string;
  Harga: number;
  Qty: number;
  Total: number;
};

type CetakData = {
  header: LaundryRow;
  rows: NotaRow[];
};

type LaporanRow = {
  NoUrut: number;
  IdMI: string;
  NamaMI: string;
  KamarMI: string;
  NoTas: string;
  JmlPakaianSiswa: number;
  JmlHargaSiswa: number;
};

type LaporanData = {
  tanggalISO: string;
  tingkat: string;
  status: string;
  rows: LaporanRow[];
};

type RekapRow = {
  tingkat: string;
  tanggalISO: string;
  jmlNota: number;
  jmlPakaian: number;
  jmlHarga: number;
};

type RekapData = {
  dariISO: string;
  sampaiISO: string;
  tingkat: string;
  status: string;
  rows: RekapRow[];
};

type CeklisRow = {
  NoTransaksi: string;
  KamarMI: string;
  NoTas: string;
  JumlahPakaian: number;
  TotalHargaPakaian: number;
};

type CeklisData = {
  tanggalISO: string;
  tingkat: string;
  status: string;
  rows: CeklisRow[];
};

function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function fmtTanggal(val: string) {
  if (!val) return "-";
  if (val.includes("/")) return val.split(" ")[0];
  const s = val.split("T")[0].split(" ")[0];
  const [y, m, d] = s.split("-");
  if (!y || !m || !d) return val;
  return `${d}/${m}/${y}`;
}

function fmtTanggalPanjang(val: string) {
  const s = (val || "").split("T")[0].split(" ")[0];
  const [y, m, d] = s.split("-");
  if (!y || !m || !d) return val || "-";
  const bulan = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  return `${parseInt(d, 10)} ${bulan[parseInt(m, 10) - 1] || m} ${y}`;
}

function fmtRupiah(val: string | number) {
  const n = Number(val || 0);
  return n.toLocaleString("id-ID");
}

function fmtHargaSatuan(val: number) {
  return Number(val || 0).toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// DB desktop simpan "Kelas 01" / "Tas 01", data web lama ada yang "01" saja.
// Helper ini ambil angkanya saja lalu tempel label, jadi tidak dobel.
function fmtTingkat(val: string) {
  const d = String(val || "").replace(/\D/g, "");
  return d ? `Kelas ${d.padStart(2, "0")}` : "-";
}
function fmtNoTas(val: string) {
  const d = String(val || "").replace(/\D/g, "");
  return d ? `Tas ${d.padStart(2, "0")}` : "-";
}

// Aturan cetak nota: Harian 2 lembar sama, Seragam 3 lembar sama
function jumlahLembarNota(status?: string | null) {
  return String(status || "").trim().toLowerCase() === "seragam" ? 3 : 2;
}

// FIX Nama Barang: DB tanpa spasi, contoh pakai spasi dan slash
const NAMA_MAP: Record<string, string> = {
  "BajuKebayaAtasan": "Baju Kebaya/Atasan",
  "RokBawahan": "Rok/Bawahan",
  "JilbabKerudung": "Jilbab/Kerudung",
  "SarungBantalGuling": "Sarung bantal/guling",
  "CD": "Celana Dalam",
  "DalamanJilbab": "Daleman Jilbab",
};
function fmtNamaBarang(nama: string) {
  if (NAMA_MAP[nama]) return NAMA_MAP[nama];
  return nama.replace(/([a-z])([A-Z])/g, "$1 $2");
}

// Ket persis contoh: Rijal 1-15, Nisa 16-29, Umum 30-54, tanpa garis tengah
function getKetGroup(idx: number, total: number) {
  if (idx === 0) return { label: "R\ni\nj\na\nl", rowSpan: Math.min(15, total) };
  if (idx === 15) return { label: "N\ni\ns\na", rowSpan: Math.min(14, total - 15) };
  if (idx === 29) return { label: "U\nm\nu\nm", rowSpan: Math.min(25, total - 29) };
  return null;
}

function NotaLaundry({ data }: { data: CetakData }) {
  const h = data.header;
  const rows = data.rows;
  const totalQty = rows.reduce((s, x) => s + x.Qty, 0);
  const totalRp = rows.reduce((s, x) => s + x.Total, 0);
    const noTas = fmtNoTas(h.NoTas);

  return (
    <div
      className="nota"
      style={{
        width: "105mm",
        height: "295mm",
        padding: "3mm 3mm 1mm 3mm",
        fontFamily: "'Times New Roman', Times, serif",
        color: "#000",
        background: "#fff",
        flexShrink: 0,
        boxSizing: "border-box",
        overflow: "hidden",
      }}
    >
      {/* FIX Logo: emblem kecil kiri + teks MA'HAD tengah, seperti contoh */}
      <div style={{ display: "flex", alignItems: "center", gap: "3mm" }}>
        <img src="/logo-mahad.png" alt="Logo Mahad" style={{ width: "12mm", height: "12mm", objectFit: "contain", flexShrink: 0, display: "block" }} />
        <div style={{ flex: 1, textAlign: "center" }}>
          <div style={{ fontSize: "13pt", fontWeight: "bold", letterSpacing: "0.5px", lineHeight: 1.1 }}>MA&apos;HAD AL-ZAYTUN</div>
          <div style={{ fontSize: "11pt", fontWeight: "bold", letterSpacing: "1px", lineHeight: 1.2 }}>NOTA LAUNDRY</div>
        </div>
        <div style={{ width: "12mm", flexShrink: 0 }} />
      </div>
      <div style={{ borderTop: "1.5px solid #000", marginTop: "1.5mm" }} />

      {/* FIX Meta: hijau titik dua kiri rapat, merah label kanan geser kanan, oranye data kanan rapat ke label */}
      <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed", fontSize: "8.5pt", lineHeight: 1.35, marginTop: "1.5mm" }}>
        <colgroup>
          <col style={{ width: "23mm" }} />
          <col style={{ width: "2.5mm" }} />
          <col style={{ width: "29mm" }} />
          <col style={{ width: "23mm" }} />
          <col style={{ width: "2.5mm" }} />
          <col />
        </colgroup>
        <tbody>
          <tr style={{ borderBottom: "0.5px solid #000" }}>
            <td style={{ padding: "0.5mm 0", whiteSpace: "nowrap" }}>Kamar</td>
            <td>:</td>
            <td style={{ whiteSpace: "nowrap" }}>{h.KamarMI} Persahabatan</td>
            <td colSpan={3} style={{ paddingLeft: "4mm", textAlign: "left", whiteSpace: "nowrap" }}>ID&nbsp;&nbsp;:&nbsp;{h.NoTransaksi}</td>
          </tr>
          <tr style={{ borderBottom: "0.5px solid #000" }}>
            <td style={{ padding: "0.5mm 0", whiteSpace: "nowrap" }}>Jumlah</td>
            <td>:</td>
            <td style={{ whiteSpace: "nowrap" }}>{h.Jumlah} Siswa</td>
            <td style={{ paddingLeft: "4mm", whiteSpace: "nowrap" }}>Level</td>
            <td>:</td>
            <td style={{ textAlign: "left", whiteSpace: "nowrap" }}>{fmtTingkat(h.TingkatMI)}</td>
          </tr>
          <tr style={{ borderBottom: "0.5px solid #000" }}>
            <td style={{ padding: "0.5mm 0", whiteSpace: "nowrap" }}>Tanggal</td>
            <td>:</td>
            <td style={{ whiteSpace: "nowrap" }}>{fmtTanggalPanjang(h.TglTransaksiDate || h.TglTransaksi)}</td>
            <td style={{ paddingLeft: "4mm", whiteSpace: "nowrap" }}>No. Tas</td>
            <td>:</td>
            <td style={{ textAlign: "left", whiteSpace: "nowrap" }}>{noTas}</td>
          </tr>
          <tr style={{ borderBottom: "0.5px solid #000" }}>
            <td style={{ padding: "0.5mm 0", whiteSpace: "nowrap" }}>Tanggal Terima</td>
            <td>:</td>
            <td></td>
            <td style={{ paddingLeft: "4mm", whiteSpace: "nowrap" }}>Tanggal Selesai</td>
            <td>:</td>
            <td style={{ textAlign: "left", whiteSpace: "nowrap" }}>{h.StatusLaundry || "Harian"}</td>
          </tr>
        </tbody>
      </table>

      {/* FIX Tabel: lebar kolom sesuai contoh, header nowrap biar tidak jadi 2 baris */}
      <table style={{ width: "100%", borderCollapse: "collapse", marginTop: "2mm", fontSize: "8pt", lineHeight: 1.1 }}>
        <thead>
          <tr>
            <th style={{ border: "0.7px solid #000", padding: "0.5px 1px", width: "8mm", textAlign: "center", whiteSpace: "nowrap" }}>Ket</th>
            <th style={{ border: "0.7px solid #000", padding: "0.5px 1px", width: "6mm", textAlign: "center" }}>No</th>
            <th style={{ border: "0.7px solid #000", padding: "0.5px 1px", textAlign: "center", whiteSpace: "nowrap" }}>Nama Barang</th>
            <th style={{ border: "0.7px solid #000", padding: "0.5px 1px", width: "14mm", textAlign: "center", whiteSpace: "nowrap" }}>Jumlah Barang</th>
            <th style={{ border: "0.7px solid #000", padding: "0.5px 1px", width: "17mm", textAlign: "center", whiteSpace: "nowrap" }}>Harga Satuan</th>
            <th style={{ border: "0.7px solid #000", padding: "0.5px 1px", width: "17mm", textAlign: "center", whiteSpace: "nowrap" }}>Jumlah (Rp)</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, idx) => {
            const ket = getKetGroup(idx, rows.length);
            return (
              <tr key={`${r.Jenis}-${idx}`}>
                {ket && (
                  <td
                    rowSpan={ket.rowSpan}
                    style={{
                      border: "0.7px solid #000",
                      borderBottom: idx === 29 ? "0.7px solid #000" : "1.5px solid #000",
                      padding: "1px",
                      textAlign: "center",
                      verticalAlign: "middle",
                      whiteSpace: "pre-line",
                      lineHeight: 1.5,
                      fontSize: "9pt",
                    }}
                  >
                    {ket.label}
                  </td>
                )}
                <td style={{ border: "0.7px solid #000", padding: "0.5px 1px", textAlign: "center" }}>{idx + 1}</td>
                <td style={{ border: "0.7px solid #000", padding: "0.5px 2px" }}>{fmtNamaBarang(r.Jenis)}</td>
                <td style={{ border: "0.7px solid #000", padding: "0.5px 1px", textAlign: "center" }}>{r.Qty > 0 ? r.Qty : ""}</td>
                <td style={{ border: "0.7px solid #000", padding: "0.5px 1px", textAlign: "right" }}>{fmtHargaSatuan(r.Harga)}</td>
                <td style={{ border: "0.7px solid #000", padding: "0.5px 1px", textAlign: "right" }}>{r.Total > 0 ? String(r.Total) : ""}</td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={3} style={{ border: "0.7px solid #000", padding: "1px", textAlign: "center", fontWeight: "bold", fontSize: "9pt" }}>Jumlah</td>
            <td style={{ border: "0.7px solid #000", padding: "1px", textAlign: "center", fontWeight: "bold", fontSize: "9pt" }}>{totalQty}</td>
            <td colSpan={2} style={{ border: "0.7px solid #000", padding: "1px 2mm 1px 1px", textAlign: "right", fontWeight: "bold", fontSize: "9pt" }}>Rp&nbsp;&nbsp;{totalRp.toLocaleString("id-ID")},-</td>
          </tr>
        </tfoot>
      </table>

      <div style={{ display: "flex", justifyContent: "space-between", marginTop: "1.5mm", gap: "4mm" }}>
        <table style={{ borderCollapse: "collapse", fontSize: "8.5pt", width: "48mm", lineHeight: 1.1 }}>
          <tbody>
            <tr>
              <td style={{ border: "0.7px solid #000", padding: "1px 3px", width: "18mm" }}>No.Nota</td>
              <td style={{ border: "0.7px solid #000", padding: "1px 3px" }}>&nbsp;</td>
            </tr>
            <tr>
              <td style={{ border: "0.7px solid #000", padding: "1px 3px" }}>Kode</td>
              <td style={{ border: "0.7px solid #000", padding: "1px 3px" }}>&nbsp;</td>
            </tr>
            <tr>
              <td style={{ border: "0.7px solid #000", padding: "1px 3px" }}>NAG</td>
              <td style={{ border: "0.7px solid #000", padding: "1px 3px" }}>&nbsp;</td>
            </tr>
          </tbody>
        </table>
        <div style={{ textAlign: "center", fontSize: "8.5pt", paddingTop: "1mm" }}>Hormat Kami</div>
      </div>

       <div style={{ marginTop: "1mm", fontSize: "7.5pt", lineHeight: 1.3 }}>
        <div>Perhatian :</div>
        <div style={{ fontStyle: "italic" }}>
          Dalam jangka waktu 3 bulan laundrynya tidak diambil maka bila terjadi kerusakan ataupun kehilangan bukan tanggung jawab kami.
        </div>
      </div>

      {/* FIX Petugas: ada di contoh, kemarin hilang */}
      <div style={{ marginTop: "1.5mm", fontSize: "7.5pt", fontStyle: "italic", color: "#555" }}>Petugas : {h.NamaAdmin}</div>
    </div>
  );
}

function LaporanDetailLaundry({ data }: { data: LaporanData }) {
  const totalPakaian = data.rows.reduce((s, x) => s + Number(x.JmlPakaianSiswa || 0), 0);
  const totalHarga = data.rows.reduce((s, x) => s + Number(x.JmlHargaSiswa || 0), 0);
  const tanggalPanjang = fmtTanggalPanjang(data.tanggalISO);

  const th = { border: "0.7px solid #000", padding: "1.2mm 1mm", textAlign: "center", fontWeight: "bold" } as const;
  const td = { border: "0.7px solid #000", padding: "1.1mm 1.5mm", verticalAlign: "top" } as const;
  const tdCenter = { ...td, textAlign: "center" } as const;

  return (
    <div
      style={{
        width: "210mm",
        minHeight: "297mm",
        padding: "10mm 10mm 12mm 10mm",
        fontFamily: "'Times New Roman', Times, serif",
        color: "#000",
        background: "#fff",
        boxSizing: "border-box",
      }}
    >
      <div style={{ textAlign: "center", fontSize: "16pt", lineHeight: 1.2 }}>بسم الله الرحمن الرحيم</div>
      <div style={{ textAlign: "center", fontWeight: "bold", fontSize: "13pt", lineHeight: 1.25, marginTop: "1mm" }}>
        MANAJEMEN ASRAMA 130 PERSAHABATAN
      </div>
      <div style={{ textAlign: "center", fontWeight: "bold", fontSize: "13pt", lineHeight: 1.25 }}>
        DETAIL LAUNDRY SISWA
      </div>

      <table style={{ borderCollapse: "collapse", marginTop: "6mm", fontSize: "11pt", lineHeight: 1.35 }}>
        <tbody>
          <tr>
            <td style={{ width: "38mm", padding: 0 }}>Tanggal Transaksi</td>
            <td style={{ width: "4mm", padding: 0 }}>:</td>
            <td style={{ padding: 0 }}>{tanggalPanjang}</td>
          </tr>
          <tr>
            <td style={{ width: "38mm", padding: 0 }}>Tingkat</td>
            <td style={{ width: "4mm", padding: 0 }}>:</td>
            <td style={{ padding: 0 }}>{fmtTingkat(data.tingkat)}</td>
          </tr>
        </tbody>
      </table>
      <div style={{ fontSize: "11pt", lineHeight: 1.35 }}>{data.status}</div>

      <table style={{ width: "100%", borderCollapse: "collapse", marginTop: "2mm", fontSize: "10.5pt", lineHeight: 1.25 }}>
        <colgroup>
          <col style={{ width: "10mm" }} />
          <col style={{ width: "25mm" }} />
          <col style={{ width: "58mm" }} />
          <col style={{ width: "16mm" }} />
          <col style={{ width: "16mm" }} />
          <col style={{ width: "20mm" }} />
          <col style={{ width: "25mm" }} />
          <col style={{ width: "20mm" }} />
        </colgroup>
        <thead>
          <tr>
            <th style={th}>No.</th>
            <th style={th}>No. Induk</th>
            <th style={th}>Nama</th>
            <th style={th}>Kamar</th>
            <th style={th}>No. Tas</th>
            <th style={th}>Jumlah Pakaian</th>
            <th style={th}>Jumlah Harga</th>
            <th style={th}>Keterangan</th>
          </tr>
        </thead>
        <tbody>
          {data.rows.map((r) => (
            <tr key={`${r.NoUrut}-${r.IdMI}`}>
              <td style={tdCenter}>{r.NoUrut}</td>
              <td style={tdCenter}>{r.IdMI}</td>
              <td style={td}>{r.NamaMI}</td>
              <td style={tdCenter}>{r.KamarMI}</td>
              <td style={tdCenter}>{fmtNoTas(r.NoTas)}</td>
              <td style={tdCenter}>{r.JmlPakaianSiswa}</td>
              <td style={td}>Rp {fmtRupiah(r.JmlHargaSiswa)},-</td>
              <td style={td}></td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "2mm" }}>
        <div
          style={{
            width: "62mm",
            borderTop: "0.5px solid #999",
            borderBottom: "0.5px solid #999",
            padding: "1.5mm 0",
            fontSize: "11pt",
            lineHeight: 1.5,
          }}
        >
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <tbody>
              <tr>
                <td>Total Pakaian</td>
                <td style={{ width: "4mm" }}>:</td>
                <td>{totalPakaian}</td>
              </tr>
              <tr>
                <td>Total Harga</td>
                <td style={{ width: "4mm" }}>:</td>
                <td>Rp {fmtRupiah(totalHarga)},-</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginTop: "10mm",
          fontSize: "11pt",
          lineHeight: 1.4,
          pageBreakInside: "avoid",
        }}
      >
        <div style={{ width: "85mm" }}>
          <div>Al-Zaytun, {tanggalPanjang}</div>
          <div>Mudabbir Persahabatan</div>
          <div style={{ height: "18mm" }} />
          <div>Khairul Amri Pratama, S.Pd.</div>
        </div>
        <div style={{ width: "85mm" }}>
          <div>&nbsp;</div>
          <div>Penjab Laundry Persahabatan</div>
          <div style={{ height: "18mm" }} />
          <div>Anisa Isnaeni Sofariyah</div>
        </div>
      </div>
    </div>
  );
}
function LaporanRekapLaundry({ data }: { data: RekapData }) {
  const th = { border: "0.7px solid #000", padding: "1.5mm 1mm", textAlign: "center", fontWeight: "bold" } as const;
  const td = { border: "0.7px solid #000", padding: "1.5mm 1mm", textAlign: "center", verticalAlign: "middle" } as const;

  return (
    <div
      style={{
        width: "210mm",
        minHeight: "147mm",
        padding: "8mm 8mm 8mm 8mm",
        fontFamily: "Arial, Helvetica, sans-serif",
        color: "#000",
        background: "#fff",
        boxSizing: "border-box",
      }}
    >
      <div style={{ textAlign: "center", fontSize: "14pt", lineHeight: 1.2 }}>بسم الله الرحمن الرحيم</div>
      <div style={{ textAlign: "center", fontWeight: "bold", fontSize: "12pt", lineHeight: 1.25, marginTop: "1mm" }}>
        MANAJEMEN ASRAMA 130 PERSAHABATAN
      </div>
      <div style={{ textAlign: "center", fontWeight: "bold", fontSize: "11pt", lineHeight: 1.25 }}>
        REKAP LAUNDRY LEVEL
      </div>

      <table style={{ width: "100%", borderCollapse: "collapse", marginTop: "6mm", fontSize: "10pt", lineHeight: 1.3 }}>
        <colgroup>
          <col style={{ width: "32mm" }} />
          <col style={{ width: "46mm" }} />
          <col style={{ width: "32mm" }} />
          <col style={{ width: "40mm" }} />
          <col style={{ width: "44mm" }} />
        </colgroup>
        <thead>
          <tr>
            <th style={th}>Tingkat</th>
            <th style={th}>Tanggal</th>
            <th style={th}>Jumlah Nota</th>
            <th style={th}>Jumlah Pakaian</th>
            <th style={th}>Jumlah Harga</th>
          </tr>
        </thead>
        <tbody>
          {data.rows.map((r) => (
            <tr key={`${r.tingkat}-${r.tanggalISO}`}>
              <td style={td}>{r.tingkat}</td>
              <td style={td}>{fmtTanggalPanjang(r.tanggalISO)}</td>
              <td style={td}>{r.jmlNota}</td>
              <td style={td}>{r.jmlPakaian}</td>
              <td style={td}>Rp. {fmtRupiah(r.jmlHarga)},-</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ marginTop: "12mm", fontSize: "10.5pt", lineHeight: 1.4, pageBreakInside: "avoid" }}>
        <div>Al-Zaytun, {fmtTanggalPanjang(data.sampaiISO)}</div>
        <div>Mudabbir Persahabatan</div>
        <div style={{ height: "14mm" }} />
        <div>Khairul Amri Pratama, S.Pd.</div>
      </div>
    </div>
  );
}

function buatPdfRekap(data: RekapData) {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a5" });

  // Bismillah digambar lewat canvas browser supaya huruf Arabnya tidak rusak di jsPDF
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 180;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.font = "80px serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#000000";
    ctx.fillText("بسم الله الرحمن الرحيم", 600, 95);
    doc.addImage(canvas.toDataURL("image/png"), "PNG", 73, 5, 64, 9.6);
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("MANAJEMEN ASRAMA 130 PERSAHABATAN", 105, 21, { align: "center" });
  doc.setFontSize(12);
  doc.text("REKAP LAUNDRY LEVEL", 105, 27, { align: "center" });

  autoTable(doc, {
    startY: 33,
    margin: { left: 8, right: 8 },
    head: [["Tingkat", "Tanggal", "Jumlah Nota", "Jumlah Pakaian", "Jumlah Harga"]],
    body: data.rows.map((r) => [
      r.tingkat,
      fmtTanggalPanjang(r.tanggalISO),
      String(r.jmlNota),
      String(r.jmlPakaian),
      `Rp. ${fmtRupiah(r.jmlHarga)},-`,
    ]),
    theme: "grid",
    styles: {
      font: "helvetica",
      fontSize: 10,
      halign: "center",
      valign: "middle",
      cellPadding: 2,
      lineColor: [0, 0, 0],
      lineWidth: 0.2,
      textColor: [0, 0, 0],
    },
    headStyles: {
      fillColor: [255, 255, 255],
      textColor: [0, 0, 0],
      fontStyle: "bold",
    },
    columnStyles: {
      0: { cellWidth: 32 },
      1: { cellWidth: 46 },
      2: { cellWidth: 32 },
      3: { cellWidth: 40 },
      4: { cellWidth: 44 },
    },
  });

  let ySig = (doc as any).lastAutoTable.finalY + 14;
  if (ySig > 122) {
    doc.addPage();
    ySig = 20;
  }
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10.5);
  doc.text(`Al-Zaytun, ${fmtTanggalPanjang(data.sampaiISO)}`, 8, ySig);
  doc.text("Mudabbir Persahabatan", 8, ySig + 5);
  doc.text("Khairul Amri Pratama, S.Pd.", 8, ySig + 24);

  const namaFile =
    data.dariISO === data.sampaiISO
      ? `Laporan Rekap Loundry ${data.dariISO}.pdf`
      : `Laporan Rekap Loundry ${data.dariISO} sd ${data.sampaiISO}.pdf`;
  doc.save(namaFile);
}
function buatPdfCeklis(data: CeklisData) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const totalPakaian = data.rows.reduce((s, x) => s + Number(x.JumlahPakaian || 0), 0);
  const totalHarga = data.rows.reduce((s, x) => s + Number(x.TotalHargaPakaian || 0), 0);
  const tanggalPanjang = fmtTanggalPanjang(data.tanggalISO);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(13);
  doc.text("MANAJEMEN ASRAMA 130 PERSAHABATAN", 105, 15, { align: "center" });
  doc.text("CEKLIST PENGEMBALIAN LAUNDRY", 105, 21, { align: "center" });

  doc.setFontSize(11);
  doc.text("Tanggal Laundry", 10, 32);
  doc.text(":", 45, 32);
  doc.text(tanggalPanjang, 48, 32);
  doc.text("Tingkat", 10, 38);
  doc.text(":", 45, 38);
  doc.text(fmtTingkat(data.tingkat), 48, 38);
  doc.text("Jenis", 10, 44);
  doc.text(":", 45, 44);
  doc.text(data.status, 48, 44);

  autoTable(doc, {
    startY: 50,
    margin: { left: 10, right: 10 },
    head: [["No.", "No.Transaksi", "Kamar", "No. Tas", "Pakaian", "Harga", "Pengambil", "Tanggal", "Ceklist"]],
    body: data.rows.map((r, i) => [
      String(i + 1),
      r.NoTransaksi,
      r.KamarMI,
      fmtNoTas(r.NoTas),
      String(r.JumlahPakaian),
      `Rp ${fmtRupiah(r.TotalHargaPakaian)}`,
      "",
      "",
      "",
    ]),
    theme: "grid",
    styles: {
      font: "helvetica",
      fontSize: 10,
      halign: "center",
      valign: "middle",
      minCellHeight: 9.5,
      cellPadding: { top: 2.2, bottom: 2.2, left: 1.5, right: 1.5 },
      lineColor: [0, 0, 0],
      lineWidth: 0.2,
      textColor: [0, 0, 0],
    },
    headStyles: {
      fillColor: [255, 255, 255],
      textColor: [0, 0, 0],
      fontStyle: "normal",
    },
    columnStyles: {
      0: { cellWidth: 10 },
      1: { cellWidth: 42 },
      2: { cellWidth: 16 },
      3: { cellWidth: 16 },
      4: { cellWidth: 18 },
      5: { cellWidth: 24 },
      6: { cellWidth: 28 },
      7: { cellWidth: 24 },
      8: { cellWidth: 12 },
    },
    didDrawCell: (cellData: any) => {
      if (cellData.section !== "body") return;
      const kolom = cellData.column.index;
      if (kolom !== 6 && kolom !== 7 && kolom !== 8) return;
      const { x, y, width, height } = cellData.cell;
      doc.setDrawColor(0, 0, 0);
      doc.setLineWidth(0.2);
      if (kolom === 8) {
        doc.rect(x + (width - 7) / 2, y + 1.8, 7, height - 3.6);
      } else {
        doc.rect(x + 1.2, y + 1.8, width - 2.4, height - 3.6);
      }
    },
  });

  const finalY = (doc as any).lastAutoTable.finalY;

  doc.setLineDashPattern([1.2, 1.2], 0);
  doc.setLineWidth(0.2);
  doc.line(128, finalY + 4, 200, finalY + 4);
  doc.line(128, finalY + 20, 200, finalY + 20);
  doc.setLineDashPattern([], 0);

  doc.setFontSize(11);
  doc.text("Total Pakaian", 130, finalY + 10);
  doc.text(":", 158, finalY + 10);
  doc.text(String(totalPakaian), 161, finalY + 10);
  doc.text("Total Harga", 130, finalY + 16);
  doc.text(":", 158, finalY + 16);
  doc.text(`Rp.${fmtRupiah(totalHarga)},-`, 161, finalY + 16);

  let ySig = finalY + 30;
  if (ySig > 245) {
    doc.addPage();
    ySig = 20;
  }
  doc.text(`Al-Zaytun, ${tanggalPanjang.replace(/ /g, "-")}`, 12, ySig);
  doc.text("Mudabbir Persahabatan", 12, ySig + 6);
  doc.text("Khairul Amri Pratama, S.Pd.", 12, ySig + 28);
  doc.text("Penjab Laundry Persahabatan", 140, ySig + 6);
  doc.text("Annisa Isnaeni Sofariyah", 140, ySig + 28);

  doc.save(`Laporan Ceklis Pengembalian Loundry ${data.tanggalISO}.pdf`);
}
export default function DaftarPendataanLaundry() {
  const [admin, setAdmin] = useState<any>(null);
  const [dari, setDari] = useState(todayISO());
  const [sampai, setSampai] = useState(todayISO());
  const [tingkat, setTingkat] = useState("");
  const [kamarList, setKamarList] = useState<string[]>([]);
  const [kamar, setKamar] = useState("");
  const [status, setStatus] = useState("");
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

  const [checked, setChecked] = useState<string[]>([]);
  const [cetakList, setCetakList] = useState<CetakData[]>([]);
  const [cetakLabel, setCetakLabel] = useState("");
  const [cetakLoading, setCetakLoading] = useState(false);
  const [laporanData, setLaporanData] = useState<LaporanData | null>(null);
  const [laporanLoading, setLaporanLoading] = useState(false);
  const [rekapData, setRekapData] = useState<RekapData | null>(null);
   const [rekapLoading, setRekapLoading] = useState(false);
  const [ceklisData, setCeklisData] = useState<CeklisData | null>(null);
  const [ceklisLoading, setCeklisLoading] = useState(false);
  useEffect(() => {
    setAdmin(getAdmin());
  }, []);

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
      setChecked([]);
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

  const allChecked = list.length > 0 && list.every((r) => checked.includes(r.NoTransaksi));

  function toggleCheck(no: string) {
    setChecked((prev) => (prev.includes(no) ? prev.filter((x) => x !== no) : [...prev, no]));
  }

  function toggleCheckAll() {
    setChecked(allChecked ? [] : list.map((r) => r.NoTransaksi));
  }

  function printSetelahLogoSiap() {
    let sudahPrint = false;
    const doPrint = () => {
      if (!sudahPrint) {
        sudahPrint = true;
        setTimeout(() => window.print(), 150);
      }
    };
    const preload = new Image();
    preload.src = "/logo-mahad.png";
    preload.onload = doPrint;
    preload.onerror = doPrint;
    setTimeout(doPrint, 900);
  }

  async function loadCetakData(no: string): Promise<CetakData> {
    const res = await fetch(`${API}/api/laundry/detail?noTransaksi=${encodeURIComponent(no)}`);
    const j = await res.json();
    if (!res.ok) throw new Error(j.message || "Gagal load detail untuk cetak.");
    const d: DetailData = j.data || j;
    const h = d.header;
    const tglISO = (h.TglTransaksiDate || h.TglTransaksi || "").split("T")[0].split(" ")[0];
    const loadRes = await fetch(
      `${API}/api/laundry/load?tingkat=${String(h.TingkatMI || "").replace(/\D/g, "").padStart(2, "0")}&kamar=${encodeURIComponent(h.KamarMI)}&status=${h.StatusLaundry || "Harian"}&tanggal=${tglISO}`
    );
    const lj = await loadRes.json();
    const pakaian: PakaianMaster[] = (lj.pakaian || []).map((x: any) => ({
      JenisPakaian: x.JenisPakaian,
      HargaPakaian: Number(x.HargaPakaian || 0),
    }));
    const qtyMap = new Map((d.perJenis || []).map((x) => [x.JenisPakaian, Number(x.Jumlah || 0)]));
    let rows: NotaRow[] = pakaian.map((p) => {
      const qty = qtyMap.get(p.JenisPakaian) || 0;
      return { Jenis: p.JenisPakaian, Harga: p.HargaPakaian, Qty: qty, Total: qty * p.HargaPakaian };
    });
    if (rows.length === 0) {
      rows = (d.perJenis || []).map((x) => ({
        Jenis: x.JenisPakaian,
        Harga: Number(x.Jumlah || 0) > 0 ? Number(x.TotalHarga || 0) / Number(x.Jumlah || 1) : 0,
        Qty: Number(x.Jumlah || 0),
        Total: Number(x.TotalHarga || 0),
      }));
    }
    return { header: h, rows };
  }

  async function handleCetak(no: string) {
    setCetakLoading(true);
    setMsg("");
    try {
      const data = await loadCetakData(no);
      setCetakList([data]);
      setCetakLabel(no);
      setLaporanData(null);
      setRekapData(null);
      printSetelahLogoSiap();
    } catch (e: any) {
      setMsg(e.message || "Gagal cetak.");
    } finally {
      setCetakLoading(false);
    }
  }

  async function handleCetakChecked() {
    if (checked.length === 0) {
      setMsg("Ceklis dulu nota yang mau dicetak.");
      return;
    }
    setCetakLoading(true);
    setMsg("");
    try {
      const urut = list.filter((r) => checked.includes(r.NoTransaksi)).map((r) => r.NoTransaksi);
      const hasil: CetakData[] = [];
      for (const no of urut) {
        hasil.push(await loadCetakData(no));
      }
      setCetakList(hasil);
      setCetakLabel(`${hasil.length} nota terceklist`);
      setLaporanData(null);
      setRekapData(null);
      printSetelahLogoSiap();
    } catch (e: any) {
      setMsg(e.message || "Gagal cetak nota terceklist.");
    } finally {
      setCetakLoading(false);
    }
  }
  async function handleLaporanDetail() {
    if (!tingkat || !status) {
      setMsg("Laporan Detail wajib pilih Tingkat dan Status dulu.");
      return;
    }
    if (dari !== sampai) {
      setMsg("Laporan Detail satu tanggal saja, samakan Dari dan Sampai.");
      return;
    }
    setLaporanLoading(true);
    setMsg("");
    try {
      const pageSizeLaporan = 100;
      let pageLaporan = 1;
      let totalNota = 0;
      const notaList: LaundryRow[] = [];

      do {
        const qs = new URLSearchParams({
          asrama: "Persahabatan",
          tingkat,
          kamar: "",
          status,
          dari,
          sampai: dari,
          search: "",
          page: String(pageLaporan),
          pageSize: String(pageSizeLaporan),
        });
        const res = await fetch(`${API}/api/laundry/daftar?${qs.toString()}`);
        const j = await res.json();
        if (!res.ok) throw new Error(j.message || j.error || "Gagal load daftar untuk laporan.");
        totalNota = Number(j.total || 0);
        const batch: LaundryRow[] = j.data || [];
        if (batch.length === 0) break;
        notaList.push(...batch);
        pageLaporan += 1;
      } while (notaList.length < totalNota);

      const rows: LaporanRow[] = [];
      for (const nota of notaList) {
        const res = await fetch(`${API}/api/laundry/detail?noTransaksi=${encodeURIComponent(nota.NoTransaksi)}`);
        const j = await res.json();
        if (!res.ok) throw new Error(j.message || `Gagal load detail ${nota.NoTransaksi}.`);
        const d: DetailData = j.data || j;
        for (const x of d.detail || []) {
          rows.push({
            NoUrut: Number(x.NoUrut || 0),
            IdMI: x.IdMI,
            NamaMI: x.NamaMI,
            KamarMI: d.header.KamarMI,
            NoTas: d.header.NoTas,
            JmlPakaianSiswa: Number(x.JmlPakaianSiswa || 0),
            JmlHargaSiswa: Number(x.JmlHargaSiswa || 0),
          });
        }
      }

      rows.sort(
        (a, b) =>
          a.NoUrut - b.NoUrut ||
          String(a.KamarMI).localeCompare(String(b.KamarMI)) ||
          String(a.NamaMI).localeCompare(String(b.NamaMI))
      );

      if (rows.length === 0) {
        setMsg("Tidak ada detail laundry untuk tanggal, tingkat, dan status itu.");
        return;
      }

      setCetakList([]);
      setCetakLabel("");
      setRekapData(null);
      setLaporanData({ tanggalISO: dari, tingkat, status, rows });
      setTimeout(() => window.print(), 350);
    } catch (e: any) {
      setMsg(e.message || "Gagal buat Laporan Detail.");
    } finally {
      setLaporanLoading(false);
    }
  }
  async function handleLaporanRekap() {
    if (dari > sampai) {
      setMsg("Tanggal Dari tidak boleh lebih besar dari Sampai.");
      return;
    }
    setRekapLoading(true);
    setMsg("");
    try {
      const pageSizeRekap = 100;
      let pageRekap = 1;
      let totalNota = 0;
      const notaList: LaundryRow[] = [];

      do {
        const qs = new URLSearchParams({
          asrama: "Persahabatan",
          tingkat,
          kamar: "",
          status,
          dari,
          sampai,
          search: "",
          page: String(pageRekap),
          pageSize: String(pageSizeRekap),
        });
        const res = await fetch(`${API}/api/laundry/daftar?${qs.toString()}`);
        const j = await res.json();
        if (!res.ok) throw new Error(j.message || j.error || "Gagal load daftar untuk rekap.");
        totalNota = Number(j.total || 0);
        const batch: LaundryRow[] = j.data || [];
        if (batch.length === 0) break;
        notaList.push(...batch);
        pageRekap += 1;
      } while (notaList.length < totalNota);

      const map = new Map<string, RekapRow>();
      for (const nota of notaList) {
        const tingkatLabel = fmtTingkat(nota.TingkatMI);
        const tanggalISO = (nota.TglTransaksiDate || nota.TglTransaksi || "").split("T")[0].split(" ")[0];
        const key = `${tingkatLabel}|${tanggalISO}`;
        const row = map.get(key) || {
          tingkat: tingkatLabel,
          tanggalISO,
          jmlNota: 0,
          jmlPakaian: 0,
          jmlHarga: 0,
        };
        row.jmlNota += 1;
        row.jmlPakaian += Number(nota.JumlahPakaian || 0);
        row.jmlHarga += Number(nota.TotalHargaPakaian || 0);
        map.set(key, row);
      }

      const rows = [...map.values()].sort(
        (a, b) => a.tanggalISO.localeCompare(b.tanggalISO) || a.tingkat.localeCompare(b.tingkat)
      );

      if (rows.length === 0) {
        setMsg("Tidak ada data rekap untuk filter itu.");
        return;
      }

      const dataRekap: RekapData = { dariISO: dari, sampaiISO: sampai, tingkat, status, rows };
      setCetakList([]);
      setCetakLabel("");
      setLaporanData(null);
      setRekapData(dataRekap);
      buatPdfRekap(dataRekap);
    } catch (e: any) {
      setMsg(e.message || "Gagal buat Laporan Rekap.");
    } finally {
      setRekapLoading(false);
    }
  }
  async function handleLaporanCeklis() {
    if (!tingkat || !status) {
      setMsg("Laporan Cek Pengembalian wajib pilih Tingkat dan Status dulu.");
      return;
    }
    if (dari !== sampai) {
      setMsg("Laporan Cek Pengembalian satu tanggal saja, samakan Dari dan Sampai.");
      return;
    }
    setCeklisLoading(true);
    setMsg("");
    try {
      const pageSizeCeklis = 100;
      let pageCeklis = 1;
      let totalNota = 0;
      const notaList: LaundryRow[] = [];

      do {
        const qs = new URLSearchParams({
          asrama: "Persahabatan",
          tingkat,
          kamar: "",
          status,
          dari,
          sampai: dari,
          search: "",
          page: String(pageCeklis),
          pageSize: String(pageSizeCeklis),
        });
        const res = await fetch(`${API}/api/laundry/daftar?${qs.toString()}`);
        const j = await res.json();
        if (!res.ok) throw new Error(j.message || j.error || "Gagal load daftar untuk cek pengembalian.");
        totalNota = Number(j.total || 0);
        const batch: LaundryRow[] = j.data || [];
        if (batch.length === 0) break;
        notaList.push(...batch);
        pageCeklis += 1;
      } while (notaList.length < totalNota);

      const rows: CeklisRow[] = notaList
        .map((nota) => ({
          NoTransaksi: nota.NoTransaksi,
          KamarMI: nota.KamarMI,
          NoTas: nota.NoTas,
          JumlahPakaian: Number(nota.JumlahPakaian || 0),
          TotalHargaPakaian: Number(nota.TotalHargaPakaian || 0),
        }))
        .sort(
          (a, b) =>
            (parseInt(a.KamarMI, 10) || 0) - (parseInt(b.KamarMI, 10) || 0) ||
            (parseInt(String(a.NoTas).replace(/\D/g, ""), 10) || 0) -
              (parseInt(String(b.NoTas).replace(/\D/g, ""), 10) || 0) ||
            a.NoTransaksi.localeCompare(b.NoTransaksi)
        );

      if (rows.length === 0) {
        setMsg("Tidak ada nota laundry untuk tanggal, tingkat, dan status itu.");
        return;
      }

      const dataCeklis: CeklisData = { tanggalISO: dari, tingkat, status, rows };
      setCetakList([]);
      setCetakLabel("");
      setLaporanData(null);
      setRekapData(null);
      setCeklisData(dataCeklis);
      buatPdfCeklis(dataCeklis);
    } catch (e: any) {
      setMsg(e.message || "Gagal buat Laporan Cek Pengembalian.");
    } finally {
      setCeklisLoading(false);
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
  const allowedDaftar = ["Creator", "Supervisor", "Administrator", "Operator", "Piket"].includes(level);
  const bolehHapus = ["Creator", "Supervisor", "Administrator"].includes(level);
  const totalHalamanCetak = cetakList.reduce((s, d) => s + jumlahLembarNota(d.header.StatusLaundry), 0);
  const totalHalamanChecked = list
    .filter((r) => checked.includes(r.NoTransaksi))
    .reduce((s, r) => s + jumlahLembarNota(r.StatusLaundry), 0);

  if (admin && !allowedDaftar) {
    return (
      <div className="min-h-screen bg-slate-100 p-4 md:p-6">
        <div className="mx-auto max-w-7xl rounded-2xl border bg-white p-5 shadow-sm">
          <h1 className="text-xl font-bold">Daftar Pendataan Loundry</h1>
          <p className="mt-2 text-sm text-slate-600">
            Akun <b>{admin?.NamaAdmin || admin?.namaAdmin}</b> level <b>{level}</b> tidak boleh buka Daftar. Daftar hanya untuk Creator / Supervisor / Administrator / Operator / Piket.
          </p>
        </div>
      </div>
    );
  }

  const inputCls = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none";
  const labelCls = "mb-1 block text-xs font-semibold text-slate-700";

  return (
    <>
      <style>{`
        .print-area { display: none; }
        @page { size: ${rekapData ? "210mm 148mm" : laporanData ? "210mm 297mm" : "105mm 297mm"}; margin: 0; }
        @page nota { size: 105mm 297mm; margin: 0; }
        @page laporan { size: 210mm 297mm; margin: 0; }
        @page rekap { size: 210mm 148mm; margin: 0; }
        @media print {
          html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; }
          body * { visibility: hidden !important; }
          .print-area, .print-area * { visibility: visible !important; }
          .print-area { display: block !important; position: absolute !important; left: 0 !important; top: 0 !important; width: ${rekapData ? "210mm" : laporanData ? "210mm" : "105mm"} !important; }
          .nota-print { page: nota; }
          .laporan-print { page: laporan; }
          .rekap-print { page: rekap; }
          .nota-page { width: 105mm !important; height: 295mm !important; page-break-after: always !important; page-break-inside: avoid !important; break-inside: avoid !important; overflow: hidden !important; }
          .nota-page:last-child { page-break-after: auto !important; }
          .laporan-page { width: 210mm !important; min-height: 297mm !important; overflow: visible !important; }
          .rekap-page { width: 210mm !important; min-height: 147mm !important; overflow: visible !important; }
          .laporan-page thead, .rekap-page thead { display: table-header-group !important; }
          .laporan-page tr, .rekap-page tr { page-break-inside: avoid !important; }
          .no-print { display: none !important; }
        }
      `}</style>

      <div className="no-print min-h-screen bg-slate-100 p-4 md:p-6">
        <div className="mx-auto max-w-7xl space-y-4">
          <div className="rounded-2xl border bg-white p-4 shadow-sm md:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="text-xl font-bold text-slate-900">Daftar Pendataan Loundry</h1>
                <p className="mt-1 text-sm text-slate-600">MI - Persahabatan - filter tanggal default hari ini</p>
              </div>
              <div className="rounded-full bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white">Total: {total} nota</div>
            </div>
            {admin && (
              <p className="mt-3 text-sm text-slate-600">
                Petugas: <b className="text-slate-900">{admin.NamaAdmin || admin.namaAdmin}</b> - {level} - {admin.AsramaAdmin || admin.asramaAdmin}
              </p>
            )}
            {msg && <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">{msg}</div>}
            {cetakList.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-800">
                <span>
                  Nota siap: <b>{cetakLabel}</b> - Kertas Loundry 105 x 297 mm, total {totalHalamanCetak} halaman, Harian 2 lembar sama, Seragam 3 lembar sama, kertas sudah dipotong.
                </span>
                <button onClick={() => window.print()} className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white">Print lagi</button>
                <button onClick={() => { setCetakList([]); setCetakLabel(""); }} className="rounded-md border px-3 py-1.5 text-xs font-semibold">Tutup Cetak</button>
              </div>
            )}
            {laporanData && (
              <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                <span>
                  Laporan Detail siap: <b>{fmtTanggal(laporanData.tanggalISO)}</b> - {fmtTingkat(laporanData.tingkat)} - {laporanData.status} - {laporanData.rows.length} siswa, kertas A4 portrait.
                </span>
                <button onClick={() => window.print()} className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white">Print lagi</button>
                <button onClick={() => setLaporanData(null)} className="rounded-md border px-3 py-1.5 text-xs font-semibold">Tutup Laporan</button>
              </div>
            )}
            {rekapData && (
              <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg border border-violet-200 bg-violet-50 px-3 py-2 text-sm text-violet-800">
                <span>
                  Laporan Rekap siap: <b>{fmtTanggal(rekapData.dariISO)}</b> sampai <b>{fmtTanggal(rekapData.sampaiISO)}</b> - {rekapData.tingkat ? fmtTingkat(rekapData.tingkat) : "Semua Tingkat"} - {rekapData.status || "Semua Status"} - {rekapData.rows.length} baris, kertas A5 landscape.
                </span>
                <button onClick={() => buatPdfRekap(rekapData)} className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white">Download PDF lagi</button>
                <button onClick={() => setRekapData(null)} className="rounded-md border px-3 py-1.5 text-xs font-semibold">Tutup Rekap</button>
              </div>
            )}
            {ceklisData && (
              <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-sm text-orange-800">
                <span>
                  Laporan Cek Pengembalian siap: <b>{fmtTanggal(ceklisData.tanggalISO)}</b> - {fmtTingkat(ceklisData.tingkat)} - {ceklisData.status} - {ceklisData.rows.length} nota, PDF A4 portrait.
                </span>
                <button onClick={() => buatPdfCeklis(ceklisData)} className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white">Download PDF lagi</button>
                <button onClick={() => setCeklisData(null)} className="rounded-md border px-3 py-1.5 text-xs font-semibold">Tutup Ceklis</button>
              </div>
            )}
          </div>

          <div className="rounded-2xl border bg-white p-4 shadow-sm md:p-5">
            <h2 className="text-base font-bold text-slate-900">Filter</h2>
            <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">
              <label className="block">
                <span className={labelCls}>Asrama</span>
                <input value="Persahabatan" disabled className={`${inputCls} bg-slate-100`} />
              </label>
              <label className="block">
                <span className={labelCls}>Tingkat MI</span>
                <select value={tingkat} onChange={(e) => { setTingkat(e.target.value); setKamar(""); }} className={inputCls}>
                  <option value="">Semua Tingkat</option>
                  {["01", "02", "03", "04", "05", "06"].map((t) => (
                    <option key={t} value={t}>Kelas {t}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className={labelCls}>Kamar</span>
                <select value={kamar} onChange={(e) => setKamar(e.target.value)} className={inputCls}>
                  <option value="">Semua Kamar</option>
                  {kamarList.map((k) => (
                    <option key={k} value={k}>{k}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className={labelCls}>Status</span>
                <select value={status} onChange={(e) => setStatus(e.target.value)} className={inputCls}>
                  <option value="">Semua Status</option>
                  <option value="Harian">Harian</option>
                  <option value="Seragam">Seragam</option>
                </select>
              </label>
              <label className="block">
                <span className={labelCls}>Dari</span>
                <input type="date" value={dari} onChange={(e) => setDari(e.target.value)} className={inputCls} />
                <span className="mt-1 block text-xs text-slate-500">Tampil: {fmtTanggal(dari)}</span>
              </label>
              <label className="block">
                <span className={labelCls}>Sampai</span>
                <input type="date" value={sampai} onChange={(e) => setSampai(e.target.value)} className={inputCls} />
                <span className="mt-1 block text-xs text-slate-500">Tampil: {fmtTanggal(sampai)}</span>
              </label>
              <label className="col-span-2 block md:col-span-2">
                <span className={labelCls}>Search Nama / ID / NoTransaksi</span>
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") handleCari(); }}
                  placeholder="NamaMI / IdMI / NoTransaksi"
                  className={inputCls}
                />
              </label>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button onClick={handleCari} disabled={loading} className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
                {loading ? "Loading..." : "Cari"}
              </button>
              <button onClick={handleLaporanDetail} disabled={laporanLoading} className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
                {laporanLoading ? "Menyiapkan Laporan..." : "Laporan Detail"}
              </button>
              <button onClick={handleLaporanRekap} disabled={rekapLoading} className="rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
                {rekapLoading ? "Menyiapkan Rekap..." : "Laporan Rekap"}
              </button>
              <button onClick={handleLaporanCeklis} disabled={ceklisLoading} className="rounded-lg bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
                {ceklisLoading ? "Menyiapkan Ceklis..." : "Cek Pengembalian"}
              </button>
              <span className="text-xs text-slate-500">Detail dan Cek Pengembalian: samakan Dari dan Sampai, wajib Tingkat dan Status. Rekap: boleh rentang, Tingkat dan Status boleh kosong.</span>
            </div>
          </div>

          <div className="rounded-2xl border bg-white p-4 shadow-sm md:p-5">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <button onClick={toggleCheckAll} disabled={list.length === 0} className="rounded-lg border px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50">
                {allChecked ? "Batal Ceklis Semua" : "Ceklis Semua"}
              </button>
              <button onClick={() => setChecked([])} disabled={checked.length === 0} className="rounded-lg border px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50">
                Batal Ceklis
              </button>
              <button onClick={handleCetakChecked} disabled={cetakLoading || checked.length === 0} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
                {cetakLoading ? "Menyiapkan..." : `Print Checked (${checked.length})`}
              </button>
              <span className="text-xs text-slate-500">{checked.length} nota terceklist, hasil print {totalHalamanChecked} halaman.</span>
            </div>
            <div className="overflow-auto rounded-xl border">
              <table className="w-full border-collapse" style={{ minWidth: 1150 }}>
                <thead>
                  <tr className="bg-slate-100">
                    <th className="w-10 px-3 py-2 text-center text-xs font-bold text-slate-700">
                      <input type="checkbox" checked={allChecked} onChange={toggleCheckAll} className="h-4 w-4 cursor-pointer" />
                    </th>
                    <th className="px-3 py-2 text-left text-xs font-bold text-slate-700">NoTransaksi</th>
                    <th className="px-3 py-2 text-left text-xs font-bold text-slate-700">Tanggal</th>
                    <th className="px-3 py-2 text-left text-xs font-bold text-slate-700">Tingkat</th>
                    <th className="px-3 py-2 text-left text-xs font-bold text-slate-700">Kamar</th>
                    <th className="px-3 py-2 text-left text-xs font-bold text-slate-700">NoTas</th>
                    <th className="px-3 py-2 text-left text-xs font-bold text-slate-700">Status</th>
                    <th className="px-3 py-2 text-left text-xs font-bold text-slate-700">Jumlah</th>
                    <th className="px-3 py-2 text-left text-xs font-bold text-slate-700">JumlahPakaian</th>
                    <th className="px-3 py-2 text-right text-xs font-bold text-slate-700">TotalHarga</th>
                    <th className="px-3 py-2 text-left text-xs font-bold text-slate-700">NamaAdmin</th>
                    <th className="bg-slate-100 px-3 py-2 text-left text-xs font-bold text-slate-700 md:sticky md:right-0 md:z-20 md:shadow-[-8px_0_12px_-8px_rgba(15,23,42,0.25)]">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((r) => (
                    <tr key={r.NoTransaksi} className={`border-t ${checked.includes(r.NoTransaksi) ? "bg-blue-50" : ""}`}>
                      <td className="px-3 py-2 text-center">
                        <input type="checkbox" checked={checked.includes(r.NoTransaksi)} onChange={() => toggleCheck(r.NoTransaksi)} className="h-4 w-4 cursor-pointer" />
                      </td>
                      <td className="px-3 py-2 text-sm font-medium text-slate-900">{r.NoTransaksi}</td>
                      <td className="px-3 py-2 text-sm">{fmtTanggal(r.TglTransaksiDate || r.TglTransaksi)}</td>
                      <td className="px-3 py-2 text-sm whitespace-nowrap">{fmtTingkat(r.TingkatMI)}</td>
                      <td className="px-3 py-2 text-sm">{r.KamarMI}</td>
                      <td className="px-3 py-2 text-sm whitespace-nowrap">{fmtNoTas(r.NoTas)}</td>
                      <td className="px-3 py-2 text-sm">
                        <span className={`rounded-full px-2 py-1 text-xs font-semibold ${r.StatusLaundry === "Seragam" ? "bg-violet-100 text-violet-800" : "bg-sky-100 text-sky-800"}`}>{r.StatusLaundry || "-"}</span>
                      </td>
                      <td className="px-3 py-2 text-sm">{r.Jumlah}</td>
                      <td className="px-3 py-2 text-sm">{r.JumlahPakaian}</td>
                      <td className="px-3 py-2 text-right text-sm">{fmtRupiah(r.TotalHargaPakaian)}</td>
                      <td className="px-3 py-2 text-sm">{r.NamaAdmin}</td>
                      <td className={`px-3 py-2 whitespace-nowrap md:sticky md:right-0 md:z-[5] md:shadow-[-8px_0_12px_-8px_rgba(15,23,42,0.25)] ${checked.includes(r.NoTransaksi) ? "bg-blue-50" : "bg-white"}`}>
                        <button onClick={() => handleDetail(r.NoTransaksi)} className="rounded-md border px-3 py-1.5 text-xs font-semibold text-slate-700">Detail</button>{" "}
                        <button onClick={() => handleCetak(r.NoTransaksi)} disabled={cetakLoading} className="rounded-md border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 disabled:opacity-50">
                          {cetakLoading ? "Siap..." : "Cetak"}
                        </button>{" "}
                        {bolehHapus && (
                          <button onClick={() => { setHapusNo(r.NoTransaksi); setHapusAlasan(""); }} className="rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700">Hapus</button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {list.length === 0 && !loading && (
                                        <tr><td colSpan={12} className="px-3 py-4 text-center text-sm text-slate-500">Tidak ada data.</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex items-center gap-3">
              <button onClick={() => handlePage(page - 1)} disabled={page <= 1} className="rounded-lg border px-4 py-2 text-sm font-semibold disabled:opacity-50">Prev</button>
              <span className="text-sm text-slate-600">Halaman {page} / {totalPage}</span>
              <button onClick={() => handlePage(page + 1)} disabled={page >= totalPage} className="rounded-lg border px-4 py-2 text-sm font-semibold disabled:opacity-50">Next</button>
            </div>
          </div>

          {detailNo && (
            <div className="rounded-2xl border bg-white p-4 shadow-sm md:p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-base font-bold text-slate-900">Detail: {detailNo}</h2>
                <div className="flex gap-2">
                  <button onClick={() => handleCetak(detailNo)} disabled={cetakLoading} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
                    {cetakLoading ? "Siap..." : "Cetak Nota"}
                  </button>
                  <button onClick={() => { setDetailNo(""); setDetailData(null); }} className="rounded-lg border px-4 py-2 text-sm font-semibold">Tutup</button>
                </div>
              </div>
              {detailLoading && <p className="mt-3 text-sm text-slate-500">Loading detail...</p>}
              {detailData && (
                <>
                  <div className="mt-4 grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
                    <div className="rounded-lg bg-slate-50 px-3 py-2"><span className="block text-xs text-slate-500">Tanggal</span><b>{fmtTanggal(detailData.header.TglTransaksiDate || detailData.header.TglTransaksi)}</b></div>
                                        <div className="rounded-lg bg-slate-50 px-3 py-2"><span className="block text-xs text-slate-500">Tingkat / Kamar / NoTas</span><b>{fmtTingkat(detailData.header.TingkatMI)} / {detailData.header.KamarMI} / {fmtNoTas(detailData.header.NoTas)}</b></div>
                    <div className="rounded-lg bg-slate-50 px-3 py-2"><span className="block text-xs text-slate-500">Status / Jumlah</span><b>{detailData.header.StatusLaundry || "-"} / {detailData.header.Jumlah}</b></div>
                    <div className="rounded-lg bg-slate-50 px-3 py-2"><span className="block text-xs text-slate-500">JumlahPakaian / Total</span><b>{detailData.header.JumlahPakaian} / Rp {fmtRupiah(detailData.header.TotalHargaPakaian)}</b></div>
                  </div>
                  <p className="mt-3 text-sm text-slate-600">Admin: <b className="text-slate-900">{detailData.header.NamaAdmin}</b></p>

                  <h3 className="mt-5 text-sm font-bold text-slate-900">Per Jenis (qty lebih dari 0)</h3>
                  <div className="mt-2 overflow-auto rounded-xl border">
                    <table className="w-full border-collapse" style={{ minWidth: 600 }}>
                      <thead>
                        <tr className="bg-slate-100">
                          <th className="px-3 py-2 text-left text-xs font-bold">JenisPakaian</th>
                          <th className="px-3 py-2 text-center text-xs font-bold">Jumlah</th>
                          <th className="px-3 py-2 text-right text-xs font-bold">Harga Satuan</th>
                          <th className="px-3 py-2 text-right text-xs font-bold">TotalHarga</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(detailData.perJenis || []).filter((x) => x.Jumlah > 0).map((x) => (
                          <tr key={x.JenisPakaian} className="border-t">
                            <td className="px-3 py-2 text-sm">{fmtNamaBarang(x.JenisPakaian)}</td>
                            <td className="px-3 py-2 text-center text-sm">{x.Jumlah}</td>
                            <td className="px-3 py-2 text-right text-sm">{fmtRupiah(x.TotalHarga / Math.max(1, x.Jumlah))}</td>
                            <td className="px-3 py-2 text-right text-sm">{fmtRupiah(x.TotalHarga)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <h3 className="mt-5 text-sm font-bold text-slate-900">Per Siswa (urut NoUrut)</h3>
                  <div className="mt-2 overflow-auto rounded-xl border">
                    <table className="w-full border-collapse" style={{ minWidth: 600 }}>
                      <thead>
                        <tr className="bg-slate-100">
                          <th className="px-3 py-2 text-left text-xs font-bold">NoUrut</th>
                          <th className="px-3 py-2 text-left text-xs font-bold">IdMI</th>
                          <th className="px-3 py-2 text-left text-xs font-bold">NamaMI</th>
                          <th className="px-3 py-2 text-center text-xs font-bold">JmlPakaian</th>
                          <th className="px-3 py-2 text-right text-xs font-bold">JmlHarga</th>
                        </tr>
                      </thead>
                      <tbody>
                        {detailData.detail.map((d) => (
                          <tr key={d.NoUrut} className="border-t">
                            <td className="px-3 py-2 text-sm">{d.NoUrut}</td>
                            <td className="px-3 py-2 text-sm">{d.IdMI}</td>
                            <td className="px-3 py-2 text-sm">{d.NamaMI}</td>
                            <td className="px-3 py-2 text-center text-sm">{d.JmlPakaianSiswa}</td>
                            <td className="px-3 py-2 text-right text-sm">{fmtRupiah(d.JmlHargaSiswa)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="mt-3 text-xs text-slate-500">Catatan: <b>NoUrut</b> di Detail ini adalah NoUrut tersimpan per grup Tingkat + Status + Tanggal, bukan nomor urut 1..N di nota ini, sama kayak desktop.</p>
                </>
              )}
            </div>
          )}

          {hapusNo && (
            <div className="rounded-2xl border border-red-200 bg-white p-4 shadow-sm md:p-5">
              <h2 className="text-base font-bold text-red-700">Hapus: {hapusNo}</h2>
              <p className="mt-2 text-sm text-slate-600">Hapus ini akan hapus header + detail, kurangi rekap, rapihin NoUrut, dan catat log pola web. Tidak bisa di-undo.</p>
              <label className="mt-4 block">
                <span className="mb-1 block text-xs font-semibold text-slate-700">Alasan hapus (wajib, masuk log web)</span>
                <textarea
                  value={hapusAlasan}
                  onChange={(e) => setHapusAlasan(e.target.value)}
                  rows={3}
                  className="w-full max-w-7xl rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-red-500 focus:outline-none"
                  placeholder="Contoh: Salah kamar / salah tanggal / duplikat input"
                />
              </label>
              <div className="mt-3 flex gap-3">
                <button onClick={() => { setHapusNo(""); setHapusAlasan(""); }} className="rounded-lg border px-4 py-2 text-sm font-semibold">Batal</button>
                <button onClick={handleHapus} disabled={hapusSaving} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{hapusSaving ? "Menghapus..." : "Ya, Hapus"}</button>
              </div>
            </div>
          )}
        </div>
      </div>

      {cetakList.length > 0 && (
        <div className="print-area nota-print">
          {cetakList.flatMap((data, i) =>
            Array.from({ length: jumlahLembarNota(data.header.StatusLaundry) }, (_, lembar) => (
              <div key={`${data.header.NoTransaksi}-${i}-${lembar + 1}`} className="nota-page">
                <NotaLaundry data={data} />
              </div>
            ))
          )}
        </div>
      )}

      {laporanData && (
        <div className="print-area laporan-print">
          <div className="laporan-page">
            <LaporanDetailLaundry data={laporanData} />
          </div>
        </div>
      )}

      {rekapData && (
        <div className="print-area rekap-print">
          <div className="rekap-page">
            <LaporanRekapLaundry data={rekapData} />
          </div>
        </div>
      )}
    </>
  );
}