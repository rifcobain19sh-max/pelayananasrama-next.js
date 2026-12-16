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
function getJamNow() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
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

// Daftar Pejabat per Asrama, samain kayak desktop FormIzinBerobatMI
// Jabatan otomatis ngikut Pejabat yang dipilih
// Kalau nama di desktop beda, ganti di sini aja, jangan ubah kode lain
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

export default function InputAjuanBerobat() {
  const [id, setId] = useState('');
  const [siswa, setSiswa] = useState<Siswa | null>(null);
  const [cariLoading, setCariLoading] = useState(false);
  const [listSakit, setListSakit] = useState<DataSakit[]>([]);
  const [noDataSakit, setNoDataSakit] = useState('');
  const [jenisSakit, setJenisSakit] = useState('');
  const [ket, setKet] = useState('');
  const [tanggalBerangkat] = useState(getTodayLocal());
  const [jamBerangkat, setJamBerangkat] = useState(getJamNow());
  const [tujuan, setTujuan] = useState('');
  const [pejabat, setPejabat] = useState('');
  const [jabatan, setJabatan] = useState('');
  // Kembali ada 2 mode kayak desktop: KEMBALI = pulang hari ini isi jam, MENGINAP = belum kembali
  const [kembaliMode, setKembaliMode] = useState<'KEMBALI' | 'MENGINAP'>('KEMBALI');
  const [jamKembali, setJamKembali] = useState('');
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
      // Reset Pejabat / Jabatan tiap ganti siswa, biar ngikut Asrama siswa baru
      setPejabat(''); setJabatan('');
    } catch { setPesan('Gagal cari siswa, cek koneksi API'); }
    finally { setCariLoading(false); }
  }

  function pilihJenis(no: string) {
    setNoDataSakit(no);
    const found = listSakit.find(x => x.NoDataSakit === no);
    setJenisSakit(found ? found.JenisSakit : '');
  }

  function pilihPejabat(nama: string) {
    setPejabat(nama);
    if (!siswa) return;
    const list = PEJABAT_PER_ASRAMA[siswa.Asrama] || [];
    const found = list.find(x => x.nama === nama);
    if (found) setJabatan(found.jabatan);
  }

  async function simpan() {
    if (!siswa) { setPesan('Cari siswa dulu'); return; }
    if (!noDataSakit) { setPesan('Pilih Jenis Sakit dulu'); return; }
    if (!tujuan.trim()) { setPesan('Isi Tujuan Berobat dulu'); return; }
    if (!pejabat.trim()) { setPesan('Pilih Pejabat dulu'); return; }
    if (!jabatan.trim()) { setPesan('Isi Jabatan dulu'); return; }
    if (kembaliMode === 'KEMBALI' && !jamKembali) { setPesan('Isi Jam Kembali dulu, atau ganti ke Menginap / Belum Kembali'); return; }
    const adm = getAdmin();
    if (!adm.petugas) { setPesan('Login tidak ditemukan, silakan login ulang. Petugas tidak boleh kosong.'); return; }
    if (adm.level && adm.level !== 'CREATOR' && adm.asramaAdmin && siswa.Asrama !== adm.asramaAdmin) {
      setPesan('Anda tidak berhak menyimpan data santri dari asrama lain!'); return;
    }
    setSimpanLoading(true); setPesan('');
    try {
      // Nomor NNN/UKA-Tingkat-Asrama/DDMMYY dihitung SP sp_SimpanIzinBerobat, frontend nggak bikin nomor
      const r = await fetch(`${API}/api/izin-berobat/input`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tanggalBerangkat, jamBerangkat,
          id: siswa.ID, nama: siswa.Nama, gender: siswa.Gender,
          tingkat: siswa.Tingkat, kelas: siswa.Kelas, asal: siswa.Asal,
          kamar: siswa.Kamar, asrama: siswa.Asrama, instansi: siswa.Instansi,
          noDataSakit, jenisSakit,
          tujuan: tujuan.trim(), pejabat: pejabat.trim(), jabatan: jabatan.trim(),
          kembaliMode,
          tanggalKembali: kembaliMode === 'KEMBALI' ? tanggalBerangkat : '',
          jamKembali: kembaliMode === 'KEMBALI' ? jamKembali : '',
          ket, waliKamar: siswa.WaliKamar || '', petugas: adm.petugas,
        }),
      });
      const j = await r.json();
      if (!r.ok) { setPesan(j.error || 'Gagal simpan'); return; }
      setPesan(`Berhasil disimpan, No Ajuan: ${j.noAjuan || j.NoIzinBerobat || j.noEntry || '-'}`);
      setKet(''); setNoDataSakit(''); setJenisSakit(''); setTujuan(''); setPejabat(''); setJabatan(''); setJamKembali(''); setKembaliMode('KEMBALI');
    } catch { setPesan('Gagal simpan, cek koneksi API'); }
    finally { setSimpanLoading(false); }
  }

  function inputLagi() {
    setId(''); setSiswa(null); setKet(''); setNoDataSakit(''); setJenisSakit(''); setTujuan(''); setPejabat(''); setJabatan(''); setJamKembali(''); setKembaliMode('KEMBALI'); setPesan('');
  }

  const fotoUrl = siswa?.url_foto
    ? (siswa.url_foto.startsWith('http') ? siswa.url_foto : `${API}/${siswa.url_foto}`)
    : `${API}/api/pelanggaran/siswa/${siswa?.ID}/foto`;

  const [ty, tm, td] = tanggalBerangkat.split('-');
  const tanggalTampil = `${td}/${tm}/${ty}`;
  const listPejabat = siswa ? (PEJABAT_PER_ASRAMA[siswa.Asrama] || []) : [];

  return (
    <div className="p-4 max-w-4xl mx-auto space-y-4">
      <h1 className="text-xl font-bold">Input Ajuan Berobat</h1>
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
        <h2 className="font-bold">2. Data Ajuan Berobat</h2>
        <div className="bg-gray-50 border rounded px-3 py-2 text-sm">
          <b>Tanggal Berangkat:</b> {tanggalTampil} <span className="text-gray-500">(otomatis hari ini)</span><br />
          <b>Nomor Ajuan:</b> <span className="text-gray-500">dibuat otomatis SP format NNN/UKA-Tingkat-Asrama/DDMMYY</span>
        </div>
        <div>
          <label className="text-sm font-medium">Jenis Sakit (dari TBL_DATA_SAKIT)</label>
          <select value={noDataSakit} onChange={e => pilihJenis(e.target.value)} className="w-full border rounded px-3 py-2">
            <option value="">-- Pilih Jenis Sakit --</option>
            {listSakit.map(x => <option key={x.NoDataSakit} value={x.NoDataSakit}>{x.NoDataSakit} - {x.JenisSakit}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm font-medium">Jam Berangkat</label>
            <input type="time" value={jamBerangkat} onChange={e => setJamBerangkat(e.target.value)} className="w-full border rounded px-3 py-2" />
          </div>
          <div>
            <label className="text-sm font-medium">Tujuan Berobat</label>
            <input value={tujuan} onChange={e => setTujuan(e.target.value)} placeholder="misal RSUD / Puskesmas / Klinik" className="w-full border rounded px-3 py-2" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm font-medium">Pejabat {siswa ? `(${siswa.Asrama})` : ''}</label>
            <select value={pejabat} onChange={e => pilihPejabat(e.target.value)} className="w-full border rounded px-3 py-2" disabled={!siswa}>
              <option value="">{siswa ? '-- Pilih Pejabat --' : 'Cari siswa dulu'}</option>
              {listPejabat.map(x => <option key={x.nama} value={x.nama}>{x.nama}</option>)}
            </select>
            <p className="text-xs text-gray-500">Kalau nama pejabat di sini beda sama desktop, ganti di PEJABAT_PER_ASRAMA di atas file ini.</p>
          </div>
          <div>
            <label className="text-sm font-medium">Jabatan (otomatis dari Pejabat)</label>
            <input value={jabatan} onChange={e => setJabatan(e.target.value)} placeholder="otomatis terisi" className="w-full border rounded px-3 py-2" />
          </div>
        </div>
        <div>
          <label className="text-sm font-medium">Kembali</label>
          <div className="flex gap-4 text-sm mt-1">
            <label className="flex gap-2 items-center"><input type="radio" checked={kembaliMode === 'KEMBALI'} onChange={() => setKembaliMode('KEMBALI')} /> Kembali Hari Ini</label>
            <label className="flex gap-2 items-center"><input type="radio" checked={kembaliMode === 'MENGINAP'} onChange={() => setKembaliMode('MENGINAP')} /> Menginap / Belum Kembali</label>
          </div>
          {kembaliMode === 'KEMBALI' && (
            <div className="mt-2">
              <label className="text-sm font-medium">Jam Kembali</label>
              <input type="time" value={jamKembali} onChange={e => setJamKembali(e.target.value)} className="w-full border rounded px-3 py-2" />
            </div>
          )}
          {kembaliMode === 'MENGINAP' && <p className="text-xs text-gray-500 mt-1">Tanggal + Jam Kembali dikosongkan, diisi pas siswa beneran kembali.</p>}
        </div>
        <div>
          <label className="text-sm font-medium">Keterangan / Keluhan</label>
          <textarea value={ket} onChange={e => setKet(e.target.value)} rows={3} placeholder="Keluhan / keterangan tambahan..."
            className="w-full border rounded px-3 py-2" />
        </div>
      </div>

      <button onClick={simpan} disabled={simpanLoading || !siswa}
        className="w-full bg-red-600 text-white font-bold py-3 rounded disabled:bg-gray-400">
        {simpanLoading ? 'Menyimpan...' : 'SIMPAN AJUAN BEROBAT'}
      </button>
      {siswa && (
        <button onClick={inputLagi} className="w-full bg-gray-200 font-bold py-2 rounded text-sm">
          Input Siswa Lain
        </button>
      )}
    </div>
  );
}