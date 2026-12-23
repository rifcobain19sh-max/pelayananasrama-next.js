import { useEffect, useState, type CSSProperties } from 'react'

export const API = process.env.NEXT_PUBLIC_API_URL || 'https://api.pelayananasrama.my.id'

export type Pejabat = {
  jenisTahap: string
  jabatan: string
  asramaAtauInstansi: string
  nama: string
}

export type ProfilGuru = {
  kategori: string
  id: string
  nama: string
  gender: string
  kamar: string
  asrama: string
  instansi: string
  tingkat: string
  kelas: string
  asal: string
}

export type Izin = {
  idIzin: number
  noIzin: string
  kodeAdminPemohon: string
  kategoriGuru: string
  idGuru: string
  namaGuru: string
  asrama: string
  tingkat: string
  kelas: string
  kamar: string
  jenisIzin: string
  tglBerangkat: string
  jamBerangkat: string
  tglKembali: string
  jamKembali: string
  tujuan: string
  keperluan: string
  status: string
  tahapAktif: number
  noRekom: string
  tglAjuan: string
  tglSelesaiProses: string
  jumlahTahap?: number
  tahapDisetujui?: number
  keteranganTahapAktif?: string
}

export type TahapIzin = {
  idTahap: number
  idIzin: number
  urutan: number
  jenisTahap: string
  keteranganTahap: string
  asramaAtauInstansi: string
  status: string
  kodeAdminPenindak: string
  namaPenindak: string
  jabatanPenindak: string
  catatan: string
  tglMulaiTahap: string
  tglTindak: string
}

export const ASRAMA_LIST = ['Persahabatan', 'Al Madani', 'Al Musthafa', 'Al Fajr', 'Al Nur']
export const KATEGORI_LIST = ['Andalan', 'MBT', 'GSB']
export const STATUS_IZIN_LIST = ['Menunggu Persetujuan', 'Disetujui', 'Ditolak']

export function kodeDariAdmin(a: any): string {
  if (!a) return ''
  return String(a.KodeAdmin || a.kodeAdmin || a.Kode || a.kode || a.Username || a.username || '').trim()
}

const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']

export function formatTanggal(tanggal: string): string {
  const t = String(tanggal || '').slice(0, 10)
  const b = t.split('-').map(Number)
  if (b.length !== 3 || b.some((n) => !n)) return t || '-'
  return `${b[2]} ${BULAN[b[1] - 1]} ${b[0]}`
}

export function formatWaktu(tanggal: string, jam: string): string {
  return `${formatTanggal(tanggal)} ${String(jam || '').slice(0, 5)}`
}

export function formatTanggalJam(nilai: string): string {
  const t = String(nilai || '')
  if (!t) return '-'
  return `${formatTanggal(t.slice(0, 10))} ${t.slice(11, 16)}`
}

export function formatMenunggu(menit: number): string {
  const m = Math.max(0, Number(menit || 0))
  if (m < 60) return `${m} menit`
  const jam = Math.floor(m / 60)
  const sisa = m % 60
  if (jam < 24) return sisa ? `${jam} jam ${sisa} menit` : `${jam} jam`
  const hari = Math.floor(jam / 24)
  return `${hari} hari ${jam % 24} jam`
}

function tanggalISO(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function hariIni(): string {
  return tanggalISO(new Date())
}

export function tanggalLalu(hari: number): string {
  const d = new Date()
  d.setDate(d.getDate() - hari)
  return tanggalISO(d)
}

export const cardStyle: CSSProperties = {
  background: '#fff',
  border: '1px solid #e2e8f0',
  borderRadius: 16,
  padding: 20,
  marginBottom: 16,
}

export const labelStyle: CSSProperties = {
  display: 'block',
  fontSize: 13,
  fontWeight: 800,
  color: '#334155',
  marginBottom: 6,
}

export const inputStyle: CSSProperties = {
  width: '100%',
  padding: '10px 12px',
  borderRadius: 10,
  border: '1px solid #cbd5e1',
  fontSize: 15,
  boxSizing: 'border-box',
  background: '#fff',
  color: '#0f172a',
}

export const thStyle: CSSProperties = {
  textAlign: 'left',
  padding: '10px 12px',
  fontSize: 12,
  fontWeight: 800,
  letterSpacing: 0.4,
  textTransform: 'uppercase',
  color: '#64748b',
  borderBottom: '2px solid #e2e8f0',
  whiteSpace: 'nowrap',
}

export const tdStyle: CSSProperties = {
  padding: '10px 12px',
  fontSize: 14,
  borderBottom: '1px solid #f1f5f9',
  verticalAlign: 'top',
}

export const tombolUtama: CSSProperties = {
  padding: '10px 18px',
  borderRadius: 10,
  border: 'none',
  background: '#0b2a4a',
  color: '#fff',
  fontWeight: 800,
  cursor: 'pointer',
  fontSize: 15,
}

export const tombolKedua: CSSProperties = {
  padding: '10px 18px',
  borderRadius: 10,
  border: '1px solid #cbd5e1',
  background: '#fff',
  color: '#334155',
  fontWeight: 800,
  cursor: 'pointer',
  fontSize: 15,
}

export function warnaStatus(status: string): CSSProperties {
  if (status === 'Disetujui') return { background: '#f0fdf4', color: '#166534', border: '1px solid #bbf7d0' }
  if (status === 'Ditolak') return { background: '#fef2f2', color: '#991b1b', border: '1px solid #fecaca' }
  if (status === 'Menunggu' || status === 'Menunggu Persetujuan') {
    return { background: '#fffbeb', color: '#92400e', border: '1px solid #fde68a' }
  }
  return { background: '#f8fafc', color: '#64748b', border: '1px solid #e2e8f0' }
}

export function BadgeStatus({ status }: { status: string }) {
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '4px 10px',
        borderRadius: 999,
        fontSize: 12,
        fontWeight: 800,
        whiteSpace: 'nowrap',
        ...warnaStatus(status),
      }}
    >
      {status || '-'}
    </span>
  )
}

export function PesanError({ pesan }: { pesan: string }) {
  if (!pesan) return null
  return (
    <div style={{ ...cardStyle, background: '#fef2f2', borderColor: '#fecaca', color: '#991b1b' }}>{pesan}</div>
  )
}

export function PesanSukses({ pesan }: { pesan: string }) {
  if (!pesan) return null
  return (
    <div style={{ ...cardStyle, background: '#f0fdf4', borderColor: '#bbf7d0', color: '#166534' }}>{pesan}</div>
  )
}

// Modal detail satu ajuan beserta semua tahapnya.
export function DetailIzinModal({
  idIzin,
  kodeAdmin,
  onClose,
}: {
  idIzin: number
  kodeAdmin: string
  onClose: () => void
}) {
  const [izin, setIzin] = useState<Izin | null>(null)
  const [tahap, setTahap] = useState<TahapIzin[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let aktif = true
    async function muat() {
      setLoading(true)
      setError('')
      try {
        const r = await fetch(`${API}/api/izin/detail/${idIzin}?kodeAdmin=${encodeURIComponent(kodeAdmin)}`)
        const hasil = await r.json()
        if (!r.ok) throw new Error(hasil.message || 'Gagal memuat detail izin')
        if (!aktif) return
        setIzin(hasil.izin || null)
        setTahap(Array.isArray(hasil.tahap) ? hasil.tahap : [])
      } catch (e: any) {
        if (aktif) setError(e.message || 'Gagal memuat detail izin')
      } finally {
        if (aktif) setLoading(false)
      }
    }
    muat()
    return () => {
      aktif = false
    }
  }, [idIzin, kodeAdmin])

  const barisInfo: [string, string][] = izin
    ? [
        ['No Izin', izin.noIzin],
        ['Nama', `${izin.namaGuru} (${izin.kategoriGuru})`],
        ['Asrama', `${izin.asrama} kamar ${izin.kamar}`],
        ['Tingkat / Kelas', `${izin.tingkat} / ${izin.kelas}`],
        ['Jenis Izin', izin.jenisIzin],
        ['Berangkat', formatWaktu(izin.tglBerangkat, izin.jamBerangkat)],
        ['Kembali', formatWaktu(izin.tglKembali, izin.jamKembali)],
        ['Tujuan', izin.tujuan],
        ['Keperluan', izin.keperluan],
        ['Diajukan', formatTanggalJam(izin.tglAjuan)],
      ]
    : []

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.55)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        zIndex: 60,
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: '#fff',
          borderRadius: 16,
          padding: 24,
          maxWidth: 620,
          width: '100%',
          maxHeight: '90vh',
          overflowY: 'auto',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <h2 style={{ fontSize: 20, margin: '0 0 4px' }}>Detail Izin</h2>
          {izin && <BadgeStatus status={izin.status} />}
        </div>

        {loading && <p style={{ color: '#64748b' }}>Memuat detail...</p>}
        {error && <p style={{ color: '#991b1b' }}>{error}</p>}

        {izin && (
          <>
            <div style={{ marginTop: 12 }}>
              {barisInfo.map(([label, nilai]) => (
                <div
                  key={label}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '140px 1fr',
                    gap: 10,
                    padding: '7px 0',
                    borderBottom: '1px solid #f1f5f9',
                    fontSize: 14,
                  }}
                >
                  <span style={{ color: '#64748b', fontWeight: 700 }}>{label}</span>
                  <span style={{ fontWeight: 600 }}>{nilai || '-'}</span>
                </div>
              ))}
            </div>

            <h3 style={{ fontSize: 16, margin: '20px 0 10px' }}>Tahap Persetujuan</h3>
            <div style={{ display: 'grid', gap: 10 }}>
              {tahap.map((t) => (
                <div
                  key={t.idTahap}
                  style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: '12px 14px' }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                      flexWrap: 'wrap',
                    }}
                  >
                    <strong style={{ fontSize: 14 }}>
                      {t.urutan}. {t.keteranganTahap}
                    </strong>
                    <BadgeStatus status={t.status} />
                  </div>
                  {t.namaPenindak && (
                    <p style={{ margin: '8px 0 0', fontSize: 13, color: '#475569' }}>
                      {t.status} oleh {t.namaPenindak}
                      {t.jabatanPenindak ? ` (${t.jabatanPenindak})` : ''}
                      {t.tglTindak ? `, ${formatTanggalJam(t.tglTindak)}` : ''}
                    </p>
                  )}
                  {t.catatan && (
                    <p style={{ margin: '6px 0 0', fontSize: 13, color: '#475569' }}>Catatan: {t.catatan}</p>
                  )}
                  {t.status === 'Menunggu' && t.tglMulaiTahap && (
                    <p style={{ margin: '8px 0 0', fontSize: 13, color: '#92400e' }}>
                      Menunggu sejak {formatTanggalJam(t.tglMulaiTahap)}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 20 }}>
          <button type="button" style={tombolKedua} onClick={onClose}>
            Tutup
          </button>
        </div>
      </div>
    </div>
  )
}
