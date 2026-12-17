'use client';
import { useEffect, useState } from 'react';

const API = 'https://api.pelayananasrama.my.id';

type Siswa = {
  ID: string; Nama: string; Gender: string; Kamar: string; Asrama: string;
  Instansi: string; Tingkat: string; Kelas: string; Asal: string;
  WaliKamar?: string; WaliKelas?: string; url_foto?: string;
};

function getTodayLocal() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function toLocalInput(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const h = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${day}T${h}:${min}`;
}

// "2026-12-16T15:09" -> "16 Desember 2026 15:09" persis kayak desktop dtpBerangkat
function formatDesktopDateTime(v: string) {
  if (!v) return '';
  const d = new Date(v);
  if (isNaN(d.getTime())) return v;
  const tgl = d.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
  const jam = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  return `${tgl} ${jam}`;
}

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

    // 1. Kunci yang umum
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

    // 2. Sapu semua kunci yang ada di localStorage
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      const raw = localStorage.getItem(k);
      if (!raw) continue;
      try {
        const parsed = JSON.parse(raw);
        const found = pick(parsed?.admin || parsed?.user || parsed?.data || parsed);
        if (found) return found;
      } catch {}
    }

    // 3. Kalau disimpan terpisah kayak NamaAdmin / LevelAdmin / AsramaAdmin
    const petugasLangsung = localStorage.getItem('NamaAdmin') || localStorage.getItem('namaAdmin') || localStorage.getItem('Nama') || localStorage.getItem('nama') || '';
    if (petugasLangsung) {
      return {
        petugas: petugasLangsung,
        level: String(localStorage.getItem('LevelAdmin') || localStorage.getItem('levelAdmin') || '').toUpperCase(),
        asramaAdmin: localStorage.getItem('AsramaAdmin') || localStorage.getItem('asramaAdmin') || '',
      };
    }

    // 4. Jaga-jaga kalau login disimpan di sessionStorage
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i);
      if (!k) continue;
      try {
        const parsed = JSON.parse(sessionStorage.getItem(k) || '');
        const found = pick(parsed?.admin || parsed?.user || parsed?.data || parsed);
        if (found) return found;
      } catch {}
    }

    return kosong;
  } catch { return kosong; }
}

function normalizeAsrama(s: string) {
  const x = String(s || '').trim().toLowerCase();
  if (x === 'persahabatan' || x === 'pn') return 'Persahabatan';
  if (x === 'al madani' || x === 'md') return 'Al Madani';
  if (x === 'al fajr' || x === 'fr') return 'Al Fajr';
  if (x === 'al musthafa' || x === 'ma') return 'Al Musthafa';
  if (x === 'al nur' || x === 'nr') return 'Al Nur';
  return String(s || '').trim();
}

// Persis KondisiAwal() FormIzinBerobatMI - ngikut Asrama admin login
const PEJABAT_PER_ASRAMA: Record<string, { nama: string; jabatan: string }[]> = {
  'Persahabatan': [
    { nama: 'Khairul Amri Pratama, S.Pd.', jabatan: 'Mudabbir' },
    { nama: 'Lista Adiya Fidriyana, S.Pd.', jabatan: 'Wakil Mudabbir' },
    { nama: 'Achmad Irfan, S.Kom., MP.', jabatan: 'Sekretaris Mudabbir' },
  ],
  'Al Madani': [
    { nama: 'Imam Muhajir Rahman, S.T.', jabatan: 'Mudabbir' },
    { nama: 'Marzuki, S.Pd., M.Pd.', jabatan: 'Wakil Mudabbir' },
    { nama: 'Budiyanto, S.Mn', jabatan: 'Sekretaris Mudabbir' },
  ],
  'Al Fajr': [
    { nama: 'Iqbal Maulana, S.Pd.', jabatan: 'Mudabbir' },
    { nama: 'Lega Siarnagama, S.Pd.', jabatan: 'Wakil Mudabbir' },
    { nama: 'Giri Khusnul Harits, S.Mn.', jabatan: 'Sekretaris Mudabbir' },
  ],
  'Al Musthafa': [
    { nama: 'Mardiana, S.Sos.', jabatan: 'Mudabbir' },
    { nama: 'Nur Aliyah, S.Ag., M.Pd.', jabatan: 'Wakil Mudabbir' },
    { nama: 'Beni Nugroho, S.E., M.Pd.', jabatan: 'Sekretaris Mudabbir' },
  ],
  'Al Nur': [
    { nama: 'Ridaningsih, S.Ag., M.Pd.', jabatan: 'Mudabbir' },
    { nama: 'Riza Syaifudin, S.E.', jabatan: 'Wakil Mudabbir' },
    { nama: 'Nissa Nurhadidah Faried, S.H.', jabatan: 'Sekretaris Mudabbir' },
  ],
};

export default function InputAjuanBerobat() {
  const [id, setId] = useState('');
  const [siswa, setSiswa] = useState<Siswa | null>(null);
  const [cariLoading, setCariLoading] = useState(false);
  const [adminAsrama, setAdminAsrama] = useState('');

  const [tujuan, setTujuan] = useState('');
  const [berangkat, setBerangkat] = useState('');
  const [kembaliMode, setKembaliMode] = useState<'TENTUKAN' | 'REKOMENDASI'>('TENTUKAN');
  const [kembali, setKembali] = useState('');
  const [ketAjuan, setKetAjuan] = useState('');
  const [pendamping, setPendamping] = useState('');
  const [pejabat, setPejabat] = useState('');
  const [jabatan, setJabatan] = useState('');

  const [simpanLoading, setSimpanLoading] = useState(false);
  const [pesan, setPesan] = useState('');

  useEffect(() => {
    const adm = getAdmin();
    setAdminAsrama(adm.asramaAdmin || '');
    const now = new Date();
    const pulang = new Date(now.getTime() + 2 * 60 * 60 * 1000);
    setBerangkat(toLocalInput(now));
    setKembali(toLocalInput(pulang));
  }, []);

  async function cariSiswa() {
    if (!id.trim()) { setPesan('Isi NO INDUK dulu'); return; }
    setCariLoading(true); setPesan(''); setSiswa(null);
    try {
      const r = await fetch(`${API}/api/pelanggaran/siswa/${id.trim()}`);
      const j = await r.json();
      if (!r.ok) { setPesan(j.error || 'Siswa tidak ditemukan'); return; }
      const adm = getAdmin();
      if (adm.level && adm.level !== 'CREATOR' && adm.asramaAdmin && j.Asrama && normalizeAsrama(j.Asrama) !== normalizeAsrama(adm.asramaAdmin)) {
        setPesan(`Anda tidak berhak menyimpan data santri dari asrama lain! Siswa ini Asrama ${j.Asrama}, login Anda Asrama ${adm.asramaAdmin}.`);
        return;
      }
      setSiswa(j);
      setPejabat(''); setJabatan('');
    } catch { setPesan('Gagal cari siswa, cek koneksi API'); }
    finally { setCariLoading(false); }
  }

  function pilihPejabat(nama: string) {
    setPejabat(nama);
    const list = PEJABAT_PER_ASRAMA[normalizeAsrama(adminAsrama)] || PEJABAT_PER_ASRAMA[normalizeAsrama(siswa?.Asrama || '')] || [];
    const found = list.find(x => x.nama === nama);
    if (found) setJabatan(found.jabatan);
    else setJabatan('');
  }

  async function simpan() {
    if (!siswa) { setPesan('Cari siswa dulu'); return; }
    if (!tujuan.trim()) { setPesan('Isi Tujuan dulu'); return; }
    if (!berangkat) { setPesan('Isi Berangkat dulu'); return; }
    if (kembaliMode === 'TENTUKAN') {
      if (!kembali) { setPesan('Isi Tanggal + Jam Kembali dulu, atau pilih Berdasarkan Rekomendasi Dokter'); return; }
      const b = new Date(berangkat).getTime();
      const k = new Date(kembali).getTime();
      if (k === b) { setPesan('Tanggal dan jam kembali tidak boleh sama dengan berangkat!'); return; }
      if (k < b) { setPesan('Tanggal/jam kembali tidak boleh lebih awal dari berangkat!'); return; }
      if ((k - b) < 60 * 60 * 1000) { setPesan('Durasi minimal izin berobat adalah 1 jam!'); return; }
    }
    if (!ketAjuan.trim()) { setPesan('Isi Keperluan / Keterangan dulu'); return; }
    if (!pendamping.trim()) { setPesan('Isi Pendamping dulu'); return; }
    if (!pejabat.trim()) { setPesan('Pilih Pejabat dulu'); return; }
    if (!jabatan.trim()) { setPesan('Isi Jabatan dulu'); return; }

    const adm = getAdmin();
    if (!adm.petugas) { setPesan('Login tidak ditemukan, silakan login ulang. Petugas tidak boleh kosong.'); return; }
    if (adm.level && adm.level !== 'CREATOR' && adm.asramaAdmin && normalizeAsrama(siswa.Asrama) !== normalizeAsrama(adm.asramaAdmin)) {
      setPesan('Anda tidak berhak menyimpan data santri dari asrama lain!'); return;
    }

    const berangkatStr = formatDesktopDateTime(berangkat);
    const kembaliStr = kembaliMode === 'TENTUKAN' ? formatDesktopDateTime(kembali) : 'Berdasarkan Rekomendasi Dokter';

    setSimpanLoading(true); setPesan('');
    try {
      const r = await fetch(`${API}/api/ajuan-berobat/input`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tanggal: getTodayLocal(),
          id: siswa.ID, nama: siswa.Nama, gender: siswa.Gender,
          tingkat: siswa.Tingkat, kelas: siswa.Kelas, asal: siswa.Asal,
          kamar: siswa.Kamar, asrama: siswa.Asrama, instansi: siswa.Instansi,
          ketAjuan: ketAjuan.trim(),
          tujuanAjuan: tujuan.trim(),
          berangkat: berangkatStr,
          kembali: kembaliStr,
          pendamping: pendamping.trim(),
          jabatan: jabatan.trim(),
          pejabat: pejabat.trim(),
          petugas: adm.petugas,
        }),
      });
      const j = await r.json();
      if (!r.ok) { setPesan(j.error || 'Gagal simpan'); return; }
      setPesan(`Berhasil disimpan, No Ajuan: ${j.noAjuan || '-'}`);
      setTujuan(''); setKetAjuan(''); setPendamping(''); setPejabat(''); setJabatan('');
      setKembaliMode('TENTUKAN');
      const now = new Date();
      setBerangkat(toLocalInput(now));
      setKembali(toLocalInput(new Date(now.getTime() + 2 * 60 * 60 * 1000)));
    } catch { setPesan('Gagal simpan, cek koneksi API'); }
    finally { setSimpanLoading(false); }
  }

  function inputLagi() {
    setId(''); setSiswa(null); setTujuan(''); setKetAjuan(''); setPendamping(''); setPejabat(''); setJabatan(''); setKembaliMode('TENTUKAN'); setPesan('');
    const now = new Date();
    setBerangkat(toLocalInput(now));
    setKembali(toLocalInput(new Date(now.getTime() + 2 * 60 * 60 * 1000)));
  }

  const fotoUrl = siswa?.url_foto
    ? (siswa.url_foto.startsWith('http') ? siswa.url_foto : `${API}/${siswa.url_foto}`)
    : `${API}/api/pelanggaran/siswa/${siswa?.ID}/foto`;

  const listPejabat = PEJABAT_PER_ASRAMA[normalizeAsrama(adminAsrama)] || PEJABAT_PER_ASRAMA[normalizeAsrama(siswa?.Asrama || '')] || [];
  const tanggalTampil = new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });

  return (
    <div className="w-full min-w-0 box-border max-w-4xl mx-auto space-y-4 p-3 sm:p-4">
      <h1 className="text-lg sm:text-xl font-bold">Input Ajuan Berobat</h1>
      {pesan && <div className="bg-yellow-100 border border-yellow-400 p-3 rounded-lg text-sm break-words leading-relaxed">{pesan}</div>}

      <div className="bg-white rounded-xl shadow p-3 sm:p-4 space-y-3">
        <h2 className="font-bold">1. Cari Pelajar</h2>
        <div className="flex gap-2">
          <input value={id} onChange={e => setId(e.target.value.toLowerCase())} onKeyDown={e => e.key === 'Enter' && cariSiswa()}
            placeholder="Ketik no induk, misal d20250068" className="flex-1 min-w-0 box-border border rounded-lg px-3 py-2.5 lowercase text-base sm:text-sm" />
          <button onClick={cariSiswa} disabled={cariLoading} className="shrink-0 whitespace-nowrap bg-blue-600 text-white font-semibold px-4 py-2.5 rounded-lg disabled:opacity-50">
            {cariLoading ? 'Mencari...' : 'Cari'}
          </button>
        </div>
        {siswa && (
          <div className="bg-red-50 border border-red-300 rounded p-3 flex flex-col sm:flex-row gap-4">
            <img src={fotoUrl} alt={siswa.Nama} className="w-32 h-40 sm:w-24 sm:h-32 object-cover rounded-lg border bg-white mx-auto sm:mx-0 shrink-0"
              onError={e => { (e.target as HTMLImageElement).src = '/Icon_no_Foto.png'; }} />
             <div className="text-sm space-y-1 min-w-0 flex-1 w-full break-words leading-relaxed">
              <p><b>NO INDUK:</b> {siswa.ID}</p>
              <p><b>Nama:</b> {siswa.Nama}</p>
              <p><b>Gender:</b> {siswa.Gender}</p>
              <p><b>Kamar:</b> {siswa.Kamar} | <b>Asrama:</b> {siswa.Asrama}</p>
              <p><b>Tingkat:</b> {siswa.Tingkat} | <b>Kelas:</b> {siswa.Kelas}</p>
              <p><b>Asal / Koordinator:</b> {siswa.Asal} | <b>Instansi:</b> {siswa.Instansi}</p>
              <p><b>Wali Kamar:</b> {siswa.WaliKamar || '-'}</p>
            </div>
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl shadow p-3 sm:p-4 space-y-3">
        <h2 className="font-bold">2. Data Ajuan Berobat</h2>
                <div className="bg-gray-50 border rounded-lg px-3 py-2.5 text-sm leading-relaxed break-words">
          <b>Tanggal Ajuan:</b> {tanggalTampil} <span className="text-gray-500">(otomatis hari ini)</span><br />
          <b>Nomor Ajuan:</b> <span className="text-gray-500">dibuat otomatis SP format NNN/UKA-Tingkat-Asrama/DDMMYY</span>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1.5 leading-snug">Tujuan * wajib</label>
          <input value={tujuan} onChange={e => setTujuan(e.target.value)} placeholder="misal RSUD / Puskesmas / Klinik" className="w-full min-w-0 box-border border rounded-lg px-3 py-2.5 text-base sm:text-sm bg-white" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="min-w-0">
            <label className="block text-sm font-medium mb-1.5 leading-snug">Berangkat * wajib</label>
            <input type="datetime-local" value={berangkat} onChange={e => setBerangkat(e.target.value)} className="w-full min-w-0 box-border border rounded-lg px-3 py-2.5 text-base sm:text-sm bg-white" />
          </div>
          <div className="min-w-0">
            <span className="block text-sm font-medium mb-1.5 leading-snug">Kembali</span>
            <div className="flex flex-col gap-2 text-sm border rounded-lg px-3 py-2.5 bg-white">
              <label className="flex gap-2 items-center cursor-pointer leading-snug"><input type="radio" className="shrink-0" checked={kembaliMode === 'TENTUKAN'} onChange={() => setKembaliMode('TENTUKAN')} /> Tentukan Tanggal dan Jam</label>
              <label className="flex gap-2 items-center cursor-pointer leading-snug"><input type="radio" className="shrink-0" checked={kembaliMode === 'REKOMENDASI'} onChange={() => setKembaliMode('REKOMENDASI')} /> Berdasarkan Rekomendasi Dokter</label>
            </div>
            {kembaliMode === 'TENTUKAN' && (
              <div className="mt-3">
                <label className="block text-sm font-medium mb-1.5 leading-snug">
                  Atur Tanggal Kembali * wajib
                  <span className="block text-xs font-normal text-gray-500 mt-0.5">Minimal 1 jam setelah Berangkat</span>
                </label>
                <input type="datetime-local" value={kembali} onChange={e => setKembali(e.target.value)} className="w-full min-w-0 box-border border rounded-lg px-3 py-2.5 text-base sm:text-sm bg-white" />
              </div>
            )}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1.5 leading-snug">Keperluan / Keterangan * wajib</label>
          <textarea value={ketAjuan} onChange={e => setKetAjuan(e.target.value)} rows={3} placeholder="Keluhan / keperluan berobat..."
            className="w-full min-w-0 box-border border rounded-lg px-3 py-2.5 text-base sm:text-sm bg-white" />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1.5 leading-snug">Pendamping * wajib</label>
          <input value={pendamping} onChange={e => setPendamping(e.target.value)} placeholder="Nama pendamping" className="w-full min-w-0 box-border border rounded-lg px-3 py-2.5 text-base sm:text-sm bg-white" />
        </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1.5 leading-snug">Pejabat - Penandatangan Rekomendasi * wajib {adminAsrama ? `(${normalizeAsrama(adminAsrama)})` : ''}</label>
            <select value={pejabat} onChange={e => pilihPejabat(e.target.value)} className="w-full min-w-0 box-border border rounded-lg px-3 py-2.5 text-base sm:text-sm bg-white" disabled={!siswa}>
              <option value="">{siswa ? '-- Pilih Pejabat --' : 'Cari siswa dulu'}</option>
              {listPejabat.map(x => <option key={x.nama} value={x.nama}>{x.nama}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5 leading-snug">Jabatan (otomatis dari Pejabat) * wajib</label>
            <input value={jabatan} readOnly placeholder="otomatis terisi" className="w-full min-w-0 box-border border rounded-lg px-3 py-2.5 text-base sm:text-sm bg-gray-50" />
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <button onClick={simpan} disabled={simpanLoading || !siswa}
          className="flex-1 min-w-0 bg-red-600 text-white font-bold py-3 px-4 rounded-lg disabled:bg-gray-400">
          {simpanLoading ? 'Menyimpan...' : 'SIMPAN AJUAN BEROBAT'}
        </button>
        {siswa && (
          <button onClick={inputLagi} className="w-full sm:w-auto shrink-0 bg-white border border-gray-300 font-bold py-3 px-5 rounded-lg text-sm">
            Input Siswa Lain
          </button>
        )}
      </div>
    </div>
  );
}