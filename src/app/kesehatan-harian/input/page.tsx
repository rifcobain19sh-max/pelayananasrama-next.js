'use client';
import { useEffect, useState } from 'react';

const API = 'https://api.pelayananasrama.my.id';

type Siswa = {
  ID: string; Nama: string; Gender: string; Kamar: string; Asrama: string;
  Instansi: string; Tingkat: string; Kelas: string; Asal: string;
  WaliKamar?: string; WaliKelas?: string; url_foto?: string;
};
type DataSakit = { NoDataSakit: string; JenisSakit: string };

export default function InputKesehatanHarian() {
  const [id, setId] = useState('');
  const [siswa, setSiswa] = useState<Siswa | null>(null);
  const [cariLoading, setCariLoading] = useState(false);
  const [listSakit, setListSakit] = useState<DataSakit[]>([]);
  const [noDataSakit, setNoDataSakit] = useState('');
  const [jenisSakit, setJenisSakit] = useState('');
  const [ket, setKet] = useState('');
  const [hariSakit, setHariSakit] = useState(1);
  const [tanggal, setTanggal] = useState(new Date().toISOString().slice(0, 10));
  const [simpanLoading, setSimpanLoading] = useState(false);
  const [pesan, setPesan] = useState('');

  // Form tambah jenis sakit baru
  const [newKode, setNewKode] = useState('');
  const [newJenis, setNewJenis] = useState('');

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
      setSiswa(j);
    } catch { setPesan('Gagal cari siswa, cek koneksi API'); }
    finally { setCariLoading(false); }
  }

  function pilihJenis(no: string) {
    setNoDataSakit(no);
    const found = listSakit.find(x => x.NoDataSakit === no);
    setJenisSakit(found ? found.JenisSakit : '');
  }

  async function tambahJenisSakit() {
    if (!newKode.trim() || !newJenis.trim()) { setPesan('Kode + Jenis Sakit wajib diisi'); return; }
    try {
      const r = await fetch(`${API}/api/data-sakit`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ NoDataSakit: newKode.trim(), JenisSakit: newJenis.trim() }),
      });
      const j = await r.json();
      if (!r.ok) { setPesan(j.error || 'Gagal tambah jenis sakit'); return; }
      setNewKode(''); setNewJenis(''); await loadDataSakit(); setPesan('Jenis Sakit baru berhasil ditambah');
    } catch { setPesan('Gagal tambah jenis sakit'); }
  }

  async function simpan() {
    if (!siswa) { setPesan('Cari siswa dulu'); return; }
    if (!noDataSakit) { setPesan('Pilih Jenis Sakit dulu'); return; }
    setSimpanLoading(true); setPesan('');
    try {
      const adminRaw = localStorage.getItem('admin') || localStorage.getItem('user') || '{}';
      let petugas = '';
      try { const a = JSON.parse(adminRaw); petugas = a.NamaAdmin || a.namaAdmin || a.KodeAdmin || ''; } catch {}
      const r = await fetch(`${API}/api/siswa-sakit/input`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tanggal, id: siswa.ID, nama: siswa.Nama, gender: siswa.Gender,
          tingkat: siswa.Tingkat, kelas: siswa.Kelas, asal: siswa.Asal,
          kamar: siswa.Kamar, asrama: siswa.Asrama, instansi: siswa.Instansi,
          noDataSakit, jenisSakit, ketSiswaSakit: ket,
          waliKamar: siswa.WaliKamar || '', petugas,
          hariSakit: Number(hariSakit) || 1,
        }),
      });
      const j = await r.json();
      if (!r.ok) { setPesan(j.error || 'Gagal simpan'); return; }
      setPesan(`Berhasil disimpan, No Entry: ${j.noEntry}`);
      setKet(''); setHariSakit(1); setNoDataSakit(''); setJenisSakit('');
    } catch { setPesan('Gagal simpan, cek koneksi API'); }
    finally { setSimpanLoading(false); }
  }

  const fotoUrl = siswa?.url_foto
    ? (siswa.url_foto.startsWith('http') ? siswa.url_foto : `${API}/${siswa.url_foto}`)
    : `${API}/api/pelanggaran/siswa/${siswa?.ID}/foto`;

  return (
    <div className="p-4 max-w-4xl mx-auto space-y-4">
      <h1 className="text-xl font-bold">Input Kesehatan Harian</h1>
      {pesan && <div className="bg-yellow-100 border border-yellow-400 p-3 rounded text-sm">{pesan}</div>}

      {/* CARD 1 - CARI SANTRI */}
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
          <div className="bg-red-50 border border-red-300 rounded p-3 flex gap-4">
            <img src={fotoUrl} alt={siswa.Nama} className="w-24 h-32 object-cover rounded border bg-white"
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

      {/* CARD 2 - DATA SAKIT */}
      <div className="bg-white rounded shadow p-4 space-y-3">
        <h2 className="font-bold">2. Data Sakit</h2>
        <div>
          <label className="text-sm font-medium">Tanggal Sakit</label>
          <input type="date" value={tanggal} onChange={e => setTanggal(e.target.value)} className="w-full border rounded px-3 py-2" />
        </div>
        <div>
          <label className="text-sm font-medium">Jenis Sakit (dari TBL_DATA_SAKIT)</label>
          <select value={noDataSakit} onChange={e => pilihJenis(e.target.value)} className="w-full border rounded px-3 py-2">
            <option value="">-- Pilih Jenis Sakit --</option>
            {listSakit.map(x => <option key={x.NoDataSakit} value={x.NoDataSakit}>{x.NoDataSakit} - {x.JenisSakit}</option>)}
          </select>
        </div>
        <div className="flex gap-2 items-end">
          <div className="flex-1">
            <label className="text-sm">Kode Baru</label>
            <input value={newKode} onChange={e => setNewKode(e.target.value.toUpperCase())} placeholder="S010" className="w-full border rounded px-3 py-2 uppercase" />
          </div>
          <div className="flex-[2]">
            <label className="text-sm">Jenis Sakit Baru</label>
            <input value={newJenis} onChange={e => setNewJenis(e.target.value)} placeholder="Misal: Sakit Gigi" className="w-full border rounded px-3 py-2" />
          </div>
          <button onClick={tambahJenisSakit} className="bg-green-600 text-white px-3 py-2 rounded text-sm">+ Tambah</button>
        </div>
        <div>
          <label className="text-sm font-medium">Keterangan Sakit</label>
          <textarea value={ket} onChange={e => setKet(e.target.value)} rows={3} placeholder="Keluhan / keterangan tambahan..."
            className="w-full border rounded px-3 py-2" />
        </div>
        <div>
          <label className="text-sm font-medium">Hari Sakit ke-</label>
          <input type="number" min={1} value={hariSakit} onChange={e => setHariSakit(Number(e.target.value))} className="w-full border rounded px-3 py-2" />
        </div>
      </div>

      {/* CARD 3 - SIMPAN */}
      <button onClick={simpan} disabled={simpanLoading || !siswa}
        className="w-full bg-red-600 text-white font-bold py-3 rounded disabled:bg-gray-400">
        {simpanLoading ? 'Menyimpan...' : 'SIMPAN KESEHATAN HARIAN'}
      </button>
    </div>
  );
}