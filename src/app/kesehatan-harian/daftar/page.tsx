'use client';
import { useEffect, useState } from 'react';

const API = 'https://api.pelayananasrama.my.id';

type Row = {
  IdSiswaSakit: number; TglSakitDate: string; NoEntrySiswaSakit: string; NoUrut: number;
  Id: string; Nama: string; Gender: string; Tingkat: string; Kelas: string; Asal: string;
  Kamar: string; Asrama: string; Instansi: string; NoDataSakit: string; JenisSakit: string;
  TglSiswaSakit: string; JamSiswaSakit: string; KetSiswaSakit: string;
  WaliKamar: string; PetugasSiswaSakit: string; HariSakit: number;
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

export default function DaftarKesehatanHarian() {
  const [admin, setAdmin] = useState({ petugas: '', level: '', asramaAdmin: '' });
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);
  const [pesan, setPesan] = useState('');
  const [asrama, setAsrama] = useState('');
  const [tingkat, setTingkat] = useState('');
  const [kelas, setKelas] = useState('');
  const [jenisSakit, setJenisSakit] = useState('');
  const [dari, setDari] = useState('');
  const [sampai, setSampai] = useState('');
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

  async function loadData() {
    setLoading(true);
    try {
      const q = new URLSearchParams();
      if (asrama) q.set('asrama', asrama);
      if (tingkat) q.set('tingkat', tingkat);
      if (kelas.trim()) q.set('kelas', kelas.trim());
      if (jenisSakit) q.set('jenisSakit', jenisSakit);
      if (dari) q.set('dari', dari);
      if (sampai) q.set('sampai', sampai);
      if (search.trim()) q.set('search', search.trim());
      const r = await fetch(`${API}/api/siswa-sakit/filter?${q.toString()}`);
      const j = await r.json();
      if (!r.ok) { setPesan(j.error || 'Gagal load data'); setRows([]); return; }
      setRows(Array.isArray(j) ? j : []);
    } catch { setPesan('Gagal load data, cek koneksi API'); setRows([]); }
    finally { setLoading(false); }
  }

  function cari() { loadData(); }
  function resetFilter() {
    const adm = getAdmin();
    setTingkat(''); setKelas(''); setJenisSakit(''); setDari(''); setSampai(''); setSearch('');
    if (adm.level && adm.level !== 'CREATOR' && adm.asramaAdmin) setAsrama(adm.asramaAdmin);
    else setAsrama('');
    setTimeout(loadData, 50);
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
    ws.getCell('A6').value = `Filter: Asrama=${asrama || 'Semua'} | Tingkat=${tingkat || 'Semua'} | Kelas=${kelas || 'Semua'} | Jenis=${jenisSakit || 'Semua'} | Tanggal=${dari || '-'} s/d ${sampai || '-'} | Cari=${search || '-'}`;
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

function exportPDF() {
  if (!rows.length) { setPesan('Tidak ada data untuk di-export'); return; }
  const w = window.open('', '_blank');
  if (!w) return;
  const baseUrl = window.location.origin;
  const now = new Date();
  const waktuCetak = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0') + ':' + String(now.getSeconds()).padStart(2, '0');
  const tglExport = fmtTgl(now.toISOString().slice(0, 10));
  const baris = rows.map((x, i) => `<tr><td class="center">${i + 1}</td><td class="mono">${x.NoEntrySiswaSakit}</td><td>${fmtTgl(x.TglSakitDate)}</td><td><b>${x.Nama}</b><br/><span class="kecil">${x.Id}</span></td><td>${x.Tingkat}<br/>${x.Kelas}</td><td>${x.Kamar}<br/>${x.Asrama}</td><td><span class="badge">${x.JenisSakit}</span></td><td class="center">Hari ke-${x.HariSakit}</td><td>${x.KetSiswaSakit || '-'}</td><td>${x.PetugasSiswaSakit || ''}</td></tr>`).join('');
  const html = '<html><head><title>Daftar Kesehatan Harian</title><style>'
    + '@page{size:A4 landscape;margin:14mm}'
    + 'body{font-family:Times New Roman,Times,serif;font-size:12px;padding:0;max-width:1100px;margin:auto;color:#1a1a1a}'
    + '.kop{display:flex;align-items:center;justify-content:space-between;gap:12px}'
    + '.kop img{width:72px;height:72px;object-fit:contain}'
    + '.kop-tengah{flex:1;text-align:center}'
    + '.yayasan{color:#006100;font-weight:bold;font-size:18px;line-height:1.2}'
    + '.asrama{color:#006100;font-weight:bold;font-size:14px;letter-spacing:1px}'
    + '.alamat{color:#006100;font-size:11px}'
    + '.garis{border-top:3px double #006100;margin:10px 0 14px}'
    + '.center{text-align:center}'
    + '.judul{font-weight:bold;font-size:16px;letter-spacing:1px;color:#006100}'
    + '.subjudul{font-size:11px;color:#555;margin:4px 0 10px}'
    + '.info{display:flex;justify-content:space-between;align-items:center;background:#eef6ee;border:1px solid #c8e0c8;border-radius:8px;padding:8px 12px;margin-bottom:12px;font-size:12px}'
    + '.info b{color:#006100}'
    + '.table-wrap{border:1px solid #006100;border-radius:10px;overflow:hidden}'
    + 'table{border-collapse:collapse;width:100%;font-size:11.5px}'
    + 'thead th{background:#006100;color:#fff;padding:9px 7px;text-align:left;font-weight:bold;text-transform:uppercase;font-size:10.5px;letter-spacing:.4px}'
    + 'thead th.center{text-align:center}'
    + 'tbody td{padding:7px;border-bottom:1px solid #e2e8e2;vertical-align:top}'
    + 'tbody tr:nth-child(even){background:#f3f8f3}'
    + 'tbody tr:last-child td{border-bottom:none}'
    + '.mono{font-family:monospace;font-size:11px}'
    + '.kecil{font-size:10px;color:#666}'
    + '.badge{display:inline-block;background:#e6f3e6;color:#006100;border:1px solid #bcd8bc;border-radius:20px;padding:2px 8px;font-size:11px;white-space:nowrap}'
    + '.ttd{margin-top:22px;text-align:right}.ttd-kanan{display:inline-block;text-align:left;min-width:240px;line-height:1.5}'
    + '.ttd-nama{margin-top:52px;font-weight:bold;border-bottom:1px solid #000;display:inline-block;padding-bottom:2px}'
    + '.waktu{font-size:11px;font-style:italic;margin-top:12px;text-align:right;color:#555}'
    + '@media print{body{padding:0}.info{-webkit-print-color-adjust:exact;print-color-adjust:exact}thead th{-webkit-print-color-adjust:exact;print-color-adjust:exact}tbody tr:nth-child(even){-webkit-print-color-adjust:exact;print-color-adjust:exact}}'
    + '</style></head><body>'
    + '<div class="kop"><img src="' + baseUrl + '/logo-ypi.png" /><div class="kop-tengah"><div>بسم الله الرحمن الرحيم</div><div class="yayasan">YAYASAN PESANTREN INDONESIA<br/>MA\'HAD AL-ZAYTUN</div><div class="asrama">ASRAMA ' + (asrama || 'SEMUA').toUpperCase() + '</div><div class="alamat">Alamat : Blok Sandrem, Kel. Mejarjaya, Kec. Gantar, Indramayu, Indonesia, 45264</div></div><img src="' + baseUrl + '/logo-mahad.png" /></div>'
    + '<div class="garis"></div><div class="center judul">DAFTAR KESEHATAN HARIAN</div>'
    + '<div class="center subjudul">Perkhidmatan Kesehatan Asrama — Pelayanan Asrama</div>'
    + '<div class="info"><span>Total : <b>' + rows.length + ' data</b> &nbsp;|&nbsp; Asrama : <b>' + (asrama || 'Semua') + '</b> &nbsp;|&nbsp; Tingkat : <b>' + (tingkat || 'Semua') + '</b> &nbsp;|&nbsp; Jenis : <b>' + (jenisSakit || 'Semua') + '</b></span><span>Tanggal Export : <b>' + tglExport + '</b></span></div>'
    + '<div class="table-wrap"><table><thead><tr><th class="center">No</th><th>No Entry</th><th>Tanggal</th><th>Nama / ID</th><th>Tingkat / Kelas</th><th>Kamar / Asrama</th><th>Jenis Sakit</th><th class="center">Hari</th><th>Keterangan</th><th>Petugas</th></tr></thead><tbody>' + baris + '</tbody></table></div>'
    + '<div class="ttd"><div class="ttd-kanan">Al-Zaytun, ' + tglExport + '<br/>Petugas UKA ' + (asrama || '') + '<br/><div class="ttd-nama">' + (admin.petugas || '-') + '</div></div></div>'
    + '<div class="waktu">Waktu Cetak : ' + waktuCetak + ' &nbsp;|&nbsp; Dicetak oleh ' + (admin.petugas || '-') + '</div>'
    + '<script>setTimeout(()=>window.print(), 600)</script></body></html>';
  w.document.write(html);
  w.document.close();
}

  const asramaTerkunci = admin.level && admin.level !== 'CREATOR' && !!admin.asramaAdmin;

  return (
    <div className="p-4 max-w-7xl mx-auto space-y-4">
      <h1 className="text-xl font-bold">Daftar Kesehatan Harian</h1>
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
          <label className="text-sm font-medium">Jenis Sakit</label>
          <select value={jenisSakit} onChange={e => setJenisSakit(e.target.value)} className="w-full border rounded px-3 py-2">
            <option value="">Semua Jenis</option>
            {listSakit.map(x => <option key={x.NoDataSakit} value={x.JenisSakit}>{x.JenisSakit}</option>)}
          </select>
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
          <label className="text-sm font-medium">Cari Nama / ID / No Entry</label>
          <div className="flex gap-2">
            <input value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => e.key === 'Enter' && cari()} placeholder="Ketik nama / ID / No Entry" className="flex-1 border rounded px-3 py-2" />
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
            <tr><th className="px-3 py-2 text-left">No Entry</th><th className="px-3 py-2 text-left">Tanggal</th><th className="px-3 py-2 text-left">Nama / ID</th><th className="px-3 py-2 text-left">Tingkat / Kelas</th><th className="px-3 py-2 text-left">Kamar / Asrama</th><th className="px-3 py-2 text-left">Jenis Sakit</th><th className="px-3 py-2 text-left">Hari</th><th className="px-3 py-2 text-left">Petugas</th><th className="px-3 py-2 text-left sticky right-0 bg-green-800 z-10 shadow-[-2px_0_5px_rgba(0,0,0,0.2)]">Aksi</th></tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={9} className="px-3 py-4 text-center">Memuat...</td></tr>}
            {!loading && !rows.length && <tr><td colSpan={9} className="px-3 py-4 text-center">Tidak ada data</td></tr>}
            {rows.map(x => (
              <tr key={x.IdSiswaSakit} className="border-t">
                <td className="px-3 py-2 font-mono text-xs">{x.NoEntrySiswaSakit}</td>
                <td className="px-3 py-2">{fmtTgl(x.TglSakitDate)}</td>
                <td className="px-3 py-2"><b>{x.Nama}</b><br /><span className="text-xs text-gray-500">{x.Id}</span></td>
                <td className="px-3 py-2">{x.Tingkat}<br />{x.Kelas}</td>
                <td className="px-3 py-2">{x.Kamar}<br />{x.Asrama}</td>
                <td className="px-3 py-2">{x.JenisSakit}</td>
                <td className="px-3 py-2">Hari ke-{x.HariSakit}</td>
                <td className="px-3 py-2">{x.PetugasSiswaSakit}</td>
                <td className="px-3 py-2 whitespace-nowrap sticky right-0 bg-white z-10 shadow-[-2px_0_5px_rgba(0,0,0,0.1)]">
                  <button onClick={() => setDetail(x)} className="bg-blue-600 text-white px-2 py-1 rounded text-xs mr-1">Detail</button>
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
            <h2 className="font-bold text-lg">Detail Kesehatan - {detail.NoEntrySiswaSakit}</h2>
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