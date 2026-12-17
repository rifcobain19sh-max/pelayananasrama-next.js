'use client';
import { useEffect, useState } from 'react';

const API = 'https://api.pelayananasrama.my.id';

type Row = {
  IdAjuanBerobat: number; NoAjuanBerobat: string; TglRekomDate: string;
  TglAjuan: string; JamAjuan: string; KetAjuan: string; TujuanAjuan: string;
  Pendamping: string; Berangkat: string; Kembali: string;
  Jabatan: string; Pejabat: string; PetugasAjuan: string;
  Id: string; Nama: string; Gender: string; Tingkat: string; Kelas: string;
  Asal: string; Kamar: string; Asrama: string; Instansi: string;
  url_foto?: string | null;
};

const LIST_ASRAMA = ['Persahabatan', 'Al Madani', 'Al Musthafa', 'Al Fajr', 'Al Nur'];
const LIST_TINGKAT = ['Kelas 01', 'Kelas 02', 'Kelas 03', 'Kelas 04', 'Kelas 05', 'Kelas 06', 'Kelas 07', 'Kelas 08', 'Kelas 09', 'Kelas 10', 'Kelas 11', 'Kelas 12'];

function getAdmin() {
  const kosong = { petugas: '', level: '', asramaAdmin: '' };
  try {
    const pick = (o: any) => {
      if (!o || typeof o !== 'object') return null;
      const petugas = o.NamaAdmin || o.namaAdmin || o.Nama || o.nama || o.NamaUser || o.namaUser || o.Name || o.name || o.Petugas || o.petugas || '';
      const level = String(o.LevelAdmin || o.levelAdmin || o.Level || o.level || o.Role || o.role || '');
      const asramaAdmin = o.AsramaAdmin || o.asramaAdmin || o.Asrama || o.asrama || '';
      if (petugas || level || asramaAdmin) return { petugas, level: level.toUpperCase(), asramaAdmin };
      return null;
    };
    const keys = ['admin', 'user', 'userLogin', 'login', 'auth', 'session', 'currentUser', 'profile', 'adminLogin'];
    for (const k of keys) {
      const raw = localStorage.getItem(k);
      if (!raw) continue;
      try {
        const parsed = JSON.parse(raw);
        const found = pick(parsed?.admin || parsed?.user || parsed?.data || parsed);
        if (found) return found;
      } catch {}
    }
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      try {
        const parsed = JSON.parse(localStorage.getItem(k) || '');
        const found = pick(parsed?.admin || parsed?.user || parsed?.data || parsed);
        if (found) return found;
      } catch {}
    }
    const petugasLangsung = localStorage.getItem('NamaAdmin') || localStorage.getItem('namaAdmin') || localStorage.getItem('Nama') || '';
    if (petugasLangsung) return { petugas: petugasLangsung, level: String(localStorage.getItem('LevelAdmin') || '').toUpperCase(), asramaAdmin: localStorage.getItem('AsramaAdmin') || '' };
    return kosong;
  } catch { return kosong; }
}

function fmtTgl(iso: string) {
  if (!iso) return '-';
  if (iso.includes('Januari') || iso.includes('Februari') || iso.includes('Maret') || iso.includes('April') || iso.includes('Mei') || iso.includes('Juni') || iso.includes('Juli') || iso.includes('Agustus') || iso.includes('September') || iso.includes('Oktober') || iso.includes('November') || iso.includes('Desember')) return iso;
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const p = iso.split('-').map(Number);
    return new Date(p[0], p[1] - 1, p[2]).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
  }
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
}
function hariIni() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function fmtDisplay(iso: string) {
  if (!iso) return '';
  const p = iso.split('-');
  if (p.length !== 3) return iso;
  return `${p[2]}/${p[1]}/${p[0]}`;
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
      const cek = new Date(Number(yyyy), Number(mm) - 1, Number(dd));
      if (cek.getFullYear() === Number(yyyy) && cek.getMonth() === Number(mm) - 1 && cek.getDate() === Number(dd)) {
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
// DB: "17 Desember 2026 15:00" <-> input datetime-local: "2026-12-17T15:00"
const BULAN: Record<string, string> = { Januari: '01', Februari: '02', Maret: '03', April: '04', Mei: '05', Juni: '06', Juli: '07', Agustus: '08', September: '09', Oktober: '10', November: '11', Desember: '12' };
function berangkatToInput(s: string) {
  if (!s) return '';
  const m = s.match(/(\d{1,2})\s+(\w+)\s+(\d{4})\s+(\d{1,2}):(\d{2})/);
  if (!m) return '';
  const bln = BULAN[m[2]] || '01';
  return `${m[3]}-${bln}-${m[1].padStart(2, '0')}T${m[4].padStart(2, '0')}:${m[5]}`;
}
function inputToBerangkat(v: string) {
  if (!v) return '';
  const d = new Date(v);
  if (isNaN(d.getTime())) return v;
  const tgl = d.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
  const jam = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  return `${tgl} ${jam}`;
}
function fotoSiswa(x: Row) {
  if (x.url_foto) {
    return x.url_foto.startsWith('http')
      ? x.url_foto
      : `${API}/${x.url_foto.replace(/^\/+/, '')}`;
  }
  return `${API}/api/pelanggaran/siswa/${encodeURIComponent(String(x.Id || '').toUpperCase())}/foto`;
}

export default function DaftarAjuanBerobat() {
  const [admin, setAdmin] = useState({ petugas: '', level: '', asramaAdmin: '' });
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);
  const [pesan, setPesan] = useState('');
  const [asrama, setAsrama] = useState('');
  const [tingkat, setTingkat] = useState('');
  const [kelas, setKelas] = useState('');
  const [dari, setDari] = useState(hariIni());
  const [sampai, setSampai] = useState(hariIni());
  const [search, setSearch] = useState('');
  const [detail, setDetail] = useState<Row | null>(null);
  const [hapusTarget, setHapusTarget] = useState<Row | null>(null);
  const [editTarget, setEditTarget] = useState<Row | null>(null);
  const [eKetAjuan, setEKetAjuan] = useState('');
  const [eTujuanAjuan, setETujuanAjuan] = useState('');
  const [ePendamping, setEPendamping] = useState('');
  const [eBerangkat, setEBerangkat] = useState('');
  const [eKembali, setEKembali] = useState('');
  const [ePejabat, setEPejabat] = useState('');
  const [eJabatan, setEJabatan] = useState('');

  useEffect(() => {
    const adm = getAdmin();
    setAdmin(adm);
    if (adm.level && adm.level !== 'CREATOR' && adm.asramaAdmin) setAsrama(adm.asramaAdmin);
  }, []);

  useEffect(() => { loadData(); }, [asrama, tingkat, kelas, dari, sampai]);

  async function loadData(override?: { asrama?: string; tingkat?: string; kelas?: string; dari?: string; sampai?: string; search?: string }) {
    const fAsrama = override?.asrama ?? asrama;
    const fTingkat = override?.tingkat ?? tingkat;
    const fKelas = override?.kelas ?? kelas;
    const fDari = override?.dari ?? dari;
    const fSampai = override?.sampai ?? sampai;
    const fSearch = override?.search ?? search;
    setLoading(true);
    try {
      const q = new URLSearchParams();
      if (fAsrama) q.set('asrama', fAsrama);
      if (fTingkat) q.set('tingkat', fTingkat);
      if (fKelas.trim()) q.set('kelas', fKelas.trim());
      if (fDari) q.set('dari', fDari);
      if (fSampai) q.set('sampai', fSampai);
      if (fSearch.trim()) q.set('cari', fSearch.trim());
      const r = await fetch(`${API}/api/ajuan-berobat?${q.toString()}`);
      const j = await r.json();
      if (!r.ok) { setPesan(j.message || j.error || 'Gagal load data'); setRows([]); return; }
      setRows(Array.isArray(j) ? j : (j.data || []));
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
    setTingkat(''); setKelas(''); setDari(tgl); setSampai(tgl); setSearch('');
    loadData({ asrama: asramaBaru, tingkat: '', kelas: '', dari: tgl, sampai: tgl, search: '' });
  }

  function bukaEdit(x: Row) {
    setEditTarget(x);
    setEKetAjuan(x.KetAjuan || '');
    setETujuanAjuan(x.TujuanAjuan || '');
    setEPendamping(x.Pendamping || '');
    setEBerangkat(berangkatToInput(x.Berangkat || ''));
    setEKembali(berangkatToInput(x.Kembali || ''));
    setEPejabat(x.Pejabat || '');
    setEJabatan(x.Jabatan || '');
  }

  async function simpanEdit() {
    if (!editTarget) return;
    if (!eKetAjuan.trim()) { setPesan('Isi Keperluan / KetAjuan dulu'); return; }
    if (!eTujuanAjuan.trim()) { setPesan('Isi Tujuan dulu'); return; }
    if (!ePendamping.trim()) { setPesan('Isi Pendamping dulu'); return; }
    if (!eBerangkat || !eKembali) { setPesan('Isi Berangkat & Kembali dulu'); return; }
    if (new Date(eKembali) <= new Date(eBerangkat)) { setPesan('Kembali harus setelah Berangkat'); return; }
    if (!ePejabat.trim()) { setPesan('Isi Pejabat dulu'); return; }
    const adm = getAdmin();
    if (!adm.petugas) { setPesan('Login tidak ditemukan, silakan login ulang.'); return; }
    try {
      const r = await fetch(`${API}/api/ajuan-berobat/${encodeURIComponent(editTarget.NoAjuanBerobat)}`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ketAjuan: eKetAjuan.trim(), tujuanAjuan: eTujuanAjuan.trim(),
          pendamping: ePendamping.trim(),
          berangkat: inputToBerangkat(eBerangkat), kembali: inputToBerangkat(eKembali),
          pejabat: ePejabat.trim(), jabatan: eJabatan.trim(),
        }),
      });
      const j = await r.json();
      if (!r.ok) { setPesan(j.error || j.message || 'Gagal simpan edit'); return; }
      setPesan(`Berhasil edit ${editTarget.NoAjuanBerobat}`);
      setEditTarget(null); loadData();
    } catch { setPesan('Gagal simpan edit, cek koneksi API'); }
  }

  async function hapus() {
    if (!hapusTarget) return;
    const adm = getAdmin();
    if (!adm.petugas) { setPesan('Login tidak ditemukan, silakan login ulang.'); return; }
    try {
      const r = await fetch(`${API}/api/ajuan-berobat/${encodeURIComponent(hapusTarget.NoAjuanBerobat)}?petugas=${encodeURIComponent(adm.petugas)}`, { method: 'DELETE' });
      const j = await r.json();
      if (!r.ok) { setPesan(j.error || j.message || 'Gagal hapus'); return; }
      setPesan(`Berhasil hapus ${hapusTarget.NoAjuanBerobat}, tercatat di log.`);
      setHapusTarget(null); loadData();
    } catch { setPesan('Gagal hapus, cek koneksi API'); }
  }

  function cetak(x: Row) {
    const w = window.open('', '_blank');
    if (!w) return;
    const jamTitik = (s: string) => (s || '').replace(/:/g, '.');
    const berangkatSurat = jamTitik(x.Berangkat);
    const kembaliSurat = jamTitik(x.Kembali);
    const tglSurat = fmtTgl(x.TglAjuan);
    const kelasSurat = x.Kelas ? `${x.Tingkat} (${x.Kelas})` : x.Tingkat;
    const kamarSurat = `${x.Kamar} ${x.Asrama}`;
    const kopAsrama = x.Asrama === 'Persahabatan' ? 'MANAJEMEN ASRAMA 130 PERSAHABATAN' : `MANAJEMEN ASRAMA ${x.Asrama.toUpperCase()}`;
    const jabatanSurat = x.Jabatan || 'Wakil Mudabbir';
    w.document.write(`<html><head><title>Surat Ajuan Berobat ${x.NoAjuanBerobat}</title><style>
      @page{size:A4;margin:15mm} *{box-sizing:border-box}
      body{font-family:'Times New Roman',Times,serif;font-size:14px;line-height:1.45;color:#000;padding:32px 38px;max-width:720px;margin:auto}
      .bismillah{text-align:center;font-size:20px;margin-bottom:6px}
      .kop{text-align:center;line-height:1.3}
      .kop h2{margin:0;font-size:17px;letter-spacing:.3px}
      .kop h3{margin:0;font-size:15px}
      .kop p{margin:2px 0 0;font-size:14px}
      .nomor{text-align:center;margin:14px 0 18px}
      table{width:100%;border-collapse:collapse}
      td{padding:2px 0;vertical-align:top}
      td.lbl{width:110px}
      td.titik{width:14px}
      .isi{margin-top:6px}
      .ttd{margin-top:22px}
      .ttd .tgl{margin-bottom:2px}
      .ttd .nama{margin-top:55px}
      .lampiran{margin-top:22px;font-size:13px}
      .lampiran ol{margin:4px 0 0;padding-left:18px}
      .footer{margin-top:28px;border-top:1px solid #000;padding-top:6px;display:flex;justify-content:space-between;font-size:12px;font-style:italic}
      @media print{body{padding:0}}
    </style></head><body>
      <div class="bismillah">بسم الله الرحمن الرحيم</div>
      <div class="kop"><h2>YAYASAN PESANTREN INDONESIA MA'HAD AL-ZAYTUN</h2><h3>${kopAsrama}</h3><p>No : ${x.NoAjuanBerobat}</p></div>
      <table class="isi">
        <tr><td class="lbl">Kepada</td><td class="titik">:</td><td>Y.A.B. Syaykh Al-Zaytun</td></tr>
        <tr><td class="lbl">Perihal</td><td class="titik">:</td><td>Izin berobat keluar Kampus Al-Zaytun bagi Santri</td></tr>
        <tr><td class="lbl">No. Induk</td><td class="titik">:</td><td>${x.Id}</td></tr>
        <tr><td class="lbl">Nama</td><td class="titik">:</td><td>${x.Nama}</td></tr>
        <tr><td>&nbsp;</td><td></td><td></td></tr>
        <tr><td class="lbl">Kelas</td><td class="titik">:</td><td>${kelasSurat}</td></tr>
        <tr><td class="lbl">Kamar</td><td class="titik">:</td><td>${kamarSurat}</td></tr>
        <tr><td class="lbl">Koordinator</td><td class="titik">:</td><td>${x.Asal}</td></tr>
        <tr><td class="lbl">Keperluan</td><td class="titik">:</td><td>${x.KetAjuan}</td></tr>
        <tr><td>&nbsp;</td><td></td><td></td></tr>
        <tr><td class="lbl">Tujuan</td><td class="titik">:</td><td>${x.TujuanAjuan}</td></tr>
        <tr><td class="lbl">Berangkat</td><td class="titik">:</td><td>${berangkatSurat}</td></tr>
        <tr><td class="lbl">Kembali</td><td class="titik">:</td><td>${kembaliSurat}</td></tr>
        <tr><td class="lbl">Pendamping</td><td class="titik">:</td><td>${x.Pendamping}</td></tr>
      </table>
      <div class="ttd">
        <div>Al-Zaytun, ${tglSurat}</div>
        <div>${jabatanSurat}</div>
        <div class="nama">${x.Pejabat}</div>
      </div>
      <div class="lampiran">Lampiran :<ol><li>Surat pengantar / keterangan dari Perkhidmatan Kesihatan.</li><li>Pengajuan izin berobat dari Orang Tua/Wali Santri disertai potocopy KTP</li><li>Surat Kuasa dari Orang Tua/Wali Santri disertai potocopy KTP</li></ol></div>
      <div class="footer"><span>Admin : ${x.PetugasAjuan}</span><span>Waktu : ${jamTitik(x.JamAjuan)}</span></div>
      <script>window.print()</script></body></html>`);
    w.document.close();
  }

  async function exportExcel() {
    if (!rows.length) { setPesan('Tidak ada data untuk di-export'); return; }
    try {
      const ExcelJS = (await import('exceljs')).default;
      const { saveAs } = await import('file-saver');
      const wb = new ExcelJS.Workbook();
      const ws = wb.addWorksheet('Ajuan Berobat');
      const thin = { style: 'thin' as const, color: { argb: 'FF9E9E9E' } };
      const border = { top: thin, left: thin, bottom: thin, right: thin };

      ws.pageSetup = { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0, horizontalCentered: true };
      ws.views = [{ state: 'frozen', ySplit: 5 }];

      const tglExport = new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
      const filterTxt = `Asrama: ${asrama || 'Semua'}  |  Tingkat: ${tingkat || 'Semua'}  |  Kelas: ${kelas || 'Semua'}  |  Tanggal: ${dari ? fmtTgl(dari) : '-'} s/d ${sampai ? fmtTgl(sampai) : '-'}  |  Cari: ${search || '-'}`;

      ws.mergeCells('A1:K1');
      ws.getCell('A1').value = 'PELAYANAN ASRAMA';
      ws.getCell('A1').font = { bold: true, size: 16, color: { argb: 'FF006100' } };
      ws.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };
      ws.getRow(1).height = 24;

      ws.mergeCells('A2:K2');
      ws.getCell('A2').value = 'DAFTAR AJUAN BEROBAT';
      ws.getCell('A2').font = { bold: true, size: 13 };
      ws.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle' };
      ws.getRow(2).height = 20;

      ws.mergeCells('A3:K3');
      ws.getCell('A3').value = filterTxt;
      ws.getCell('A3').font = { size: 10, italic: true, color: { argb: 'FF444444' } };
      ws.getCell('A3').alignment = { horizontal: 'center', wrapText: true, vertical: 'middle' };
      ws.getRow(3).height = 16;

      ws.mergeCells('A4:K4');
      ws.getCell('A4').value = `Total: ${rows.length} data   |   Diexport: ${tglExport}   |   Petugas: ${admin.petugas || '-'}`;
      ws.getCell('A4').font = { size: 10 };
      ws.getCell('A4').alignment = { horizontal: 'center', vertical: 'middle' };
      ws.getRow(4).height = 16;

      const headers = ['No Ajuan', 'Tgl Ajuan', 'Nama', 'ID', 'Tingkat / Kelas', 'Kamar / Asrama', 'Keperluan', 'Tujuan', 'Berangkat', 'Kembali', 'Petugas'];
      ws.addRow(headers);
      const hr = ws.getRow(5);
      hr.height = 22;
      hr.eachCell((c) => {
        c.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF006100' } };
        c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        c.border = border;
      });

      rows.forEach((x, i) => {
        const r = ws.addRow([x.NoAjuanBerobat, `${x.TglAjuan} ${x.JamAjuan}`, x.Nama, x.Id, `${x.Tingkat} / ${x.Kelas}`, `${x.Kamar} / ${x.Asrama}`, x.KetAjuan, x.TujuanAjuan, x.Berangkat, x.Kembali, x.PetugasAjuan]);
        r.height = 28;
        r.eachCell((c) => {
          c.font = { size: 10 };
          c.alignment = { vertical: 'middle', wrapText: true };
          c.border = border;
          if (i % 2 === 1) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF2F2F2' } };
        });
        r.getCell(1).alignment = { vertical: 'middle', wrapText: true };
        r.getCell(3).font = { size: 10, bold: true };
      });

      ws.columns = [
        { width: 24 }, { width: 20 }, { width: 30 }, { width: 14 },
        { width: 18 }, { width: 20 }, { width: 30 }, { width: 30 },
        { width: 24 }, { width: 24 }, { width: 20 },
      ];
      ws.autoFilter = { from: 'A5', to: 'K5' };

      const footRow = ws.rowCount + 2;
      ws.mergeCells(`A${footRow}:K${footRow}`);
      ws.getCell(`A${footRow}`).value = `Total data: ${rows.length} ajuan`;
      ws.getCell(`A${footRow}`).font = { bold: true, size: 11 };
      ws.mergeCells(`A${footRow + 2}:C${footRow + 2}`);
      ws.getCell(`A${footRow + 2}`).value = 'Mengetahui,';
      ws.mergeCells(`H${footRow + 2}:K${footRow + 2}`);
      ws.getCell(`H${footRow + 2}`).value = `Haurgeulis, ${tglExport}`;
      ws.mergeCells(`H${footRow + 3}:K${footRow + 3}`);
      ws.getCell(`H${footRow + 3}`).value = 'Petugas,';
      ws.mergeCells(`A${footRow + 6}:C${footRow + 6}`);
      ws.getCell(`A${footRow + 6}`).value = '( Kepala Asrama )';
      ws.mergeCells(`H${footRow + 6}:K${footRow + 6}`);
      ws.getCell(`H${footRow + 6}`).value = `( ${admin.petugas || '........................'} )`;

      const buf = await wb.xlsx.writeBuffer();
      saveAs(new Blob([buf]), `Ajuan-Berobat-${new Date().toISOString().slice(0, 10)}.xlsx`);
    } catch { setPesan('Gagal export Excel, cek exceljs / file-saver'); }
  }

  function exportPDF() {
    if (!rows.length) { setPesan('Tidak ada data untuk di-export'); return; }
    const w = window.open('', '_blank');
    if (!w) return;
    const tglExport = new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
    const baris = rows.map((x, i) => `<tr class="${i % 2 ? 'zebra' : ''}"><td class="no">${i + 1}</td><td>${x.NoAjuanBerobat}</td><td>${x.TglAjuan}</td><td><b>${x.Nama}</b><br/><span class="kecil">${x.Id}</span></td><td>${x.Tingkat} / ${x.Kelas}</td><td>${x.Kamar} / ${x.Asrama}</td><td>${x.KetAjuan}</td><td>${x.TujuanAjuan}</td><td>${x.Berangkat}</td><td>${x.Kembali}</td><td>${x.PetugasAjuan}</td></tr>`).join('');
    w.document.write(`<html><head><title>Daftar Ajuan Berobat</title><style>
      @page{size:A4 landscape;margin:12mm} *{box-sizing:border-box}
      body{font-family:Arial,sans-serif;font-size:10px;color:#111;margin:0;padding:14px}
      .kop{text-align:center;border-bottom:3px double #006100;padding-bottom:8px;margin-bottom:10px}
      .kop h1{margin:0;font-size:18px;color:#006100;letter-spacing:1px}
      .kop h2{margin:2px 0 0;font-size:14px}
      .info{width:100%;border-collapse:collapse;margin-bottom:10px;font-size:10px}
      .info td{padding:3px 6px;background:#f2f7f2;border:1px solid #cfe3cf}
      table.data{border-collapse:collapse;width:100%}
      table.data th{background:#006100;color:#fff;padding:6px 4px;text-align:left;font-size:10px}
      table.data td{border:1px solid #999;padding:5px 4px;vertical-align:top}
      tr.zebra td{background:#f2f2f2}
      .no,.kecil{text-align:center}.kecil{color:#555}
      .total{margin-top:8px;font-weight:bold}
      .ttd{margin-top:26px;display:flex;justify-content:space-between}
      .ttd div{text-align:center;width:220px}
      .ttd .nama{margin-top:55px;font-weight:bold}
      .footer{margin-top:14px;font-size:9px;color:#555;border-top:1px solid #ccc;padding-top:6px;display:flex;justify-content:space-between}
      @media print{body{padding:0}}
    </style></head><body>
      <div class="kop"><h1>PELAYANAN ASRAMA</h1><h2>DAFTAR AJUAN BEROBAT</h2></div>
      <table class="info"><tr><td><b>Filter:</b> Asrama = ${asrama || 'Semua'} &nbsp;|&nbsp; Tingkat = ${tingkat || 'Semua'} &nbsp;|&nbsp; Kelas = ${kelas || 'Semua'} &nbsp;|&nbsp; Tanggal = ${dari ? fmtTgl(dari) : '-'} s/d ${sampai ? fmtTgl(sampai) : '-'} &nbsp;|&nbsp; Cari = ${search || '-'}</td><td style="text-align:right"><b>Total: ${rows.length} data</b></td></tr></table>
      <table class="data"><thead><tr><th style="width:28px">No</th><th>No Ajuan</th><th>Tgl Ajuan</th><th>Nama / ID</th><th>Tingkat / Kelas</th><th>Kamar / Asrama</th><th>Keperluan</th><th>Tujuan</th><th>Berangkat</th><th>Kembali</th><th>Petugas</th></tr></thead><tbody>${baris}</tbody></table>
      <div class="total">Total data: ${rows.length} ajuan</div>
      <div class="ttd"><div>Mengetahui,<br/>Kepala Asrama<div class="nama">( ______________________ )</div></div><div>Haurgeulis, ${tglExport}<br/>Petugas,<div class="nama">( ${admin.petugas || '______________________'} )</div></div></div>
      <div class="footer"><span>Dicetak dari Aplikasi Pelayanan Asrama</span><span>Diexport: ${tglExport} oleh ${admin.petugas || '-'}</span></div>
      <script>window.print()</script></body></html>`);
    w.document.close();
  }

  const asramaTerkunci = admin.level && admin.level !== 'CREATOR' && !!admin.asramaAdmin;

  return (
    <div className="p-4 max-w-7xl mx-auto space-y-4">
      <h1 className="text-xl font-bold">Daftar Ajuan Berobat</h1>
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
          <label className="block text-sm font-medium mb-1">Dari Tanggal</label>
          <InputTanggal value={dari} onChange={setDari} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Sampai Tanggal</label>
          <InputTanggal value={sampai} onChange={setSampai} />
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm font-medium mb-1">Cari Nama / ID / No Ajuan</label>
          <div className="flex flex-col md:flex-row gap-2">
            <input value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => e.key === 'Enter' && cari()} placeholder="Ketik nama / ID / No Ajuan" className="w-full md:flex-1 min-w-0 border rounded px-3 py-2" />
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
          <table className="w-full text-sm border-collapse" style={{ minWidth: 1210 }}>
          <thead className="bg-green-800 text-white">
            <tr>
              <th className="px-3 py-2 text-left whitespace-nowrap sticky top-0 z-10 bg-green-800" style={{ minWidth: 170 }}>No Ajuan</th>
              <th className="px-3 py-2 text-left whitespace-nowrap sticky top-0 z-10 bg-green-800" style={{ minWidth: 150 }}>Berangkat</th>
              <th className="px-3 py-2 text-left whitespace-nowrap sticky top-0 z-10 bg-green-800" style={{ minWidth: 250 }}>Nama / ID</th>
              <th className="px-3 py-2 text-left whitespace-nowrap sticky top-0 z-10 bg-green-800" style={{ minWidth: 120 }}>Tingkat / Kelas</th>
              <th className="px-3 py-2 text-left whitespace-nowrap sticky top-0 z-10 bg-green-800" style={{ minWidth: 130 }}>Kamar / Asrama</th>
              <th className="px-3 py-2 text-left whitespace-nowrap sticky top-0 z-10 bg-green-800" style={{ minWidth: 180 }}>Keperluan</th>
              <th className="px-3 py-2 text-left whitespace-nowrap sticky top-0 z-10 bg-green-800" style={{ minWidth: 180 }}>Tujuan</th>
              <th className="px-3 py-2 text-left whitespace-nowrap sticky top-0 z-10 bg-green-800" style={{ minWidth: 150 }}>Kembali</th>
              <th className="px-3 py-2 text-left whitespace-nowrap sticky top-0 z-10 bg-green-800" style={{ width: 220, minWidth: 220 }}>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={9} className="px-3 py-4 text-center">Memuat...</td></tr>}
            {!loading && !rows.length && <tr><td colSpan={9} className="px-3 py-4 text-center">Tidak ada data</td></tr>}
            {rows.map(x => (
              <tr key={x.IdAjuanBerobat} className="border-t hover:bg-gray-50">
                <td className="px-3 py-2 font-mono text-xs whitespace-nowrap align-top">{x.NoAjuanBerobat}</td>
                <td className="px-3 py-2 whitespace-nowrap align-top">{x.Berangkat}</td>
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
                <td className="px-3 py-2 break-words align-top">{x.KetAjuan}</td>
                <td className="px-3 py-2 break-words align-top">{x.TujuanAjuan}</td>
                <td className="px-3 py-2 whitespace-nowrap align-top">{x.Kembali}</td>
                <td className="px-3 py-2 whitespace-nowrap align-top">
                  <div className="flex gap-1">
                    <button onClick={() => setDetail(x)} className="bg-blue-600 text-white px-2 py-1 rounded text-xs">Detail</button>
                    <button onClick={() => bukaEdit(x)} className="bg-yellow-500 text-white px-2 py-1 rounded text-xs">Edit</button>
                    <button onClick={() => cetak(x)} className="bg-green-600 text-white px-2 py-1 rounded text-xs">Cetak</button>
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
            <h2 className="font-bold text-lg">Detail Ajuan - {detail.NoAjuanBerobat}</h2>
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
            <p><b>Tgl Ajuan:</b> {detail.TglAjuan} {detail.JamAjuan}</p>
            <p><b>Nama:</b> {detail.Nama} ({detail.Id}) - {detail.Gender}</p>
            <p><b>Tingkat:</b> {detail.Tingkat} | <b>Kelas:</b> {detail.Kelas} | <b>Kamar:</b> {detail.Kamar} | <b>Asrama:</b> {detail.Asrama}</p>
            <p><b>Asal:</b> {detail.Asal} | <b>Instansi:</b> {detail.Instansi}</p>
            <p><b>Keperluan:</b> {detail.KetAjuan}</p>
            <p><b>Tujuan:</b> {detail.TujuanAjuan}</p>
            <p><b>Pendamping:</b> {detail.Pendamping}</p>
            <p><b>Berangkat:</b> {detail.Berangkat}</p>
            <p><b>Kembali:</b> {detail.Kembali}</p>
            <p><b>Pejabat:</b> {detail.Pejabat} ({detail.Jabatan})</p>
            <p><b>Petugas:</b> {detail.PetugasAjuan}</p>
            <button onClick={() => setDetail(null)} className="w-full bg-gray-200 py-2 rounded">Tutup</button>
          </div>
        </div>
      )}

      {editTarget && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" onClick={() => setEditTarget(null)}>
          <div className="bg-white rounded shadow max-w-2xl w-full p-4 space-y-3 text-sm overflow-y-auto" style={{ maxHeight: '90vh' }} onClick={e => e.stopPropagation()}>
            <h2 className="font-bold text-lg">Edit Ajuan - {editTarget.NoAjuanBerobat}</h2>
            <p className="text-gray-500">No Ajuan, Nama, ID, Tgl Ajuan tidak bisa diubah. Yang bisa diubah cuma data di bawah ini.</p>
            <div><label className="font-medium">Keperluan / KetAjuan</label><input value={eKetAjuan} onChange={e => setEKetAjuan(e.target.value)} className="w-full border rounded px-3 py-2" /></div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><label className="font-medium">Tujuan</label><input value={eTujuanAjuan} onChange={e => setETujuanAjuan(e.target.value)} className="w-full border rounded px-3 py-2" /></div>
              <div><label className="font-medium">Pendamping</label><input value={ePendamping} onChange={e => setEPendamping(e.target.value)} className="w-full border rounded px-3 py-2" /></div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><label className="font-medium">Berangkat</label><input type="datetime-local" value={eBerangkat} onChange={e => setEBerangkat(e.target.value)} className="w-full border rounded px-3 py-2" /></div>
              <div><label className="font-medium">Kembali</label><input type="datetime-local" value={eKembali} onChange={e => setEKembali(e.target.value)} className="w-full border rounded px-3 py-2" /></div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><label className="font-medium">Pejabat</label><input value={ePejabat} onChange={e => setEPejabat(e.target.value)} className="w-full border rounded px-3 py-2" /></div>
              <div><label className="font-medium">Jabatan</label><input value={eJabatan} onChange={e => setEJabatan(e.target.value)} className="w-full border rounded px-3 py-2" /></div>
            </div>
            <div className="flex gap-2">
              <button onClick={simpanEdit} className="flex-1 bg-blue-600 text-white py-2 rounded">Simpan Edit</button>
              <button onClick={() => setEditTarget(null)} className="flex-1 bg-gray-200 py-2 rounded">Batal</button>
            </div>
          </div>
        </div>
      )}

      {hapusTarget && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" onClick={() => setHapusTarget(null)}>
          <div className="bg-white rounded shadow max-w-md w-full p-4 space-y-3" onClick={e => e.stopPropagation()}>
            <h2 className="font-bold">Hapus Data?</h2>
            <p className="text-sm">Yakin hapus <b>{hapusTarget.NoAjuanBerobat}</b> - {hapusTarget.Nama}? Data akan tercatat di log hapus.</p>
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