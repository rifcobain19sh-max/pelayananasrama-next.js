'use client';
import { useEffect, useState } from 'react';

const API = 'https://api.pelayananasrama.my.id';

type Row = {
  IdIzinBerobat: number; NoIzinBerobat: string; TglBerangkatDate: string; JamBerangkat: string;
  Id: string; Nama: string; Gender: string; Tingkat: string; Kelas: string; Asal: string;
  Kamar: string; Asrama: string; Instansi: string; NoDataSakit: string; JenisSakit: string;
  Tujuan: string; Pejabat: string; Jabatan: string;
  TglKembaliDate?: string; JamKembali?: string; KembaliMode?: string;
  Ket?: string; KetIzinBerobat?: string; WaliKamar: string; Petugas?: string; PetugasIzinBerobat?: string;
};
type DataSakit = { NoDataSakit: string; JenisSakit: string };

const LIST_ASRAMA = ['Persahabatan', 'Al Madani', 'Al Musthafa', 'Al Fajr', 'Al Nur'];
const LIST_TINGKAT = ['Kelas 01', 'Kelas 02', 'Kelas 03', 'Kelas 04', 'Kelas 05', 'Kelas 06', 'Kelas 07', 'Kelas 08', 'Kelas 09', 'Kelas 10', 'Kelas 11', 'Kelas 12'];

const PEJABAT_PER_ASRAMA: Record<string, { nama: string; jabatan: string }[]> = {
  'Persahabatan': [
    { nama: 'Kepala Asrama Persahabatan', jabatan: 'Kepala Asrama' },
    { nama: 'Wali Asrama Persahabatan', jabatan: 'Wali Asrama' },
  ],
  'Al Madani': [
    { nama: 'Kepala Asrama Al Madani', jabatan: 'Kepala Asrama' },
    { nama: 'Wali Asrama Al Madani', jabatan: 'Wali Asrama' },
  ],
  'Al Musthafa': [
    { nama: 'Kepala Asrama Al Musthafa', jabatan: 'Kepala Asrama' },
    { nama: 'Wali Asrama Al Musthafa', jabatan: 'Wali Asrama' },
  ],
  'Al Fajr': [
    { nama: 'Kepala Asrama Al Fajr', jabatan: 'Kepala Asrama' },
    { nama: 'Wali Asrama Al Fajr', jabatan: 'Wali Asrama' },
  ],
  'Al Nur': [
    { nama: 'Kepala Asrama Al Nur', jabatan: 'Kepala Asrama' },
    { nama: 'Wali Asrama Al Nur', jabatan: 'Wali Asrama' },
  ],
};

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
  const d = new Date(iso + 'T00:00:00');
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
}

export default function DaftarAjuanBerobat() {
  const [admin, setAdmin] = useState({ petugas: '', level: '', asramaAdmin: '' });
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);
  const [pesan, setPesan] = useState('');
  const [asrama, setAsrama] = useState('');
  const [tingkat, setTingkat] = useState('');
  const [kelas, setKelas] = useState('');
  const [dari, setDari] = useState('');
  const [sampai, setSampai] = useState('');
  const [search, setSearch] = useState('');
  const [listSakit, setListSakit] = useState<DataSakit[]>([]);
  const [detail, setDetail] = useState<Row | null>(null);
  const [hapusTarget, setHapusTarget] = useState<Row | null>(null);
  const [editTarget, setEditTarget] = useState<Row | null>(null);
  const [eTujuan, setETujuan] = useState('');
  const [ePejabat, setEPejabat] = useState('');
  const [eJabatan, setEJabatan] = useState('');
  const [eJamBerangkat, setEJamBerangkat] = useState('');
  const [eKembaliMode, setEKembaliMode] = useState<'KEMBALI' | 'MENGINAP'>('KEMBALI');
  const [eJamKembali, setEJamKembali] = useState('');
  const [eKet, setEKet] = useState('');
  const [eNoDataSakit, setENoDataSakit] = useState('');
  const [eJenisSakit, setEJenisSakit] = useState('');

  useEffect(() => {
    const adm = getAdmin();
    setAdmin(adm);
    if (adm.level && adm.level !== 'CREATOR' && adm.asramaAdmin) setAsrama(adm.asramaAdmin);
    loadDataSakit();
  }, []);

  useEffect(() => { loadData(); }, [asrama, tingkat, kelas, dari, sampai]);

  async function loadDataSakit() {
    try {
      const r = await fetch(`${API}/api/data-sakit`);
      const j = await r.json();
      setListSakit(Array.isArray(j) ? j : []);
    } catch { setListSakit([]); }
  }

  async function loadData() {
    setLoading(true);
    try {
      const q = new URLSearchParams();
      if (asrama) q.set('asrama', asrama);
      if (tingkat) q.set('tingkat', tingkat);
      if (kelas.trim()) q.set('kelas', kelas.trim());
      if (dari) q.set('dari', dari);
      if (sampai) q.set('sampai', sampai);
      if (search.trim()) q.set('search', search.trim());
      const r = await fetch(`${API}/api/izin-berobat/filter?${q.toString()}`);
      const j = await r.json();
      if (!r.ok) { setPesan(j.error || 'Gagal load data'); setRows([]); return; }
      setRows(Array.isArray(j) ? j : []);
    } catch { setPesan('Gagal load data, cek koneksi API'); setRows([]); }
    finally { setLoading(false); }
  }

  function cari() { loadData(); }
  function resetFilter() {
    const adm = getAdmin();
    setTingkat(''); setKelas(''); setDari(''); setSampai(''); setSearch('');
    if (adm.level && adm.level !== 'CREATOR' && adm.asramaAdmin) setAsrama(adm.asramaAdmin);
    else setAsrama('');
    setTimeout(loadData, 50);
  }

  function bukaEdit(x: Row) {
    setEditTarget(x);
    setETujuan(x.Tujuan || '');
    setEPejabat(x.Pejabat || '');
    setEJabatan(x.Jabatan || '');
    setEJamBerangkat((x.JamBerangkat || '').slice(0, 5));
    const mode = (x.KembaliMode || '').toUpperCase().includes('MENGINAP') || !x.JamKembali ? 'MENGINAP' : 'KEMBALI';
    setEKembaliMode(mode as any);
    setEJamKembali((x.JamKembali || '').slice(0, 5));
    setEKet(x.Ket || x.KetIzinBerobat || '');
    setENoDataSakit(x.NoDataSakit || '');
    setEJenisSakit(x.JenisSakit || '');
  }

  function pilihPejabatEdit(nama: string) {
    setEPejabat(nama);
    if (!editTarget) return;
    const list = PEJABAT_PER_ASRAMA[editTarget.Asrama] || [];
    const f = list.find(v => v.nama === nama);
    if (f) setEJabatan(f.jabatan);
  }

  function pilihJenisEdit(no: string) {
    setENoDataSakit(no);
    const f = listSakit.find(v => v.NoDataSakit === no);
    setEJenisSakit(f ? f.JenisSakit : '');
  }

  async function simpanEdit() {
    if (!editTarget) return;
    if (!eTujuan.trim()) { setPesan('Isi Tujuan dulu'); return; }
    if (!ePejabat.trim()) { setPesan('Pilih Pejabat dulu'); return; }
    if (eKembaliMode === 'KEMBALI' && !eJamKembali) { setPesan('Isi Jam Kembali dulu, atau ganti ke Menginap'); return; }
    const adm = getAdmin();
    if (!adm.petugas) { setPesan('Login tidak ditemukan, silakan login ulang.'); return; }
    try {
      const r = await fetch(`${API}/api/izin-berobat/${encodeURIComponent(editTarget.NoIzinBerobat)}`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tujuan: eTujuan.trim(), pejabat: ePejabat.trim(), jabatan: eJabatan.trim(),
          jamBerangkat: eJamBerangkat, kembaliMode: eKembaliMode,
          jamKembali: eKembaliMode === 'KEMBALI' ? eJamKembali : '',
          ket: eKet, noDataSakit: eNoDataSakit, jenisSakit: eJenisSakit, petugas: adm.petugas,
        }),
      });
      const j = await r.json();
      if (!r.ok) { setPesan(j.error || 'Gagal simpan edit'); return; }
      setPesan(`Berhasil edit ${editTarget.NoIzinBerobat}`);
      setEditTarget(null); loadData();
    } catch { setPesan('Gagal simpan edit, cek koneksi API'); }
  }

  async function hapus() {
    if (!hapusTarget) return;
    const adm = getAdmin();
    if (!adm.petugas) { setPesan('Login tidak ditemukan, silakan login ulang.'); return; }
    try {
      const r = await fetch(`${API}/api/izin-berobat/${encodeURIComponent(hapusTarget.NoIzinBerobat)}?petugas=${encodeURIComponent(adm.petugas)}`, { method: 'DELETE' });
      const j = await r.json();
      if (!r.ok) { setPesan(j.error || 'Gagal hapus'); return; }
      setPesan(`Berhasil hapus ${hapusTarget.NoIzinBerobat}, tercatat di log.`);
      setHapusTarget(null); loadData();
    } catch { setPesan('Gagal hapus, cek koneksi API'); }
  }

  function cetak(x: Row) {
    const w = window.open('', '_blank');
    if (!w) return;
    const ket = x.Ket || x.KetIzinBerobat || '-';
    const petugas = x.Petugas || x.PetugasIzinBerobat || '-';
    w.document.write(`<html><head><title>Surat Izin Berobat ${x.NoIzinBerobat}</title><style>body{font-family:Arial;font-size:13px;padding:30px;max-width:650px;margin:auto}h3{text-align:center}table{width:100%;border-collapse:collapse}td{padding:4px;vertical-align:top}.ttd{margin-top:40px;display:flex;justify-content:space-between}</style></head><body><h3>SURAT IZIN BEROBAT</h3><p style="text-align:center">No: ${x.NoIzinBerobat}</p><p>Yang bertanda tangan di bawah ini, ${x.Pejabat} (${x.Jabatan}), memberikan izin berobat kepada:</p><table><tr><td width="140">Nama</td><td>: ${x.Nama}</td></tr><tr><td>NO INDUK</td><td>: ${x.Id}</td></tr><tr><td>Tingkat / Kelas</td><td>: ${x.Tingkat} / ${x.Kelas}</td></tr><tr><td>Kamar / Asrama</td><td>: ${x.Kamar} / ${x.Asrama}</td></tr><tr><td>Jenis Sakit</td><td>: ${x.JenisSakit}</td></tr><tr><td>Tujuan</td><td>: ${x.Tujuan}</td></tr><tr><td>Tanggal Berangkat</td><td>: ${fmtTgl(x.TglBerangkatDate)} jam ${x.JamBerangkat}</td></tr><tr><td>Kembali</td><td>: ${x.KembaliMode || ''} ${x.JamKembali ? `jam ${x.JamKembali}` : '(menginap / belum kembali)'}</td></tr><tr><td>Keterangan</td><td>: ${ket}</td></tr></table><p>Demikian surat ini dibuat untuk dipergunakan sebagaimana mestinya.</p><div class="ttd"><div>Petugas<br/><br/><br/>${petugas}</div><div>${x.Asrama}, ${fmtTgl(x.TglBerangkatDate)}<br/>${x.Jabatan}<br/><br/><br/>${x.Pejabat}</div></div><script>window.print()</script></body></html>`);
    w.document.close();
  }

  async function exportExcel() {
    if (!rows.length) { setPesan('Tidak ada data untuk di-export'); return; }
    try {
      const ExcelJS = (await import('exceljs')).default;
      const { saveAs } = await import('file-saver');
      const wb = new ExcelJS.Workbook();
      const ws = wb.addWorksheet('Ajuan Berobat');
      ws.mergeCells('A1:L1');
      ws.getCell('A1').value = 'DAFTAR AJUAN BEROBAT - PELAYANAN ASRAMA';
      ws.getCell('A1').font = { bold: true, size: 14 };
      ws.mergeCells('A2:L2');
      ws.getCell('A2').value = `Filter: Asrama=${asrama || 'Semua'} | Tingkat=${tingkat || 'Semua'} | Kelas=${kelas || 'Semua'} | Tanggal=${dari || '-'} s/d ${sampai || '-'} | Cari=${search || '-'}`;
      ws.getCell('A2').font = { size: 10, italic: true };
      ws.mergeCells('A3:L3');
      ws.getCell('A3').value = `Total: ${rows.length} data | Diexport: ${new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })} oleh ${admin.petugas || '-'}`;
      ws.getCell('A3').font = { size: 10 };
      ws.addRow(['No Ajuan', 'Tanggal Berangkat', 'Nama', 'ID', 'Tingkat', 'Kelas', 'Kamar', 'Asrama', 'Jenis Sakit', 'Tujuan', 'Kembali', 'Petugas']);
      const hr = ws.getRow(4);
      hr.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      hr.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF006100' } };
      rows.forEach(x => ws.addRow([x.NoIzinBerobat, fmtTgl(x.TglBerangkatDate), x.Nama, x.Id, x.Tingkat, x.Kelas, x.Kamar, x.Asrama, x.JenisSakit, x.Tujuan, x.JamKembali ? `Kembali ${x.JamKembali}` : 'Menginap', x.Petugas || x.PetugasIzinBerobat || '']));
      ws.columns.forEach(c => { c.width = 20; });
      ws.getColumn(3).width = 35;
      const buf = await wb.xlsx.writeBuffer();
      saveAs(new Blob([buf]), `Ajuan-Berobat-${new Date().toISOString().slice(0, 10)}.xlsx`);
    } catch { setPesan('Gagal export Excel, cek exceljs / file-saver'); }
  }

  function exportPDF() {
    if (!rows.length) { setPesan('Tidak ada data untuk di-export'); return; }
    const w = window.open('', '_blank');
    if (!w) return;
    const baris = rows.map(x => `<tr><td>${x.NoIzinBerobat}</td><td>${fmtTgl(x.TglBerangkatDate)} ${x.JamBerangkat}</td><td>${x.Nama}</td><td>${x.Id}</td><td>${x.Tingkat} ${x.Kelas}</td><td>${x.Kamar} / ${x.Asrama}</td><td>${x.JenisSakit}</td><td>${x.Tujuan}</td><td>${x.JamKembali || 'Menginap'}</td><td>${x.Petugas || x.PetugasIzinBerobat || ''}</td></tr>`).join('');
    w.document.write(`<html><head><title>Daftar Ajuan Berobat</title><style>table{border-collapse:collapse;width:100%;font-size:11px}th,td{border:1px solid #000;padding:4px}th{background:#006100;color:#fff}</style></head><body><h3>DAFTAR AJUAN BEROBAT</h3><p>Total: ${rows.length} data | Filter: Asrama=${asrama || 'Semua'} | Tingkat=${tingkat || 'Semua'} | Kelas=${kelas || 'Semua'}</p><table><thead><tr><th>No Ajuan</th><th>Tanggal</th><th>Nama</th><th>ID</th><th>Tingkat/Kelas</th><th>Kamar/Asrama</th><th>Jenis Sakit</th><th>Tujuan</th><th>Kembali</th><th>Petugas</th></tr></thead><tbody>${baris}</tbody></table><script>window.print()</script></body></html>`);
    w.document.close();
  }

  const asramaTerkunci = admin.level && admin.level !== 'CREATOR' && !!admin.asramaAdmin;
  const listPejabatEdit = editTarget ? (PEJABAT_PER_ASRAMA[editTarget.Asrama] || []) : [];

  return (
    <div className="p-4 max-w-7xl mx-auto space-y-4">
      <h1 className="text-xl font-bold">Daftar Ajuan Berobat</h1>
      {pesan && <div className="bg-yellow-100 border border-yellow-400 p-3 rounded text-sm">{pesan}</div>}

      <div className="bg-white rounded shadow p-4 grid grid-cols-2 md:grid-cols-4 gap-3">
        <div>
          <label className="text-sm font-medium">Asrama</label>
          <select value={asrama} onChange={e => setAsrama(e.target.value)} disabled={!!asramaTerkunci} className="w-full border rounded px-3 py-2 disabled:bg-gray-100">
            <option value="">Semua Asrama</option>
            {LIST_ASRAMA.map(x => <option key={x} value={x}>{x}</option>)}
          </select>
          {asramaTerkunci && <p className="text-xs text-gray-500">Dikunci Asrama {admin.asramaAdmin}</p>}
        </div>
        <div>
          <label className="text-sm font-medium">Tingkat</label>
          <select value={tingkat} onChange={e => setTingkat(e.target.value)} className="w-full border rounded px-3 py-2">
            <option value="">Semua Tingkat</option>
            {LIST_TINGKAT.map(x => <option key={x} value={x}>{x}</option>)}
          </select>
        </div>
        <div>
          <label className="text-sm font-medium">Kelas</label>
          <input value={kelas} onChange={e => setKelas(e.target.value)} placeholder="misal X.A / 8-B-05" className="w-full border rounded px-3 py-2" />
        </div>
        <div>
          <label className="text-sm font-medium">Dari Tanggal</label>
          <input type="date" value={dari} onChange={e => setDari(e.target.value)} className="w-full border rounded px-3 py-2" />
        </div>
        <div>
          <label className="text-sm font-medium">Sampai Tanggal</label>
          <input type="date" value={sampai} onChange={e => setSampai(e.target.value)} className="w-full border rounded px-3 py-2" />
        </div>
        <div className="md:col-span-2">
          <label className="text-sm font-medium">Cari Nama / ID / No Ajuan</label>
          <div className="flex gap-2">
            <input value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => e.key === 'Enter' && cari()} placeholder="Ketik nama / ID / No Ajuan" className="flex-1 border rounded px-3 py-2" />
            <button onClick={cari} className="bg-blue-600 text-white px-4 py-2 rounded">Cari</button>
            <button onClick={resetFilter} className="bg-gray-200 px-4 py-2 rounded">Reset</button>
          </div>
        </div>
      </div>

      <div className="flex gap-2">
        <button onClick={exportExcel} className="bg-green-700 text-white px-4 py-2 rounded text-sm">Export Excel</button>
        <button onClick={exportPDF} className="bg-red-700 text-white px-4 py-2 rounded text-sm">Export PDF</button>
        <span className="text-sm self-center">Total: {rows.length} data</span>
      </div>

      <div className="bg-white rounded shadow overflow-x-auto">
        <table className="w-full text-sm min-w-">
          <thead className="bg-green-800 text-white">
            <tr><th className="px-3 py-2 text-left">No Ajuan</th><th className="px-3 py-2 text-left">Tanggal Berangkat</th><th className="px-3 py-2 text-left">Nama / ID</th><th className="px-3 py-2 text-left">Tingkat / Kelas</th><th className="px-3 py-2 text-left">Kamar / Asrama</th><th className="px-3 py-2 text-left">Jenis Sakit</th><th className="px-3 py-2 text-left">Tujuan</th><th className="px-3 py-2 text-left">Kembali</th><th className="px-3 py-2 text-left">Aksi</th></tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={9} className="px-3 py-4 text-center">Memuat...</td></tr>}
            {!loading && !rows.length && <tr><td colSpan={9} className="px-3 py-4 text-center">Tidak ada data</td></tr>}
            {rows.map(x => (
              <tr key={x.IdIzinBerobat} className="border-t">
                <td className="px-3 py-2 font-mono text-xs">{x.NoIzinBerobat}</td>
                <td className="px-3 py-2">{fmtTgl(x.TglBerangkatDate)}<br />{x.JamBerangkat}</td>
                <td className="px-3 py-2"><b>{x.Nama}</b><br /><span className="text-xs text-gray-500">{x.Id}</span></td>
                <td className="px-3 py-2">{x.Tingkat}<br />{x.Kelas}</td>
                <td className="px-3 py-2">{x.Kamar}<br />{x.Asrama}</td>
                <td className="px-3 py-2">{x.JenisSakit}</td>
                <td className="px-3 py-2">{x.Tujuan}</td>
                <td className="px-3 py-2">{x.JamKembali ? `Kembali ${x.JamKembali}` : 'Menginap'}</td>
                <td className="px-3 py-2 whitespace-nowrap">
                  <button onClick={() => setDetail(x)} className="bg-blue-600 text-white px-2 py-1 rounded text-xs mr-1">Detail</button>
                  <button onClick={() => bukaEdit(x)} className="bg-yellow-500 text-white px-2 py-1 rounded text-xs mr-1">Edit</button>
                  <button onClick={() => cetak(x)} className="bg-green-600 text-white px-2 py-1 rounded text-xs mr-1">Cetak</button>
                  <button onClick={() => setHapusTarget(x)} className="bg-red-600 text-white px-2 py-1 rounded text-xs">Hapus</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {detail && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" onClick={() => setDetail(null)}>
          <div className="bg-white rounded shadow max-w-2xl w-full p-4 space-y-2 text-sm max-h- overflow-y-auto" onClick={e => e.stopPropagation()}>
            <h2 className="font-bold text-lg">Detail Ajuan - {detail.NoIzinBerobat}</h2>
            <p><b>Tanggal Berangkat:</b> {fmtTgl(detail.TglBerangkatDate)} {detail.JamBerangkat}</p>
            <p><b>Nama:</b> {detail.Nama} ({detail.Id}) - {detail.Gender}</p>
            <p><b>Tingkat:</b> {detail.Tingkat} | <b>Kelas:</b> {detail.Kelas} | <b>Kamar:</b> {detail.Kamar} | <b>Asrama:</b> {detail.Asrama}</p>
            <p><b>Asal:</b> {detail.Asal} | <b>Instansi:</b> {detail.Instansi}</p>
            <p><b>Jenis Sakit:</b> {detail.JenisSakit} ({detail.NoDataSakit})</p>
            <p><b>Tujuan:</b> {detail.Tujuan}</p>
            <p><b>Pejabat:</b> {detail.Pejabat} ({detail.Jabatan})</p>
            <p><b>Kembali:</b> {detail.KembaliMode || ''} {detail.JamKembali ? `jam ${detail.JamKembali}` : 'menginap / belum kembali'}</p>
            <p><b>Keterangan:</b> {detail.Ket || detail.KetIzinBerobat || '-'}</p>
            <p><b>Wali Kamar:</b> {detail.WaliKamar || '-'} | <b>Petugas:</b> {detail.Petugas || detail.PetugasIzinBerobat || '-'}</p>
            <button onClick={() => setDetail(null)} className="w-full bg-gray-200 py-2 rounded">Tutup</button>
          </div>
        </div>
      )}

      {editTarget && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" onClick={() => setEditTarget(null)}>
          <div className="bg-white rounded shadow max-w-2xl w-full p-4 space-y-3 text-sm max-h- overflow-y-auto" onClick={e => e.stopPropagation()}>
            <h2 className="font-bold text-lg">Edit Ajuan - {editTarget.NoIzinBerobat}</h2>
            <p className="text-gray-500">No Ajuan, Nama, ID, Tanggal Berangkat tidak bisa diubah. Yang bisa diubah cuma data di bawah ini.</p>
            <div>
              <label className="font-medium">Jenis Sakit</label>
              <select value={eNoDataSakit} onChange={e => pilihJenisEdit(e.target.value)} className="w-full border rounded px-3 py-2">
                <option value="">-- Pilih Jenis Sakit --</option>
                {listSakit.map(v => <option key={v.NoDataSakit} value={v.NoDataSakit}>{v.NoDataSakit} - {v.JenisSakit}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="font-medium">Jam Berangkat</label><input type="time" value={eJamBerangkat} onChange={e => setEJamBerangkat(e.target.value)} className="w-full border rounded px-3 py-2" /></div>
              <div><label className="font-medium">Tujuan</label><input value={eTujuan} onChange={e => setETujuan(e.target.value)} className="w-full border rounded px-3 py-2" /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-medium">Pejabat ({editTarget.Asrama})</label>
                <select value={ePejabat} onChange={e => pilihPejabatEdit(e.target.value)} className="w-full border rounded px-3 py-2">
                  <option value="">-- Pilih Pejabat --</option>
                  {listPejabatEdit.map(v => <option key={v.nama} value={v.nama}>{v.nama}</option>)}
                </select>
              </div>
              <div><label className="font-medium">Jabatan</label><input value={eJabatan} onChange={e => setEJabatan(e.target.value)} className="w-full border rounded px-3 py-2" /></div>
            </div>
            <div>
              <label className="font-medium">Kembali</label>
              <div className="flex gap-4 mt-1">
                <label className="flex gap-2 items-center"><input type="radio" checked={eKembaliMode === 'KEMBALI'} onChange={() => setEKembaliMode('KEMBALI')} /> Kembali Hari Ini</label>
                <label className="flex gap-2 items-center"><input type="radio" checked={eKembaliMode === 'MENGINAP'} onChange={() => setEKembaliMode('MENGINAP')} /> Menginap / Belum Kembali</label>
              </div>
              {eKembaliMode === 'KEMBALI' && <input type="time" value={eJamKembali} onChange={e => setEJamKembali(e.target.value)} className="w-full border rounded px-3 py-2 mt-2" />}
            </div>
            <div><label className="font-medium">Keterangan</label><textarea value={eKet} onChange={e => setEKet(e.target.value)} rows={3} className="w-full border rounded px-3 py-2" /></div>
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
            <p className="text-sm">Yakin hapus <b>{hapusTarget.NoIzinBerobat}</b> - {hapusTarget.Nama}? Data akan tercatat di log hapus.</p>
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