'use client';
import { useEffect, useState } from 'react';

const API = 'https://api.pelayananasrama.my.id';

type Row = {
  IdSuket: number; NoSuket: string; TglSuketDate: string;
  Id: string; Nama: string; Gender: string; Tingkat: string; Kelas: string; Asal: string;
  Kamar: string; Asrama: string; Instansi: string; NoDataSakit: string; JenisSakit: string;
  KetSuket: string; Riwayat: string; KetOrtu: string; Sejak: string; SejakDate?: string;
  WaliKamar: string; Petugas?: string; PetugasSuket?: string;
  url_foto?: string | null;
};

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
  const tanggal = String(iso).slice(0, 10); // ambil YYYY-MM-DD aja, buang jam + Z-nya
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

function InputTanggal({ label, value, onChange }: { label?: string; value: string; onChange: (iso: string) => void }) {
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
    <div>
      {label && <label className="text-sm font-medium">{label}</label>}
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

export default function DaftarSuketBerobat() {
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
      if (fSearch.trim()) q.set('search', fSearch.trim());
      const r = await fetch(`${API}/api/suket/filter?${q.toString()}`);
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
    setTingkat(''); setKelas(''); setDari(tgl); setSampai(tgl); setSearch('');
    loadData({ asrama: asramaBaru, tingkat: '', kelas: '', dari: tgl, sampai: tgl, search: '' });
  }

  function cari() { loadData(); }
  function resetFilter() {
    const adm = getAdmin();
    setTingkat(''); setKelas(''); setDari(hariIni()); setSampai(hariIni()); setSearch('');
    if (adm.level && adm.level !== 'CREATOR' && adm.asramaAdmin) setAsrama(adm.asramaAdmin);
    else setAsrama('');
    setTimeout(loadData, 50);
  }

  async function hapus() {
    if (!hapusTarget) return;
    const adm = getAdmin();
    if (!adm.petugas) { setPesan('Login tidak ditemukan, silakan login ulang.'); return; }
    try {
      const r = await fetch(`${API}/api/suket/${encodeURIComponent(hapusTarget.NoSuket)}?petugas=${encodeURIComponent(adm.petugas)}`, { method: 'DELETE' });
      const j = await r.json();
      if (!r.ok) { setPesan(j.error || 'Gagal hapus'); return; }
      setPesan(`Berhasil hapus ${hapusTarget.NoSuket}, tercatat di log.`);
      setHapusTarget(null); loadData();
    } catch { setPesan('Gagal hapus, cek koneksi API'); }
  }

function cetak(x: Row) {
  const w = window.open('', '_blank');
  if (!w) return;
  const petugas = x.Petugas || x.PetugasSuket || '-';
  const sejakVal = x.SejakDate || x.Sejak || '-';
  const manajemen = x.Asrama === 'Persahabatan' ? '130 Persahabatan' : (x.Asrama || '-');
  const asramaUpper = (x.Asrama || '').toUpperCase();
  const keluhan = x.JenisSakit || x.KetSuket || '-';
 const now = new Date();
const waktuCetak = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0') + ':' + String(now.getSeconds()).padStart(2, '0');
  const baseUrl = window.location.origin;

  const html = '<html><head><title>Suket ' + x.NoSuket + '</title><style>'
    + 'body{font-family:Times New Roman,Times,serif;font-size:14px;padding:30px 45px;max-width:700px;margin:auto;color:#000}'
    + '.kop{display:flex;align-items:center;justify-content:space-between;gap:10px}'
    + '.kop img{width:85px;height:85px;object-fit:contain}'
    + '.kop-tengah{flex:1;text-align:center}'
    + '.bismillah{font-size:16px}'
    + '.yayasan{color:#006100;font-weight:bold;font-size:19px;line-height:1.2}'
    + '.asrama{color:#006100;font-weight:bold;font-size:16px}'
    + '.alamat{color:#006100;font-size:12px}'
    + '.garis{border-top:3px double #000;margin:8px 0 12px}'
    + '.judul{font-weight:bold;font-size:15px;text-decoration:underline}'
    + '.center{text-align:center}'
    + 'table{width:100%;border-collapse:collapse}'
    + 'td{padding:2px 0;vertical-align:top}'
    + '.label{width:180px}'
    + '.paragraf{text-align:justify;margin:10px 0}'
  + '.ttd{margin-top:20px;text-align:right}'
  + '.ttd-kanan{display:inline-block;text-align:left;min-width:230px}'
    + '.waktu{font-size:11px;font-style:italic;margin-top:30px;text-align:right}'
    + '</style></head><body>'
    + '<div class="kop">'
    + '<img src="' + baseUrl + '/logo-ypi.png" />'
    + '<div class="kop-tengah">'
    + '<div class="bismillah">بسم الله الرحمن الرحيم</div>'
    + '<div class="yayasan">YAYASAN PESANTREN INDONESIA<br/>MA\'HAD AL-ZAYTUN</div>'
    + '<div class="asrama">ASRAMA ' + asramaUpper + '</div>'
    + '<div class="alamat">Alamat : Blok Sandrem, Kel. Mejarjaya, Kec. Gantar, Indramayu, Indonesia, 45264<br/>Telp : (0234) 742814-22, Ext.2040, 742833, E-mail:mpa@al-zaytun.sch.id</div>'
    + '</div>'
    + '<img src="' + baseUrl + '/logo-mahad.png" />'
    + '</div>'
    + '<div class="garis"></div>'
    + '<div class="center judul">SURAT HANTARAN BEROBAT SANTRI<br/>KE PERKHIDMATAN KESEHATAN AL-ZAYTUN</div>'
    + '<p class="center">No. ' + x.NoSuket + '</p>'
    + '<div class="center">السلام عليكم ورحمة الله وبركاته</div>'
    + '<p class="paragraf">Manajemen Asrama ' + manajemen + ' menerangkan bahwa santri berikut :</p>'
    + '<table><tr><td class="label">Nama</td><td>: ' + x.Nama + '</td></tr>'
    + '<tr><td class="label">No.Induk</td><td>: ' + x.Id + '</td></tr>'
    + '<tr><td class="label">Kelas/Kamar</td><td>: ' + x.Kelas + ' /' + x.Kamar + ' ' + x.Asrama + '</td></tr></table>'
    + '<p class="paragraf">Yang bersangkutan telah melapor sakit ke Manajemen ' + manajemen + ' sebagai berikut :</p>'
    + '<table><tr><td class="label">Keluhan</td><td>: ' + keluhan + '</td></tr>'
    + '<tr><td class="label">Sejak Tanggal</td><td>: ' + fmtTgl(sejakVal) + '</td></tr>'
    + '<tr><td class="label">Riwayat Penyakit</td><td>: ' + (x.Riwayat || '-') + '</td></tr>'
    + '<tr><td class="label">Keterangan dari Orang Tua</td><td>: ' + (x.KetOrtu || '-') + '</td></tr></table>'
    + '<p class="paragraf">Berdasarkan pengamatan dari Tim Usaha Kesehatan Asrama (UKA), yang bersangkutan memang benar adanya sesuai laporan. Selanjutnya dilakukan pemeriksaan lebih lanjut di Perkhidmatan Kesehatan Al-Zaytun.</p>'
    + '<p class="paragraf">Demikian hantaran ini dibuat agar pihak-pihak yang berkepentingan maklum adanya</p>'
    + '<p class="paragraf">Mendidik dan membangun semata-mata hanya untuk beribadah kepada Allah Swt.</p>'
    + '<div class="center">هذا والله يرعانا ويحفظنا والحمد لله رب العالمين</div>'
   + '<div class="ttd"><div class="ttd-kanan">Al-Zaytun, ' + fmtTgl(x.TglSuketDate) + '<br/>Petugas UKA ' + x.Asrama + '<br/><br/><br/><br/><b>' + petugas + '</b></div></div>'
    + '<div class="waktu">Waktu Cetak : ' + waktuCetak + '</div>'
    + '<script>setTimeout(()=>window.print(), 500)</script></body></html>';

  w.document.write(html);
  w.document.close();
}

  async function exportExcel() {
    if (!rows.length) { setPesan('Tidak ada data untuk di-export'); return; }
    try {
      const ExcelJS = (await import('exceljs')).default;
      const { saveAs } = await import('file-saver');
      const wb = new ExcelJS.Workbook();
      const ws = wb.addWorksheet('Suket Berobat');
      ws.mergeCells('A1:L1');
      ws.getCell('A1').value = 'DAFTAR SUKET BEROBAT - PELAYANAN ASRAMA';
      ws.getCell('A1').font = { bold: true, size: 14 };
      ws.mergeCells('A2:L2');
      ws.getCell('A2').value = `Filter: Asrama=${asrama || 'Semua'} | Tingkat=${tingkat || 'Semua'} | Kelas=${kelas || 'Semua'} | Tanggal=${dari || '-'} s/d ${sampai || '-'} | Cari=${search || '-'}`;
      ws.getCell('A2').font = { size: 10, italic: true };
      ws.mergeCells('A3:L3');
      ws.getCell('A3').value = `Total: ${rows.length} data | Diexport: ${new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })} oleh ${admin.petugas || '-'}`;
      ws.getCell('A3').font = { size: 10 };
      ws.addRow(['No Suket', 'Tanggal Suket', 'Nama', 'ID', 'Tingkat', 'Kelas', 'Kamar', 'Asrama', 'Jenis Sakit', 'Sejak', 'Keterangan Suket', 'Petugas']);
      const hr = ws.getRow(4);
      hr.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      hr.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF006100' } };
      rows.forEach(x => ws.addRow([x.NoSuket, fmtTgl(x.TglSuketDate), x.Nama, x.Id, x.Tingkat, x.Kelas, x.Kamar, x.Asrama, x.JenisSakit, fmtTgl(x.SejakDate || x.Sejak), x.KetSuket, x.Petugas || x.PetugasSuket || '']));
      ws.columns.forEach(c => { c.width = 20; });
      ws.getColumn(3).width = 35; ws.getColumn(11).width = 40;
      const buf = await wb.xlsx.writeBuffer();
      saveAs(new Blob([buf]), `Suket-Berobat-${new Date().toISOString().slice(0, 10)}.xlsx`);
    } catch { setPesan('Gagal export Excel, cek exceljs / file-saver'); }
  }

  function exportPDF() {
    if (!rows.length) { setPesan('Tidak ada data untuk di-export'); return; }
    const w = window.open('', '_blank');
    if (!w) return;
    const baris = rows.map(x => `<tr><td>${x.NoSuket}</td><td>${fmtTgl(x.TglSuketDate)}</td><td>${x.Nama}</td><td>${x.Id}</td><td>${x.Tingkat} ${x.Kelas}</td><td>${x.Kamar} / ${x.Asrama}</td><td>${x.JenisSakit}</td><td>${fmtTgl(x.SejakDate || x.Sejak)}</td><td>${x.KetSuket}</td><td>${x.Petugas || x.PetugasSuket || ''}</td></tr>`).join('');
    w.document.write(`<html><head><title>Daftar Suket Berobat</title><style>table{border-collapse:collapse;width:100%;font-size:11px}th,td{border:1px solid #000;padding:4px}th{background:#006100;color:#fff}</style></head><body><h3>DAFTAR SUKET BEROBAT</h3><p>Total: ${rows.length} data | Filter: Asrama=${asrama || 'Semua'} | Tingkat=${tingkat || 'Semua'} | Kelas=${kelas || 'Semua'}</p><table><thead><tr><th>No Suket</th><th>Tanggal</th><th>Nama</th><th>ID</th><th>Tingkat/Kelas</th><th>Kamar/Asrama</th><th>Jenis Sakit</th><th>Sejak</th><th>Keterangan</th><th>Petugas</th></tr></thead><tbody>${baris}</tbody></table><script>window.print()</script></body></html>`);
    w.document.close();
  }

  const asramaTerkunci = admin.level && admin.level !== 'CREATOR' && !!admin.asramaAdmin;

  return (
    <div className="p-4 max-w-7xl mx-auto space-y-4">
      <h1 className="text-xl font-bold">Daftar Suket Berobat</h1>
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
          <label className="block text-sm font-medium mb-1">Cari Nama / ID / No Suket</label>
          <div className="flex flex-col md:flex-row gap-2">
            <input value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => e.key === 'Enter' && cari()} placeholder="Ketik nama / ID / No Suket" className="w-full md:flex-1 min-w-0 border rounded px-3 py-2" />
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
        <table className="w-full text-sm border-collapse" style={{ minWidth: 1440 }}>
          <thead className="bg-green-800 text-white">
            <tr>
              <th className="px-3 py-2 text-left whitespace-nowrap sticky top-0 z-10 bg-green-800" style={{ minWidth: 170 }}>No Suket</th>
              <th className="px-3 py-2 text-left whitespace-nowrap sticky top-0 z-10 bg-green-800" style={{ minWidth: 130 }}>Tanggal Suket</th>
              <th className="px-3 py-2 text-left whitespace-nowrap sticky top-0 z-10 bg-green-800" style={{ minWidth: 250 }}>Nama / ID</th>
              <th className="px-3 py-2 text-left whitespace-nowrap sticky top-0 z-10 bg-green-800" style={{ minWidth: 120 }}>Tingkat / Kelas</th>
              <th className="px-3 py-2 text-left whitespace-nowrap sticky top-0 z-10 bg-green-800" style={{ minWidth: 130 }}>Kamar / Asrama</th>
              <th className="px-3 py-2 text-left whitespace-nowrap sticky top-0 z-10 bg-green-800" style={{ minWidth: 180 }}>Jenis Sakit</th>
              <th className="px-3 py-2 text-left whitespace-nowrap sticky top-0 z-10 bg-green-800" style={{ minWidth: 130 }}>Sejak</th>
              <th className="px-3 py-2 text-left whitespace-nowrap sticky top-0 z-10 bg-green-800" style={{ minWidth: 150 }}>Petugas</th>
              <th className="px-3 py-2 text-left whitespace-nowrap sticky top-0 z-10 bg-green-800" style={{ width: 180, minWidth: 180 }}>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={9} className="px-3 py-4 text-center">Memuat...</td></tr>}
            {!loading && !rows.length && <tr><td colSpan={9} className="px-3 py-4 text-center">Tidak ada data</td></tr>}
            {rows.map(x => (
              <tr key={x.IdSuket} className="border-t hover:bg-gray-50">
                <td className="px-3 py-2 font-mono text-xs whitespace-nowrap align-top">{x.NoSuket}</td>
                <td className="px-3 py-2 whitespace-nowrap align-top">{fmtTgl(x.TglSuketDate)}</td>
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
                <td className="px-3 py-2 whitespace-nowrap align-top">{fmtTgl(x.SejakDate || x.Sejak)}</td>
                <td className="px-3 py-2 break-words align-top">{x.Petugas || x.PetugasSuket}</td>
                <td className="px-3 py-2 whitespace-nowrap align-top">
                  <div className="flex gap-1">
                    <button onClick={() => setDetail(x)} className="bg-blue-600 text-white px-2 py-1 rounded text-xs">Detail</button>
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
            <h2 className="font-bold text-lg">Detail Suket - {detail.NoSuket}</h2>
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
            <p><b>Tanggal Suket:</b> {fmtTgl(detail.TglSuketDate)}</p>
            <p><b>Nama:</b> {detail.Nama} ({detail.Id}) - {detail.Gender}</p>
            <p><b>Tingkat:</b> {detail.Tingkat} | <b>Kelas:</b> {detail.Kelas} | <b>Kamar:</b> {detail.Kamar} | <b>Asrama:</b> {detail.Asrama}</p>
            <p><b>Asal:</b> {detail.Asal} | <b>Instansi:</b> {detail.Instansi}</p>
            <p><b>Jenis Sakit:</b> {detail.JenisSakit} ({detail.NoDataSakit})</p>
            <p><b>Sejak:</b> {fmtTgl(detail.SejakDate || detail.Sejak)}</p>
            <p><b>Keterangan Suket:</b> {detail.KetSuket}</p>
            <p><b>Riwayat:</b> {detail.Riwayat}</p>
            <p><b>Keterangan Orang Tua:</b> {detail.KetOrtu}</p>
            <p><b>Wali Kamar:</b> {detail.WaliKamar || '-'} | <b>Petugas:</b> {detail.Petugas || detail.PetugasSuket || '-'}</p>
            <button onClick={() => setDetail(null)} className="w-full bg-gray-200 py-2 rounded">Tutup</button>
          </div>
        </div>
      )}

      {hapusTarget && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" onClick={() => setHapusTarget(null)}>
          <div className="bg-white rounded shadow max-w-md w-full p-4 space-y-3" onClick={e => e.stopPropagation()}>
            <h2 className="font-bold">Hapus Data?</h2>
            <p className="text-sm">Yakin hapus <b>{hapusTarget.NoSuket}</b> - {hapusTarget.Nama}? Data akan tercatat di log hapus.</p>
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