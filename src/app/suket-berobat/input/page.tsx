'use client';
import { useEffect, useState } from 'react';

const API = 'https://api.pelayananasrama.my.id';

type Siswa = {
  ID: string; Nama: string; Gender: string; Kamar: string; Asrama: string;
  Instansi: string; Tingkat: string; Kelas: string; Asal: string;
  WaliKamar?: string; WaliKelas?: string; url_foto?: string;
};
type DataSakit = { NoDataSakit: string; JenisSakit: string };

function getTodayLocal() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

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

export default function InputSuketBerobat() {
  const [id, setId] = useState('');
  const [siswa, setSiswa] = useState<Siswa | null>(null);
  const [cariLoading, setCariLoading] = useState(false);
  const [listSakit, setListSakit] = useState<DataSakit[]>([]);
  const [noDataSakit, setNoDataSakit] = useState('');
  const [jenisSakit, setJenisSakit] = useState('');
  const [tanggal] = useState(getTodayLocal());
  // 4 field wajib Suket, semua harus diisi, nggak boleh kosong kayak desktop
  const [ketSuket, setKetSuket] = useState('');
  const [riwayat, setRiwayat] = useState('');
  const [ketOrtu, setKetOrtu] = useState('');
  const [sejak, setSejak] = useState('');
  const [simpanLoading, setSimpanLoading] = useState(false);
  const [pesan, setPesan] = useState('');

  useEffect(() => { loadDataSakit(); }, []);

  async function loadDataSakit() {
    try {
      const r = await fetch(`${API}/api/data-sakit`);
      const j = await r.json();
      setListSakit(Array.isArray(j) ? j : []);
    } catch { setListSakit([]); }
  }

  async function cariSiswa() {
    if (!id.trim()) { setPesan('Isi NO INDUK dulu'); return; }
    setCariLoading(true); setPesan(''); setSiswa(null);
    try {
      const r = await fetch(`${API}/api/pelanggaran/siswa/${id.trim()}`);
      const j = await r.json();
      if (!r.ok) { setPesan(j.error || 'Siswa tidak ditemukan'); return; }
      const adm = getAdmin();
      if (adm.level && adm.level !== 'CREATOR' && adm.asramaAdmin && j.Asrama && j.Asrama !== adm.asramaAdmin) {
        setPesan(`Anda tidak berhak menyimpan data santri dari asrama lain! Siswa ini Asrama ${j.Asrama}, login Anda Asrama ${adm.asramaAdmin}.`);
        return;
      }
      setSiswa(j);
    } catch { setPesan('Gagal cari siswa, cek koneksi API'); }
    finally { setCariLoading(false); }
  }

  function pilihJenis(no: string) {
    setNoDataSakit(no);
    const found = listSakit.find(x => x.NoDataSakit === no);
    setJenisSakit(found ? found.JenisSakit : '');
  }

  async function simpan() {
    if (!siswa) { setPesan('Cari siswa dulu'); return; }
    if (!noDataSakit) { setPesan('Pilih Jenis Sakit dulu'); return; }
    if (!ketSuket.trim()) { setPesan('Isi Keterangan Suket dulu, wajib diisi'); return; }
    if (!riwayat.trim()) { setPesan('Isi Riwayat dulu, wajib diisi'); return; }
    if (!ketOrtu.trim()) { setPesan('Isi Keterangan Orang Tua dulu, wajib diisi'); return; }
    if (!sejak) { setPesan('Isi Sejak Tanggal dulu, wajib diisi'); return; }
    const adm = getAdmin();
    if (!adm.petugas) { setPesan('Login tidak ditemukan, silakan login ulang. Petugas tidak boleh kosong.'); return; }
    if (adm.level && adm.level !== 'CREATOR' && adm.asramaAdmin && siswa.Asrama !== adm.asramaAdmin) {
      setPesan('Anda tidak berhak menyimpan data santri dari asrama lain!'); return;
    }
    setSimpanLoading(true); setPesan('');
    try {
      // Nomor NNN/SK-Tingkat-Asrama/DDMMYY dihitung SP sp_SimpanSuket, kumulatif per prefix, frontend nggak bikin nomor
      const r = await fetch(`${API}/api/suket/input`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tanggal,
          id: siswa.ID, nama: siswa.Nama, gender: siswa.Gender,
          tingkat: siswa.Tingkat, kelas: siswa.Kelas, asal: siswa.Asal,
          kamar: siswa.Kamar, asrama: siswa.Asrama, instansi: siswa.Instansi,
          noDataSakit, jenisSakit,
          ketSuket: ketSuket.trim(), riwayat: riwayat.trim(), ketOrtu: ketOrtu.trim(), sejak,
          waliKamar: siswa.WaliKamar || '', petugas: adm.petugas,
        }),
      });
      const j = await r.json();
      if (!r.ok) { setPesan(j.error || 'Gagal simpan'); return; }
      setPesan(`Berhasil disimpan, No Suket: ${j.noSuket || j.NoSuket || j.noEntry || '-'}`);
      setKetSuket(''); setRiwayat(''); setKetOrtu(''); setSejak(''); setNoDataSakit(''); setJenisSakit('');
    } catch { setPesan('Gagal simpan, cek koneksi API'); }
    finally { setSimpanLoading(false); }
  }

  function inputLagi() {
    setId(''); setSiswa(null); setKetSuket(''); setRiwayat(''); setKetOrtu(''); setSejak(''); setNoDataSakit(''); setJenisSakit(''); setPesan('');
  }

  const fotoUrl = siswa?.url_foto
    ? (siswa.url_foto.startsWith('http') ? siswa.url_foto : `${API}/${siswa.url_foto}`)
    : `${API}/api/pelanggaran/siswa/${siswa?.ID}/foto`;

  const [ty, tm, td] = tanggal.split('-');
  const tanggalTampil = `${td}/${tm}/${ty}`;

  return (
    <div className="p-4 max-w-4xl mx-auto space-y-4">
      <h1 className="text-xl font-bold">Input Suket Berobat</h1>
      {pesan && <div className="bg-yellow-100 border border-yellow-400 p-3 rounded text-sm">{pesan}</div>}

      <div className="bg-white rounded shadow p-4 space-y-3">
        <h2 className="font-bold">1. Cari Pelajar</h2>
        <div className="flex gap-2">
          <input value={id} onChange={e => setId(e.target.value.toUpperCase())} onKeyDown={e => e.key === 'Enter' && cariSiswa()}
            placeholder="Ketik NO INDUK, misal D20250068" className="flex-1 border rounded px-3 py-2 uppercase" />
          <button onClick={cariSiswa} disabled={cariLoading} className="bg-blue-600 text-white px-4 py-2 rounded">
            {cariLoading ? 'Mencari...' : 'Cari'}
          </button>
        </div>
        {siswa && (
          <div className="bg-red-50 border border-red-300 rounded p-3 flex flex-col sm:flex-row gap-4">
            <img src={fotoUrl} alt={siswa.Nama} className="w-40 h-52 sm:w-24 sm:h-32 object-cover rounded border bg-white mx-auto sm:mx-0"
              onError={e => { (e.target as HTMLImageElement).src = '/Icon_no_Foto.png'; }} />
            <div className="text-sm space-y-1">
              <p><b>NO INDUK:</b> {siswa.ID}</p>
              <p><b>Nama:</b> {siswa.Nama}</p>
              <p><b>Kamar:</b> {siswa.Kamar} | <b>Asrama:</b> {siswa.Asrama}</p>
              <p><b>Tingkat:</b> {siswa.Tingkat} | <b>Kelas:</b> {siswa.Kelas}</p>
              <p><b>Asal:</b> {siswa.Asal} | <b>Gender:</b> {siswa.Gender}</p>
              <p><b>Wali Kamar:</b> {siswa.WaliKamar || '-'}</p>
            </div>
          </div>
        )}
      </div>

      <div className="bg-white rounded shadow p-4 space-y-3">
        <h2 className="font-bold">2. Data Suket Berobat</h2>
        <div className="bg-gray-50 border rounded px-3 py-2 text-sm">
          <b>Tanggal Suket:</b> {tanggalTampil} <span className="text-gray-500">(otomatis hari ini)</span><br />
          <b>Nomor Suket:</b> <span className="text-gray-500">dibuat otomatis SP format NNN/SK-Tingkat-Asrama/DDMMYY, kumulatif per prefix</span>
        </div>
        <div>
          <label className="text-sm font-medium">Jenis Sakit (dari TBL_DATA_SAKIT)</label>
          <select value={noDataSakit} onChange={e => pilihJenis(e.target.value)} className="w-full border rounded px-3 py-2">
            <option value="">-- Pilih Jenis Sakit --</option>
            {listSakit.map(x => <option key={x.NoDataSakit} value={x.NoDataSakit}>{x.NoDataSakit} - {x.JenisSakit}</option>)}
          </select>
        </div>
        <div>
          <label className="text-sm font-medium">Keterangan Suket * <span className="text-red-500">wajib</span></label>
          <textarea value={ketSuket} onChange={e => setKetSuket(e.target.value)} rows={3} placeholder="misal Dinyatakan sakit dan perlu istirahat..."
            className="w-full border rounded px-3 py-2" />
        </div>
        <div>
          <label className="text-sm font-medium">Riwayat * <span className="text-red-500">wajib</span></label>
          <textarea value={riwayat} onChange={e => setRiwayat(e.target.value)} rows={3} placeholder="Riwayat sakit / keluhan sebelumnya..."
            className="w-full border rounded px-3 py-2" />
        </div>
        <div>
          <label className="text-sm font-medium">Keterangan Orang Tua * <span className="text-red-500">wajib</span></label>
          <textarea value={ketOrtu} onChange={e => setKetOrtu(e.target.value)} rows={3} placeholder="Keterangan / persetujuan orang tua..."
            className="w-full border rounded px-3 py-2" />
        </div>
        <div>
          <label className="text-sm font-medium">Sejak Tanggal * <span className="text-red-500">wajib</span></label>
          <input type="date" value={sejak} onChange={e => setSejak(e.target.value)} className="w-full border rounded px-3 py-2" />
          <p className="text-xs text-gray-500">Tanggal mulai sakit / sejak kapan sakit.</p>
        </div>
        <p className="text-xs text-gray-500">Suket nggak pakai Pejabat / Jabatan / Tujuan / Berangkat / Kembali, samain kayak desktop.</p>
      </div>

      <button onClick={simpan} disabled={simpanLoading || !siswa}
        className="w-full bg-red-600 text-white font-bold py-3 rounded disabled:bg-gray-400">
        {simpanLoading ? 'Menyimpan...' : 'SIMPAN SUKET BEROBAT'}
      </button>
      {siswa && (
        <button onClick={inputLagi} className="w-full bg-gray-200 font-bold py-2 rounded text-sm">
          Input Siswa Lain
        </button>
      )}
    </div>
  );
}