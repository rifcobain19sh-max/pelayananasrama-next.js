'use client'

import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import { getAdmin } from '@/lib/auth'

const API = process.env.NEXT_PUBLIC_API_URL || 'https://api.pelayananasrama.my.id'

type Menu = {
  IDMenu: number
  KodeMenu: string
  NamaMenu: string
  Kategori: string
  Route: string
  Urutan: number
}

const URUTAN_KATEGORI = [
  'MENU UTAMA',
  'KESEHATAN',
  'KEDISIPLINAN & CATATAN',
  'PERIZINAN',
  'OPERASIONAL',
  'PELAYANAN',
  'LAPORAN',
  'MASTER',
  'PENGATURAN',
  'UTILITY',
]

const LABEL_KATEGORI: Record<string, string> = {
  'Menu Utama': 'MENU UTAMA',
  Master: 'MASTER',
  Transaksi: 'PELAYANAN',
  Rekomendasi: 'PERIZINAN',
  Laporan: 'LAPORAN',
  Utility: 'UTILITY',
}

const KATEGORI_MODUL: Record<string, string> = {
  dashboard: 'MENU UTAMA',
  'kesehatan harian': 'KESEHATAN',
  'ajuan berobat': 'KESEHATAN',
  'suket berobat': 'KESEHATAN',
  pelanggaran: 'KEDISIPLINAN & CATATAN',
  'catatan pelajar': 'KEDISIPLINAN & CATATAN',
  rekom: 'PERIZINAN',
  rekomendasi: 'PERIZINAN',
  'pendataan laundry': 'OPERASIONAL',
  'bakti lingkungan': 'OPERASIONAL',
  sarpra: 'OPERASIONAL',
  tabungan: 'LAPORAN',
  'data log hapus': 'UTILITY',
}

const URUTAN_MODUL: Record<string, number> = {
  dashboard: 1,
  'kesehatan harian': 10,
  'ajuan berobat': 11,
  'suket berobat': 12,
  pelanggaran: 20,
  'catatan pelajar': 21,
  rekom: 30,
  rekomendasi: 30,
  'ajuan izin': 31,
  'persetujuan izin': 32,
  'daftar izin': 33,
  izin: 33,
  'pendataan laundry': 40,
  'bakti lingkungan': 41,
  sarpra: 42,
  tabungan: 30,
  andalan: 60,
  'master andalan': 60,
  mbt: 61,
  'master mbt': 61,
  gsb: 62,
  'master gsb': 62,
  ma: 63,
  'master ma': 63,
  mi: 64,
  'master mi': 64,
  biodata: 65,
  'master biodata': 65,
  'edit biodata': 66,
  admin: 70,
  'akses user': 70,
  'akses level': 71,
  'master menu': 72,
  'data log hapus': 90,
}

type ModulSidebar = {
  key: string
  nama: string
  kategori: string
  urutan: number
  input?: Menu
  daftar?: Menu
  tunggal?: Menu
}

function namaModul(m: Menu) {
  // Laporan dan Cadangan digabung jadi satu modul Tabungan di sidebar.
  if (['LAPORAN_TABUNGAN', 'CADANGAN_TABUNGAN'].includes(m.KodeMenu.toUpperCase())) return 'Tabungan'
  // Daftar Izin menu tersendiri, namanya jangan dipotong jadi "Izin".
  if (m.KodeMenu.toUpperCase() === 'TRX_IZIN_DAFTAR') return 'Daftar Izin'
  const nama = m.NamaMenu.replace(/^(input|daftar)\s+/i, '').trim()
  return nama.toLowerCase() === 'rekom' ? 'Rekomendasi' : nama
}

function jenisAksi(m: Menu): 'input' | 'daftar' | null {
  const nama = m.NamaMenu.toLowerCase()
  const route = m.Route.toLowerCase()
  const kode = m.KodeMenu.toUpperCase()
  // Tiga menu izin masing-masing berdiri sendiri, tanpa tombol + / ☰.
  if (kode.startsWith('TRX_IZIN_')) return null
  // Tabungan: slot daftar untuk laporan, slot input untuk tombol cadangan.
  if (kode === 'LAPORAN_TABUNGAN') return 'daftar'
  if (kode === 'CADANGAN_TABUNGAN') return 'input'
  if (nama.startsWith('input ') || route.endsWith('/input') || kode.includes('INPUT')) {
    return 'input'
  }
  if (nama.startsWith('daftar ') || route.endsWith('/daftar') || kode.includes('DAFTAR')) {
    return 'daftar'
  }
  return null
}

function kategoriModul(m: Menu, key: string) {
  const kode = m.KodeMenu.toUpperCase()
  const route = m.Route.toLowerCase()

  // Tiga menu izin masuk PERIZINAN, satu kelompok dengan Rekomendasi.
  if (kode.startsWith('TRX_IZIN_')) return 'PERIZINAN'

  // Pengaturan dicek dulu, karena Master Menu juga mengandung kata master.
  if (
    kode === 'MASTER_MENU' ||
    kode === 'MASTER_ADMIN' ||
    kode.includes('AKSES_LEVEL') ||
    kode.includes('AKSES_USER') ||
    route.includes('master-menu') ||
    route.includes('akses-level') ||
    route.includes('akses-user') ||
    route.includes('admin') ||
    key === 'master menu' ||
    key === 'admin' ||
    key === 'akses user' ||
    key === 'akses level'
  ) {
    return 'PENGATURAN'
  }

  if (
    [
      'MASTER_ANDALAN',
      'MASTER_MBT',
      'MASTER_GSB',
      'MASTER_MA',
      'MASTER_MI',
      'MASTER_BIODATA',
      'MASTER_BIODATA_EDIT',
    ].includes(kode) ||
    route.includes('master-andalan') ||
    route.includes('master-mbt') ||
    route.includes('master-gsb') ||
    route.includes('master-ma') ||
    route.includes('master-mi') ||
    route.includes('biodata') ||
    [
      'andalan',
      'master andalan',
      'mbt',
      'master mbt',
      'gsb',
      'master gsb',
      'ma',
      'master ma',
      'mi',
      'master mi',
      'biodata',
      'master biodata',
      'edit biodata',
    ].includes(key)
  ) {
    return 'MASTER'
  }

  return KATEGORI_MODUL[key] || LABEL_KATEGORI[m.Kategori] || m.Kategori.toUpperCase()
}

function ikonModul(nama: string, kode = '', route = '') {
  const n = nama.toLowerCase()
  const k = kode.toUpperCase()
  const r = route.toLowerCase()
  if (k === 'WEB_DASHBOARD' || n === 'dashboard' || r === '/') return '/icons/dashboard.png'
  if (n.includes('sarpra') || k.includes('SARPRA') || r.includes('sarpra')) return '/icons/sarpra.png'
  if (n.includes('edit biodata') || k === 'MASTER_BIODATA_EDIT' || r === '/biodata/edit') return '/icons/edit-biodata.png'
  if (n.includes('biodata') || k === 'MASTER_BIODATA' || r.includes('biodata')) return '/icons/master-biodata.png'
  if (n.includes('andalan') || k === 'MASTER_ANDALAN' || r.includes('master-andalan')) return '/icons/master-andalan.png'
  if (n.includes('mbt') || k === 'MASTER_MBT' || r.includes('master-mbt')) return '/icons/master-mbt.png'
  if (n.includes('gsb') || k === 'MASTER_GSB' || r.includes('master-gsb')) return '/icons/master-gsb.png'
  if (n === 'master ma' || k === 'MASTER_MA' || r.includes('master-ma')) return '/icons/master-ma.png'
  if (n === 'master mi' || k === 'MASTER_MI' || r.includes('master-mi')) return '/icons/master-mi.png'
   if (n === 'tabungan' || k.includes('TABUNGAN') || r.includes('tabungan')) return '/icons/tabungan.png'
  if (n.includes('laporan') || k.includes('LAPORAN') || r.includes('laporan')) return '/icons/laporan-rekap.png'
  if (n.includes('master menu') || k === 'MASTER_MENU' || r.includes('master-menu')) return '/icons/master-menu.png'
  if (n.includes('akses level') || k.includes('AKSES_LEVEL') || r.includes('akses-level')) return '/icons/akses-level.png'
  if (n.includes('cari data') || k.includes('CARI') || r.includes('cari-data')) return '/icons/cari-data.png'
  if (n.includes('ganti password') || n.includes('password') || k.includes('PASSWORD') || r.includes('password')) return '/icons/ganti-password.png'
  if (n.includes('log out') || n.includes('logout') || k.includes('LOGOUT') || r.includes('logout')) return '/icons/log-out.png'
  if (n === 'login' || k.includes('LOGIN') || r === '/login') return '/icons/login.png'
  if (n.includes('keluar') || k.includes('KELUAR') || r.includes('keluar')) return '/icons/keluar.png'
  if (n.includes('titipan uang') || r.includes('titipan-uang')) return '/icons/titipan-uang.png'
  if (n.includes('titipan barang') || r.includes('titipan-barang')) return '/icons/titipan-barang.png'
  if (n.includes('kesehatan') || r.includes('kesehatan')) return '/icons/kesehatan.png'
  if (n.includes('persetujuan izin') || k === 'TRX_IZIN_PERSETUJUAN' || r === '/izin/persetujuan') return '/icons/persetujuan-izin.png'
  if (n.includes('ajuan izin') || k === 'TRX_IZIN_AJUAN' || r === '/izin/ajuan') return '/icons/ajuan-izin.png'
  if (n === 'izin' || n.includes('daftar izin') || k === 'TRX_IZIN_DAFTAR' || r === '/izin/daftar') return '/icons/daftar-izin.png'
  if (n.includes('ajuan') || r.includes('ajuan-berobat')) return '/icons/ajuan-berobat.png'
  if (n.includes('suket') || r.includes('suket')) return '/icons/suket-berobat.png'
  if (n.includes('pelanggaran') || n.includes('catatan') || r.includes('pelanggaran')) return '/icons/catatan-pelajar.png'
  if (n.includes('rekom') || r.includes('rekom')) return '/icons/rekom.png'
  if (n.includes('laundry') || r.includes('laundry')) return '/icons/laundry.png'
  if (n.includes('bakti') || k.includes('BALING') || r.includes('bakti')) return '/icons/bakti-lingkungan.png'
  if (n.includes('log hapus') || k === 'UTI_LOG_HAPUS' || r.includes('log-hapus')) return '/icons/log-hapus.png'
  if (n.includes('akses user') || n.includes('admin') || k === 'MASTER_ADMIN' || r.includes('admin')) return '/icons/admin.png'
  if (n.includes('akses') || r.includes('akses')) return '/icons/akses-level.png'
  if (n.includes('master') || n.includes('setting') || n.includes('pengaturan')) return '/icons/master-menu.png'
  return ''
}

function routeAktif(pathname: string | null, menu?: Menu) {
  return Boolean(
    menu && pathname && (pathname === menu.Route || pathname.startsWith(`${menu.Route}/`))
  )
}

export default function Sidebar() {
  const pathname = usePathname()
  const [apiMenus, setApiMenus] = useState<Menu[]>([])
  const [admin, setAdmin] = useState<any>(null)
  const [cari, setCari] = useState('')

  useEffect(() => {
    const load = () => {
      const a: any = getAdmin()
      if (!a) {
        setApiMenus([])
        setAdmin(null)
        return
      }
      setAdmin(a)
      const kodeAdmin = a.KodeAdmin || a.kodeAdmin || ''
      if (!kodeAdmin) return
      // no-store = jangan pakai hasil API lama yang cuma 7 item
      fetch(`${API}/api/menu?kodeAdmin=${encodeURIComponent(kodeAdmin)}`, { cache: 'no-store' })
        .then((r) => r.json())
        .then((data) => { if (Array.isArray(data)) setApiMenus(data) })
        .catch(() => {})
    }
    load()
    window.addEventListener('admin-changed', load)
    window.addEventListener('focus', load)
    window.addEventListener('storage', load)
    return () => {
      window.removeEventListener('admin-changed', load)
      window.removeEventListener('focus', load)
      window.removeEventListener('storage', load)
    }
  }, [pathname])

  // Menu tetap 100% dari backend. Di sini pasangan Input dan Daftar
  // hanya digabungkan tampilannya menjadi satu modul.
  const groups = useMemo(() => {
    const map = new Map<string, ModulSidebar>()

    for (const m of apiMenus) {
      const nama = namaModul(m)
      const key = nama.toLowerCase()
      const aksi = jenisAksi(m)
      const kategori = kategoriModul(m, key)
      const urutan = URUTAN_MODUL[key] ?? (m.Urutan || 999)

      const modul =
        map.get(key) ||
        ({
          key,
          nama,
          kategori,
          urutan,
        } as ModulSidebar)

      modul.urutan = Math.min(modul.urutan, urutan)
      if (aksi === 'input') modul.input = m
      else if (aksi === 'daftar') modul.daftar = m
      else modul.tunggal = m
      map.set(key, modul)
    }

    const kata = cari.trim().toLowerCase()
    const modulList = Array.from(map.values()).filter(
      (modul) =>
        !kata ||
        modul.nama.toLowerCase().includes(kata) ||
        modul.kategori.toLowerCase().includes(kata)
    )

    const kategoriLain = Array.from(new Set(modulList.map((m) => m.kategori)))
      .filter((kategori) => !URUTAN_KATEGORI.includes(kategori))
      .sort()

    return [...URUTAN_KATEGORI, ...kategoriLain]
      .map((section) => ({
        section,
        items: modulList
          .filter((modul) => modul.kategori === section)
          .sort((a, b) => a.urutan - b.urutan || a.nama.localeCompare(b.nama)),
      }))
      .filter((group) => group.items.length > 0)
  }, [apiMenus, cari])

  const namaAdmin = admin?.NamaAdmin || admin?.namaAdmin || 'Admin'
  const levelAdmin = admin?.LevelAdmin || admin?.levelAdmin || ''
  const asramaAdmin = admin?.AsramaAdmin || admin?.asramaAdmin || ''

  return (
    <>
      <style jsx global>{`
        .sidebar-pro-brand {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 4px 6px 16px;
        }
.sidebar-pro-badge {
  width: 56px;
  height: 56px;
  flex: 0 0 56px;
  display: grid;
  place-items: center;
  border-radius: 14px;
  background: #fff;
  overflow: hidden;
  box-shadow: 0 10px 22px rgba(14, 116, 144, 0.35);
}
        .sidebar-pro-brand-title {
          color: #fff;
          font-size: 16px;
          font-weight: 900;
          line-height: 1.15;
        }
        .sidebar-pro-brand-subtitle {
          margin-top: 3px;
          color: #94a3b8;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.4px;
          text-transform: uppercase;
        }
        .sidebar-pro-search {
          display: flex;
          align-items: center;
          gap: 8px;
          margin: 0 2px 14px;
          padding: 9px 11px;
          border: 1px solid rgba(148, 163, 184, 0.22);
          border-radius: 12px;
          background: rgba(15, 23, 42, 0.28);
          color: #94a3b8;
        }
        .sidebar-pro-search input {
          width: 100%;
          border: 0;
          outline: 0;
          background: transparent;
          color: #f8fafc;
          font-size: 13px;
        }
        .sidebar-pro-search input::placeholder {
          color: #7c8da6;
        }
        .sidebar-pro-section {
          margin: 18px 8px 7px;
          color: #7c8da6;
          font-size: 10.5px;
          font-weight: 900;
          letter-spacing: 1.2px;
        }
        .sidebar-pro-row {
          display: flex;
          align-items: center;
          gap: 6px;
          margin: 2px 0;
          padding: 4px 5px 4px 4px;
          border-radius: 13px;
          color: #dbeafe;
          transition: background 0.16s ease, color 0.16s ease;
        }
        .sidebar-pro-row:hover {
          background: rgba(148, 163, 184, 0.13);
          color: #fff;
        }
        .sidebar-pro-row.active {
          background: linear-gradient(90deg, rgba(14, 116, 144, 0.95), rgba(22, 163, 74, 0.72));
          color: #fff;
          box-shadow: 0 10px 22px rgba(14, 116, 144, 0.28);
        }
        .sidebar-pro-main {
          min-width: 0;
          flex: 1;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 5px 4px;
          color: inherit;
          text-decoration: none;
        }
        .sidebar-pro-icon {
          width: 34px;
          height: 34px;
          flex: 0 0 34px;
          display: grid;
          place-items: center;
          border-radius: 10px;
          background: rgba(255, 255, 255, 0.94);
          color: #0e7490;
          font-size: 16px;
          font-weight: 900;
        }
        .sidebar-pro-row.active .sidebar-pro-icon {
          background: #fff;
        }
        .sidebar-pro-name {
          overflow: hidden;
          font-size: 13.5px;
          font-weight: 750;
          line-height: 1.2;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .sidebar-pro-actions {
          display: flex;
          gap: 4px;
          opacity: 0.58;
          transition: opacity 0.16s ease;
        }
        .sidebar-pro-row:hover .sidebar-pro-actions,
        .sidebar-pro-row.active .sidebar-pro-actions {
          opacity: 1;
        }
        .sidebar-pro-action {
          width: 26px;
          height: 26px;
          display: grid;
          place-items: center;
          border-radius: 8px;
          background: rgba(255, 255, 255, 0.09);
          color: inherit;
          font-size: 14px;
          font-weight: 900;
          text-decoration: none;
        }
        .sidebar-pro-action:hover {
          background: rgba(255, 255, 255, 0.2);
        }
        .sidebar-pro-action.active {
          background: #fff;
          color: #0e7490;
        }
        .sidebar-pro-empty {
          margin: 14px 8px;
          color: #94a3b8;
          font-size: 13px;
        }
        .sidebar-pro-user {
          display: flex;
          align-items: center;
          gap: 10px;
          margin: 22px 2px 4px;
          padding: 12px;
          border: 1px solid rgba(148, 163, 184, 0.18);
          border-radius: 14px;
          background: rgba(15, 23, 42, 0.28);
        }
        .sidebar-pro-avatar {
          width: 36px;
          height: 36px;
          flex: 0 0 36px;
          display: grid;
          place-items: center;
          border-radius: 999px;
          background: #e0f2fe;
          color: #075985;
          font-weight: 900;
        }
        .sidebar-pro-user-name {
          overflow: hidden;
          color: #fff;
          font-size: 13px;
          font-weight: 850;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .sidebar-pro-user-meta {
          margin-top: 2px;
          color: #94a3b8;
          font-size: 11px;
          font-weight: 700;
        }
      `}</style>

      <div className="sidebar-pro-brand">
<div className="sidebar-pro-badge">
  <Image
    src="/icons/logo-asrama.png"
    alt="Al-Zaytun Dormitory"
    width={56}
    height={56}
    priority
    style={{
      width: '100%',
      height: '100%',
      objectFit: 'contain',
      display: 'block',
    }}
  />
</div>
        <div>
          <div className="sidebar-pro-brand-title">Aplikasi Pelayanan Asrama</div>
          <div className="sidebar-pro-brand-subtitle">Ma&apos;had Al-Zaytun</div>
        </div>
      </div>

      <div className="sidebar-pro-search">
        <Image
          src="/icons/cari-data.png"
          alt=""
          width={20}
          height={20}
          style={{ width: 20, height: 20, objectFit: 'contain', display: 'block', flexShrink: 0 }}
        />
        <input
          value={cari}
          onChange={(e) => setCari(e.target.value)}
          placeholder="Cari menu..."
        />
      </div>

      <nav>
        {groups.map((group) => (
          <div key={group.section}>
            <div className="sidebar-pro-section">{group.section}</div>
            {group.items.map((modul) => {
              const menuUtama =
                modul.key === 'tabungan'
                  ? modul.daftar || modul.input || modul.tunggal
                  : modul.input || modul.daftar || modul.tunggal
              const aktif =
                routeAktif(pathname, modul.input) ||
                routeAktif(pathname, modul.daftar) ||
                routeAktif(pathname, modul.tunggal)
              const icon = ikonModul(modul.nama, menuUtama?.KodeMenu, menuUtama?.Route)

              return (
                <div
                  key={modul.key}
                  className={`sidebar-pro-row ${aktif ? 'active' : ''}`}
                >
                  <Link
                    href={menuUtama?.Route || '#'}
                    className="sidebar-pro-main"
                    title={
                      modul.key === 'tabungan'
                        ? menuUtama?.KodeMenu === 'CADANGAN_TABUNGAN'
                          ? 'Cadangan Tabungan'
                          : 'Laporan Tabungan'
                        : modul.input
                          ? `Input ${modul.nama}`
                          : modul.nama
                    }
                  >
                    <span className="sidebar-pro-icon">
                      {icon ? (
                        <Image
                          src={icon}
                          alt=""
                          width={28}
                          height={28}
                          style={{ width: 28, height: 28, objectFit: 'contain', display: 'block' }}
                        />
                      ) : (
                        '•'
                      )}
                    </span>
                    <span className="sidebar-pro-name">{modul.nama}</span>
                  </Link>

                  {(modul.input || modul.daftar) && (
                    <div className="sidebar-pro-actions">
                      {modul.input && (
                        <Link
                          href={modul.input.Route}
                          className={`sidebar-pro-action ${
                            routeAktif(pathname, modul.input) ? 'active' : ''
                          }`}
                          title={modul.key === 'tabungan' ? 'Cadangan Tabungan' : `Input ${modul.nama}`}
                        >
                          {modul.key === 'tabungan' ? (
                            <Image
                              src="/icons/cadangan-tabungan.png"
                              alt=""
                              width={18}
                              height={18}
                              style={{ width: 18, height: 18, objectFit: 'contain', display: 'block' }}
                            />
                          ) : (
                            '+'
                          )}
                        </Link>
                      )}
                      {modul.daftar && (
                        <Link
                          href={modul.daftar.Route}
                          className={`sidebar-pro-action ${
                            (modul.key === 'tabungan'
                              ? pathname === modul.daftar?.Route
                              : routeAktif(pathname, modul.daftar))
                              ? 'active'
                              : ''
                          }`}
                          title={modul.key === 'tabungan' ? 'Laporan Tabungan' : `Daftar ${modul.nama}`}
                        >
                          ☰
                        </Link>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        ))}

        {groups.length === 0 && cari.trim() && (
          <div className="sidebar-pro-empty">Menu tidak ditemukan.</div>
        )}
      </nav>

      {admin && (
        <div className="sidebar-pro-user">
          <div className="sidebar-pro-avatar">
            {String(namaAdmin).charAt(0).toUpperCase()}
          </div>
          <div style={{ minWidth: 0 }}>
            <div className="sidebar-pro-user-name">{namaAdmin}</div>
            <div className="sidebar-pro-user-meta">
              {[levelAdmin, asramaAdmin].filter(Boolean).join(' • ')}
            </div>
          </div>
        </div>
      )}
    </>
  )

}