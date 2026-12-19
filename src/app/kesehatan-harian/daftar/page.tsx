'use client';
import { useEffect, useState } from 'react';

const API = 'https://api.pelayananasrama.my.id';

type Row = {
  IdSiswaSakit: number; TglSakitDate: string; NoEntrySiswaSakit: string; NoUrut: number;
  Id: string; Nama: string; Gender: string; Tingkat: string; Kelas: string; Asal: string;
  Kamar: string; Asrama: string; Instansi: string; NoDataSakit: string; JenisSakit: string;
  TglSiswaSakit: string; JamSiswaSakit: string; KetSiswaSakit: string;
  WaliKamar: string; PetugasSiswaSakit: string; HariSakit: number;
  url_foto?: string | null;
};
type DataSakit = { NoDataSakit: string; JenisSakit: string };

const LIST_ASRAMA = ['Persahabatan', 'Al Madani', 'Al Musthafa', 'Al Fajr', 'Al Nur'];
const LIST_TINGKAT = ['Kelas 01', 'Kelas 02', 'Kelas 03', 'Kelas 04', 'Kelas 05', 'Kelas 06', 'Kelas 07', 'Kelas 08', 'Kelas 09', 'Kelas 10', 'Kelas 11', 'Kelas 12'];

function getAdmin() {
  try {
    const raw = localStorage.getItem('admin') || localStorage.getItem('user') || '{}';
    const a = JSON.parse(raw);
    return {
      petugas: a.NamaAdmin || a.namaAdmin || '',
      level: String(a.LevelAdmin || a.levelAdmin || '').toUpperCase(),
      asramaAdmin: a.AsramaAdmin || a.asramaAdmin || '',
    };
  } catch { return { petugas: '', level: '', asramaAdmin: '' }; }
}

function fmtTgl(iso: string) {
  if (!iso) return '-';
  const tanggal = String(iso).slice(0, 10);
  const p = tanggal.split('-');
  if (p.length !== 3) return iso;
  const bulan = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
  const bln = parseInt(p[1], 10);
  if (!bln || bln < 1 || bln > 12) return iso;
  return parseInt(p[2], 10) + ' ' + bulan[bln - 1] + ' ' + p[0];
}
function hariIni() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`; // 2026-12-16
}
function fmtDisplay(iso: string) {
  if (!iso) return '';
  const p = iso.split('-');
  if (p.length !== 3) return iso;
  return `${p[2]}/${p[1]}/${p[0]}`; // 2026-12-16 -> 16/12/2026
}

function InputTanggal({ value, onChange }: { value: string; onChange: (iso: string) => void }) {
  const [teks, setTeks] = useState(fmtDisplay(value));

  useEffect(() => { setTeks(fmtDisplay(value)); }, [value]);

  function handleTeks(v: string) {
    const digits = v.replace(/\D/g, '').slice(0, 8);
    let formatted = digits;
    if (digits.length > 2) formatted = digits.slice(0, 2) + '/' + digits.slice(2);
    if (digits.length > 4) formatted = digits.slice(0, 2) + '/' + digits.slice(2, 4) + '/' + digits.slice(4);
    setTeks(formatted);

    if (digits.length === 8) {
      const dd = digits.slice(0, 2);
      const mm = digits.slice(2, 4);
      const yyyy = digits.slice(4, 8);
      if (Number(dd) >= 1 && Number(dd) <= 31 && Number(mm) >= 1 && Number(mm) <= 12) {
        onChange(`${yyyy}-${mm}-${dd}`);
      }
    }
    if (digits.length === 0) onChange('');
  }

  return (
    <div className="relative">
      <input
        type="text"
        inputMode="numeric"
        placeholder="dd/mm/yyyy"
        value={teks}
        onChange={e => handleTeks(e.target.value)}
        className="w-full border rounded px-3 py-2 pr-10"
      />
      <span className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-base">📅</span>
      <input
        type="date"
        value={value}
        onChange={e => {
          onChange(e.target.value);
          setTeks(fmtDisplay(e.target.value));
        }}
        className="absolute right-0 top-0 h-full w-10 opacity-0 cursor-pointer"
      />
    </div>
  );
}
function fotoSiswa(x: Row) {
  if (x.url_foto) {
    return x.url_foto.startsWith('http')
      ? x.url_foto
      : `${API}/${x.url_foto.replace(/^\/+/, '')}`;
  }
  return `${API}/api/pelanggaran/siswa/${encodeURIComponent(String(x.Id || '').toUpperCase())}/foto`;
}

export default function DaftarKesehatanHarian() {
  const [admin, setAdmin] = useState({ petugas: '', level: '', asramaAdmin: '' });
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);
  const [pesan, setPesan] = useState('');
  const [asrama, setAsrama] = useState('');
  const [tingkat, setTingkat] = useState('');
  const [kelas, setKelas] = useState('');
  const [jenisSakit, setJenisSakit] = useState('');
  const [dari, setDari] = useState(hariIni());
  const [sampai, setSampai] = useState(hariIni());
  const [search, setSearch] = useState('');
  const [listSakit, setListSakit] = useState<DataSakit[]>([]);
  const [detail, setDetail] = useState<Row | null>(null);
  const [hapusTarget, setHapusTarget] = useState<Row | null>(null);

  useEffect(() => {
    const adm = getAdmin();
    setAdmin(adm);
    // Non-Creator dikunci Asrama-nya, samain kayak Daftar Catatan Pelajar
    if (adm.level && adm.level !== 'CREATOR' && adm.asramaAdmin) setAsrama(adm.asramaAdmin);
    loadDataSakit();
  }, []);

  useEffect(() => { loadData(); }, [asrama, tingkat, kelas, jenisSakit, dari, sampai]);

  async function loadDataSakit() {
    try {
      const r = await fetch(`${API}/api/data-sakit`);
      const j = await r.json();
      setListSakit(Array.isArray(j) ? j : []);
    } catch { setListSakit([]); }
  }

  async function loadData(override?: { asrama?: string; tingkat?: string; kelas?: string; jenisSakit?: string; dari?: string; sampai?: string; search?: string }) {
    const fAsrama = override?.asrama ?? asrama;
    const fTingkat = override?.tingkat ?? tingkat;
    const fKelas = override?.kelas ?? kelas;
    const fJenisSakit = override?.jenisSakit ?? jenisSakit;
    const fDari = override?.dari ?? dari;
    const fSampai = override?.sampai ?? sampai;
    const fSearch = override?.search ?? search;
    setLoading(true);
    try {
      const q = new URLSearchParams();
      if (fAsrama) q.set('asrama', fAsrama);
      if (fTingkat) q.set('tingkat', fTingkat);
      if (fKelas.trim()) q.set('kelas', fKelas.trim());
      if (fJenisSakit) q.set('jenisSakit', fJenisSakit);
      if (fDari) q.set('dari', fDari);
      if (fSampai) q.set('sampai', fSampai);
      if (fSearch.trim()) q.set('search', fSearch.trim());
      const r = await fetch(`${API}/api/siswa-sakit/filter?${q.toString()}`);
      const j = await r.json();
      if (!r.ok) { setPesan(j.error || 'Gagal load data'); setRows([]); return; }
      setRows(Array.isArray(j) ? j : []);
      setPesan('');
    } catch { setPesan('Gagal load data, cek koneksi API'); setRows([]); }
    finally { setLoading(false); }
  }

  function cari() { loadData(); }
  function resetFilter() {
    const adm = getAdmin();
    const asramaBaru = adm.level && adm.level !== 'CREATOR' && adm.asramaAdmin ? adm.asramaAdmin : '';
    const tgl = hariIni();
    setAsrama(asramaBaru);
    setTingkat(''); setKelas(''); setJenisSakit(''); setDari(tgl); setSampai(tgl); setSearch('');
    loadData({ asrama: asramaBaru, tingkat: '', kelas: '', jenisSakit: '', dari: tgl, sampai: tgl, search: '' });
  }

  async function hapus() {
    if (!hapusTarget) return;
    const adm = getAdmin();
    if (!adm.petugas) { setPesan('Login tidak ditemukan, silakan login ulang.'); return; }
    try {
      const r = await fetch(`${API}/api/siswa-sakit/${encodeURIComponent(hapusTarget.NoEntrySiswaSakit)}?petugas=${encodeURIComponent(adm.petugas)}`, { method: 'DELETE' });
      const j = await r.json();
      if (!r.ok) { setPesan(j.error || 'Gagal hapus'); return; }
      setPesan(`Berhasil hapus ${hapusTarget.NoEntrySiswaSakit}, tercatat di log.`);
      setHapusTarget(null);
      loadData();
    } catch { setPesan('Gagal hapus, cek koneksi API'); }
  }

async function exportExcel() {
  if (!rows.length) { setPesan('Tidak ada data untuk di-export'); return; }
  try {
    const ExcelJS = (await import('exceljs')).default;
    const { saveAs } = await import('file-saver');
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Kesehatan Harian');
    const now = new Date();
    const waktuCetak = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0') + ':' + String(now.getSeconds()).padStart(2, '0');
    const tglExport = fmtTgl(now.toISOString().slice(0, 10));

    // Kop - samain kayak Suket
    ws.mergeCells('A1:L1');
    ws.getCell('A1').value = 'بسم الله الرحمن الرحيم';
    ws.getCell('A1').alignment = { horizontal: 'center' };
    ws.getCell('A1').font = { size: 12 };
    ws.mergeCells('A2:L2');
    ws.getCell('A2').value = 'YAYASAN PESANTREN INDONESIA - MA\'HAD AL-ZAYTUN';
    ws.getCell('A2').alignment = { horizontal: 'center' };
    ws.getCell('A2').font = { bold: true, size: 14, color: { argb: 'FF006100' } };
    ws.mergeCells('A3:L3');
    ws.getCell('A3').value = `ASRAMA ${(asrama || 'SEMUA').toUpperCase()}`;
    ws.getCell('A3').alignment = { horizontal: 'center' };
    ws.getCell('A3').font = { bold: true, size: 12, color: { argb: 'FF006100' } };
    ws.mergeCells('A4:L4');
    ws.getCell('A4').value = 'Alamat : Blok Sandrem, Kel. Mejarjaya, Kec. Gantar, Indramayu, Indonesia, 45264';
    ws.getCell('A4').alignment = { horizontal: 'center' };
    ws.getCell('A4').font = { size: 10, color: { argb: 'FF006100' } };
    ws.mergeCells('A5:L5');
    ws.getCell('A5').value = 'DAFTAR KESEHATAN HARIAN';
    ws.getCell('A5').alignment = { horizontal: 'center' };
    ws.getCell('A5').font = { bold: true, size: 13, underline: true };
    ws.mergeCells('A6:L6');
       ws.getCell('A6').value = `Filter: Asrama=${asrama || 'Semua'} | Tingkat=${tingkat || 'Semua'} | Kelas=${kelas || 'Semua'} | Jenis=${jenisSakit || 'Semua'} | Tanggal=${fmtDisplay(dari) || '-'} s/d ${fmtDisplay(sampai) || '-'} | Cari=${search || '-'}`;
    ws.getCell('A6').font = { size: 10, italic: true };
    ws.mergeCells('A7:L7');
    ws.getCell('A7').value = `Total: ${rows.length} data | Diexport: ${tglExport} oleh ${admin.petugas || '-'}`;
    ws.getCell('A7').font = { size: 10 };

    const header = ['No Entry', 'Tanggal', 'Nama', 'ID', 'Tingkat', 'Kelas', 'Kamar', 'Asrama', 'Jenis Sakit', 'Hari Ke-', 'Keterangan', 'Petugas'];
    ws.addRow(header);
    const hr = ws.getRow(8);
    hr.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    hr.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF006100' } };
    hr.alignment = { horizontal: 'center', vertical: 'middle' };
    rows.forEach(x => ws.addRow([x.NoEntrySiswaSakit, fmtTgl(x.TglSakitDate), x.Nama, x.Id, x.Tingkat, x.Kelas, x.Kamar, x.Asrama, x.JenisSakit, 'Hari ke-' + x.HariSakit, x.KetSiswaSakit || '', x.PetugasSiswaSakit || '']));
    ws.columns.forEach(c => { c.width = 20; });
    ws.getColumn(3).width = 35; ws.getColumn(11).width = 40;
    ws.eachRow((row) => { row.eachCell((cell) => { cell.border = { top: { style: 'thin' }, bottom: { style: 'thin' }, left: { style: 'thin' }, right: { style: 'thin' } }; }); });

    // Tanda tangan kanan - samain kayak Suket
    const last = ws.rowCount + 2;
    ws.mergeCells(`J${last}:L${last}`);
    ws.getCell(`J${last}`).value = `Al-Zaytun, ${tglExport}`;
    ws.mergeCells(`J${last + 1}:L${last + 1}`);
    ws.getCell(`J${last + 1}`).value = `Petugas UKA ${asrama || ''}`;
    ws.mergeCells(`J${last + 5}:L${last + 5}`);
    ws.getCell(`J${last + 5}`).value = admin.petugas || '-';
    ws.getCell(`J${last + 5}`).font = { bold: true };
    ws.mergeCells(`J${last + 6}:L${last + 6}`);
    ws.getCell(`J${last + 6}`).value = `Waktu Cetak : ${waktuCetak}`;
    ws.getCell(`J${last + 6}`).font = { size: 10, italic: true };

    const buf = await wb.xlsx.writeBuffer();
    saveAs(new Blob([buf]), `Kesehatan-Harian-${new Date().toISOString().slice(0, 10)}.xlsx`);
  } catch { setPesan('Gagal export Excel, cek exceljs / file-saver'); }
}

// Helper di atas exportPDF()
async function getBase64(url: string) {
  const r = await fetch(url);
  const b = await r.blob();
  return new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.readAsDataURL(b);
  });
}

async function exportPDF() {
  if (!rows.length) { setPesan('Tidak ada data untuk di-export'); return; }
  try {
    const { jsPDF } = await import('jspdf');
    const autoTable = (await import('jspdf-autotable')).default;
    const now = new Date();
    const waktuCetak = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0') + ':' + String(now.getSeconds()).padStart(2, '0');
    const tglExport = fmtTgl(now.toISOString().slice(0, 10));

    // INI KUNCINYA: orientation landscape dipaksa dari sini
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth(); // 297mm

    // Kop
    const bismillahImg = await getBase64(`${window.location.origin}/bismillah.png`);
     const imgProps = doc.getImageProperties(bismillahImg);
    const imgW = 28;
    const imgH = (imgProps.height * imgW) / imgProps.width;
    doc.addImage(bismillahImg, 'PNG', (pageWidth - imgW) / 2, 3, imgW, imgH);
    doc.setTextColor(0, 97, 0);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text('YAYASAN PESANTREN INDONESIA', pageWidth / 2, 19, { align: 'center' });
    doc.text("MA'HAD AL-ZAYTUN", pageWidth / 2, 25, { align: 'center' });
    doc.setFontSize(11);
    doc.text(`ASRAMA ${(asrama || 'SEMUA').toUpperCase()}`, pageWidth / 2, 31, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text('Alamat : Blok Sandrem, Kel. Mejarjaya, Kec. Gantar, Indramayu, Indonesia, 45264', pageWidth / 2, 36, { align: 'center' });
    doc.setDrawColor(0, 97, 0);
    doc.setLineWidth(0.6);
    doc.line(10, 38, pageWidth - 10, 38);

    // Judul
    doc.setTextColor(0, 0, 0);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text('DAFTAR KESEHATAN HARIAN', pageWidth / 2, 45, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(`Total : ${rows.length} data | Asrama : ${asrama || 'Semua'} | Tingkat : ${tingkat || 'Semua'} | Jenis : ${jenisSakit || 'Semua'} | Tanggal Export : ${tglExport}`, pageWidth / 2, 50, { align: 'center' });

    // Tabel - cantiknya tetap dipertahankan: header hijau, baris selang-seling
    autoTable(doc, {
      startY: 54,
      head: [['No', 'No Entry', 'Tanggal', 'Nama / ID', 'Tingkat / Kelas', 'Kamar / Asrama', 'Jenis Sakit', 'Hari', 'Keterangan', 'Petugas']],
      body: rows.map((x, i) => [i + 1, x.NoEntrySiswaSakit, fmtTgl(x.TglSakitDate), x.Nama + '\n' + x.Id, x.Tingkat + '\n' + x.Kelas, x.Kamar + '\n' + x.Asrama, x.JenisSakit, 'Hari ke-' + x.HariSakit, x.KetSiswaSakit || '-', x.PetugasSiswaSakit || '']),
      headStyles: { fillColor: [0, 97, 0], textColor: 255, fontSize: 8, fontStyle: 'bold' },
      bodyStyles: { fontSize: 8 },
      alternateRowStyles: { fillColor: [243, 248, 243] },
      margin: { left: 10, right: 10 },
      styles: { cellPadding: 2, valign: 'top' },
    });

    // Tanda tangan kanan
    const finalY = (doc as any).lastAutoTable.finalY + 10;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Al-Zaytun, ${tglExport}`, pageWidth - 10, finalY, { align: 'right' });
    doc.text(`Petugas UKA ${asrama || ''}`, pageWidth - 10, finalY + 5, { align: 'right' });
    doc.setFont('helvetica', 'bold');
    doc.text(admin.petugas || '-', pageWidth - 10, finalY + 22, { align: 'right' });
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9);
    doc.text(`Waktu Cetak : ${waktuCetak}`, pageWidth - 10, finalY + 28, { align: 'right' });

    doc.save(`Kesehatan-Harian-${new Date().toISOString().slice(0, 10)}.pdf`);
  } catch { setPesan('Gagal export PDF, cek jspdf / jspdf-autotable sudah di-install'); }
}

  const asramaTerkunci = admin.level && admin.level !== 'CREATOR' && !!admin.asramaAdmin;

  return (
    <div className="p-4 max-w-7xl mx-auto space-y-4">
      <h1 className="text-xl font-bold">Daftar Kesehatan Harian</h1>
      {pesan && <div className="bg-yellow-100 border border-yellow-400 p-3 rounded text-sm">{pesan}</div>}

      <div className="bg-white rounded shadow p-3 md:p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
        <div>
          <label className="block text-sm font-medium mb-1">Asrama</label>
          <select value={asrama} onChange={e => setAsrama(e.target.value)} disabled={!!asramaTerkunci} className="w-full border rounded px-3 py-2 disabled:bg-gray-100">
            <option value="">Semua Asrama</option>
            {LIST_ASRAMA.map(x => <option key={x} value={x}>{x}</option>)}
          </select>
          {asramaTerkunci && <p className="text-xs text-gray-500 mt-1">Dikunci Asrama {admin.asramaAdmin}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Tingkat</label>
          <select value={tingkat} onChange={e => setTingkat(e.target.value)} className="w-full border rounded px-3 py-2">
            <option value="">Semua Tingkat</option>
            {LIST_TINGKAT.map(x => <option key={x} value={x}>{x}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Kelas</label>
          <input value={kelas} onChange={e => setKelas(e.target.value)} placeholder="misal X.A / 8-B-05" className="w-full border rounded px-3 py-2" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Jenis Sakit</label>
          <select value={jenisSakit} onChange={e => setJenisSakit(e.target.value)} className="w-full border rounded px-3 py-2">
            <option value="">Semua Jenis</option>
            {listSakit.map(x => <option key={x.NoDataSakit} value={x.JenisSakit}>{x.JenisSakit}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Dari Tanggal</label>
          <InputTanggal value={dari} onChange={setDari} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Sampai Tanggal</label>
          <InputTanggal value={sampai} onChange={setSampai} />
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm font-medium mb-1">Cari Nama / ID / No Entry</label>
          <div className="flex flex-col md:flex-row gap-2">
            <input value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => e.key === 'Enter' && cari()} placeholder="Ketik nama / ID / No Entry" className="w-full md:flex-1 min-w-0 border rounded px-3 py-2" />
            <div className="grid grid-cols-2 gap-2 md:flex">
              <button onClick={cari} className="bg-blue-600 text-white px-4 py-2 rounded">Cari</button>
              <button onClick={resetFilter} className="bg-gray-200 px-4 py-2 rounded">Reset</button>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button onClick={exportExcel} className="bg-green-700 text-white px-4 py-2 rounded text-sm">Export Excel</button>
        <button onClick={exportPDF} className="bg-red-700 text-white px-4 py-2 rounded text-sm">Export PDF</button>
        <span className="text-sm w-full md:w-auto">Total: {rows.length} data</span>
      </div>

      <div className="bg-white rounded shadow overflow-x-auto overflow-y-auto overscroll-x-contain" style={{ maxHeight: '70vh' }}>
        <table className="w-full text-sm border-collapse" style={{ minWidth: 1370 }}>
          <thead className="bg-green-800 text-white">
            <tr>
              <th className="px-3 py-2 text-left whitespace-nowrap sticky top-0 z-10 bg-green-800" style={{ minWidth: 180 }}>No Entry</th>
              <th className="px-3 py-2 text-left whitespace-nowrap sticky top-0 z-10 bg-green-800" style={{ minWidth: 130 }}>Tanggal</th>
              <th className="px-3 py-2 text-left whitespace-nowrap sticky top-0 z-10 bg-green-800" style={{ minWidth: 250 }}>Nama / ID</th>
              <th className="px-3 py-2 text-left whitespace-nowrap sticky top-0 z-10 bg-green-800" style={{ minWidth: 120 }}>Tingkat / Kelas</th>
              <th className="px-3 py-2 text-left whitespace-nowrap sticky top-0 z-10 bg-green-800" style={{ minWidth: 130 }}>Kamar / Asrama</th>
              <th className="px-3 py-2 text-left whitespace-nowrap sticky top-0 z-10 bg-green-800" style={{ minWidth: 180 }}>Jenis Sakit</th>
              <th className="px-3 py-2 text-left whitespace-nowrap sticky top-0 z-10 bg-green-800" style={{ minWidth: 90 }}>Hari</th>
              <th className="px-3 py-2 text-left whitespace-nowrap sticky top-0 z-10 bg-green-800" style={{ minWidth: 150 }}>Petugas</th>
              <th className="px-3 py-2 text-left whitespace-nowrap sticky top-0 md:right-0 z-20 bg-green-800 md:shadow-[-8px_0_12px_-8px_rgba(0,0,0,0.35)]" style={{ width: 140, minWidth: 140 }}>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={9} className="px-3 py-4 text-center">Memuat...</td></tr>}
            {!loading && !rows.length && <tr><td colSpan={9} className="px-3 py-4 text-center">Tidak ada data</td></tr>}
            {rows.map(x => (
              <tr key={x.IdSiswaSakit} className="group border-t hover:bg-gray-50">
                <td className="px-3 py-2 font-mono text-xs whitespace-nowrap align-top">{x.NoEntrySiswaSakit}</td>
                <td className="px-3 py-2 whitespace-nowrap align-top">{fmtTgl(x.TglSakitDate)}</td>
                <td className="px-3 py-2 break-words align-top">
                  <div className="flex gap-2 items-start">
                    <img
                      src={fotoSiswa(x)}
                      alt={x.Nama || 'Foto siswa'}
                      style={{ width: 44, height: 56, objectFit: 'cover', borderRadius: 6, border: '1px solid #E5E7EB', background: '#fff', flexShrink: 0 }}
                      onError={e => {
                        const img = e.currentTarget;
                        if (!img.src.includes('Icon_no_Foto.png')) img.src = '/Icon_no_Foto.png';
                      }}
                    />
                    <div>
                      <b>{x.Nama}</b><br />
                      <span className="text-xs text-gray-500">{x.Id}</span>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-2 whitespace-nowrap align-top">{x.Tingkat}<br />{x.Kelas}</td>
                <td className="px-3 py-2 whitespace-nowrap align-top">{x.Kamar}<br />{x.Asrama}</td>
                <td className="px-3 py-2 break-words align-top">{x.JenisSakit}</td>
                <td className="px-3 py-2 whitespace-nowrap align-top">Hari ke-{x.HariSakit}</td>
                <td className="px-3 py-2 break-words align-top">{x.PetugasSiswaSakit}</td>
                <td className="px-3 py-2 whitespace-nowrap align-top md:sticky md:right-0 md:z-[5] md:bg-white group-hover:bg-gray-50 md:shadow-[-8px_0_12px_-8px_rgba(15,23,42,0.25)]">
                  <div className="flex gap-1">
                    <button onClick={() => setDetail(x)} className="bg-blue-600 text-white px-2 py-1 rounded text-xs">Detail</button>
                    <button onClick={() => setHapusTarget(x)} className="bg-red-600 text-white px-2 py-1 rounded text-xs">Hapus</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {detail && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" onClick={() => setDetail(null)}>
          <div className="bg-white rounded shadow max-w-2xl w-full p-4 space-y-2 text-sm overflow-y-auto" style={{ maxHeight: '90vh' }} onClick={e => e.stopPropagation()}>
            <h2 className="font-bold text-lg">Detail Kesehatan - {detail.NoEntrySiswaSakit}</h2>
            <div className="flex justify-center py-2">
              <img
                src={fotoSiswa(detail)}
                alt={detail.Nama || 'Foto siswa'}
                style={{ width: 110, height: 140, objectFit: 'cover', borderRadius: 8, border: '1px solid #E5E7EB', background: '#fff' }}
                onError={e => {
                  const img = e.currentTarget;
                  if (!img.src.includes('Icon_no_Foto.png')) img.src = '/Icon_no_Foto.png';
                }}
              />
            </div>
            <p><b>Tanggal:</b> {fmtTgl(detail.TglSakitDate)} {detail.JamSiswaSakit}</p>
            <p><b>Nama:</b> {detail.Nama} ({detail.Id}) - {detail.Gender}</p>
            <p><b>Tingkat:</b> {detail.Tingkat} | <b>Kelas:</b> {detail.Kelas} | <b>Kamar:</b> {detail.Kamar} | <b>Asrama:</b> {detail.Asrama}</p>
            <p><b>Asal:</b> {detail.Asal} | <b>Instansi:</b> {detail.Instansi}</p>
            <p><b>Jenis Sakit:</b> {detail.JenisSakit} ({detail.NoDataSakit})</p>
            <p><b>Hari Sakit ke-:</b> {detail.HariSakit} | <b>No Urut:</b> {detail.NoUrut}</p>
            <p><b>Keterangan:</b> {detail.KetSiswaSakit || '-'}</p>
            <p><b>Wali Kamar:</b> {detail.WaliKamar || '-'} | <b>Petugas:</b> {detail.PetugasSiswaSakit}</p>
            <button onClick={() => setDetail(null)} className="w-full bg-gray-200 py-2 rounded">Tutup</button>
          </div>
        </div>
      )}

      {hapusTarget && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" onClick={() => setHapusTarget(null)}>
          <div className="bg-white rounded shadow max-w-md w-full p-4 space-y-3" onClick={e => e.stopPropagation()}>
            <h2 className="font-bold">Hapus Data?</h2>
            <p className="text-sm">Yakin hapus <b>{hapusTarget.NoEntrySiswaSakit}</b> - {hapusTarget.Nama}? Data akan tercatat di log hapus.</p>
            <div className="flex gap-2">
              <button onClick={hapus} className="flex-1 bg-red-600 text-white py-2 rounded">Ya, Hapus</button>
              <button onClick={() => setHapusTarget(null)} className="flex-1 bg-gray-200 py-2 rounded">Batal</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}