'use client'

import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { getAdmin } from '@/lib/auth'

const API = process.env.NEXT_PUBLIC_API_URL || 'https://api.pelayananasrama.my.id'

type MenuMaster = {
  IDMenu: number
  KodeMenu: string
  NamaMenu: string
  Kategori: string
  ParentID: number | null
  Route: string | null
  Urutan: number
  IsAktif: boolean | number
  SyaratAsrama: string | null
}

type FormMenu = {
  kodeMenu: string
  namaMenu: string
  kategori: string
  route: string
  urutan: string
  isAktif: boolean
  syaratAsrama: string
}

const KATEGORI = ['Menu Utama', 'Master', 'Transaksi', 'Rekomendasi', 'Laporan', 'Utility', 'File']
const ASRAMA = ['Persahabatan', 'Al Madani', 'Al Musthafa', 'Al Fajr', 'Al Nur']

const FORM_KOSONG: FormMenu = {
  kodeMenu: '',
  namaMenu: '',
  kategori: 'Transaksi',
  route: '',
  urutan: '0',
  isAktif: true,
  syaratAsrama: '',
}

export default function MasterMenuPage() {
  const [kodeAdmin, setKodeAdmin] = useState('')
  const [levelAdmin, setLevelAdmin] = useState('')
  const [data, setData] = useState<MenuMaster[]>([])
  const [search, setSearch] = useState('')
  const [kategoriFilter, setKategoriFilter] = useState('')
  const [form, setForm] = useState<FormMenu>(FORM_KOSONG)
  const [editId, setEditId] = useState<number | null>(null)
  const [tampilForm, setTampilForm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [sukses, setSukses] = useState('')

  async function loadData(kode: string) {
    setLoading(true)
    setError('')
    try {
      const r = await fetch(`${API}/api/menu/master?kodeAdmin=${encodeURIComponent(kode)}`, {
        cache: 'no-store',
      })
      const hasil = await r.json()
      if (!r.ok) throw new Error(hasil.error || 'Gagal ambil master menu')
      setData(Array.isArray(hasil) ? hasil : [])
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const a: any = getAdmin()
    if (!a) return
    const kode = String(a.KodeAdmin || a.kodeAdmin || '')
    const level = String(a.LevelAdmin || a.levelAdmin || '').trim().toLowerCase()
    setKodeAdmin(kode)
    setLevelAdmin(level)
    if (level === 'creator' && kode) loadData(kode)
  }, [])

  const kategoriOptions = useMemo(
    () => Array.from(new Set([...KATEGORI, ...data.map((m) => m.Kategori).filter(Boolean)])),
    [data]
  )

  const tampil = useMemo(() => {
    const kata = search.trim().toLowerCase()
    return data.filter((m) => {
      if (kategoriFilter && m.Kategori !== kategoriFilter) return false
      if (!kata) return true
      return [m.KodeMenu, m.NamaMenu, m.Kategori, m.Route || '']
        .join(' ')
        .toLowerCase()
        .includes(kata)
    })
  }, [data, search, kategoriFilter])

  function bukaTambah() {
    setEditId(null)
    setForm(FORM_KOSONG)
    setTampilForm(true)
    setError('')
    setSukses('')
  }

  function bukaEdit(m: MenuMaster) {
    setEditId(m.IDMenu)
    setForm({
      kodeMenu: m.KodeMenu,
      namaMenu: m.NamaMenu,
      kategori: m.Kategori,
      route: m.Route || '',
      urutan: String(m.Urutan ?? 0),
      isAktif: Boolean(m.IsAktif),
      syaratAsrama: m.SyaratAsrama || '',
    })
    setTampilForm(true)
    setError('')
    setSukses('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function kirim(payload: any, id: number | null) {
    const r = await fetch(
      id ? `${API}/api/menu/master/${id}` : `${API}/api/menu/master`,
      {
        method: id ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, requesterKodeAdmin: kodeAdmin }),
      }
    )
    const hasil = await r.json()
    if (!r.ok) throw new Error(hasil.error || 'Gagal menyimpan menu')
  }

  async function simpan() {
    if (!form.namaMenu.trim() || !form.kategori.trim()) {
      setError('Nama Menu dan Kategori wajib diisi')
      return
    }
    if (!editId && !/^[A-Z0-9_]+$/.test(form.kodeMenu.trim().toUpperCase())) {
      setError('KodeMenu wajib huruf besar, angka, dan underscore. Contoh MASTER_MENU')
      return
    }
    setSaving(true)
    setError('')
    setSukses('')
    try {
      await kirim(
        {
          kodeMenu: form.kodeMenu.trim().toUpperCase(),
          namaMenu: form.namaMenu.trim(),
          kategori: form.kategori,
          route: form.route.trim(),
          urutan: Number(form.urutan || 0),
          isAktif: form.isAktif,
          syaratAsrama: form.syaratAsrama,
        },
        editId
      )
      setSukses(editId ? 'Menu berhasil diubah.' : 'Menu baru berhasil ditambah.')
      setTampilForm(false)
      setEditId(null)
      setForm(FORM_KOSONG)
      await loadData(kodeAdmin)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  async function toggleAktif(m: MenuMaster) {
    setError('')
    setSukses('')
    try {
      await kirim(
        {
          kodeMenu: m.KodeMenu,
          namaMenu: m.NamaMenu,
          kategori: m.Kategori,
          route: m.Route || '',
          urutan: m.Urutan ?? 0,
          isAktif: !m.IsAktif,
          syaratAsrama: m.SyaratAsrama || '',
        },
        m.IDMenu
      )
      setSukses(`${m.NamaMenu} sekarang ${m.IsAktif ? 'nonaktif' : 'aktif'}.`)
      await loadData(kodeAdmin)
    } catch (e: any) {
      setError(e.message)
    }
  }

  const inputStyle: CSSProperties = {
    width: '100%',
    padding: '10px 12px',
    border: '1px solid #cbd5e1',
    borderRadius: 10,
    fontSize: 14,
    background: '#fff',
    boxSizing: 'border-box',
  }
  const labelStyle: CSSProperties = {
    display: 'block',
    fontSize: 12,
    fontWeight: 700,
    letterSpacing: 0.4,
    color: '#475569',
    marginBottom: 6,
    textTransform: 'uppercase',
  }
  const cardStyle: CSSProperties = {
    background: '#fff',
    border: '1px solid #e2e8f0',
    borderRadius: 16,
    padding: 20,
    boxShadow: '0 8px 24px rgba(15, 23, 42, 0.06)',
    marginBottom: 16,
  }
  const thStyle: CSSProperties = {
    textAlign: 'left',
    padding: '12px 14px',
    background: '#0b2a4a',
    color: '#fff',
    fontSize: 12,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    whiteSpace: 'nowrap',
  }
  const tdStyle: CSSProperties = {
    padding: '12px 14px',
    borderBottom: '1px solid #e2e8f0',
    verticalAlign: 'top',
    fontSize: 14,
  }

  if (levelAdmin && levelAdmin !== 'creator') {
    return (
      <main style={{ maxWidth: 980, margin: '0 auto', padding: 24, color: '#0f172a' }}>
        <h1 style={{ fontSize: 26, margin: '0 0 6px' }}>Master Menu</h1>
        <div style={{ ...cardStyle, background: '#fef2f2', borderColor: '#fecaca', color: '#991b1b' }}>
          Halaman ini hanya untuk Creator.
        </div>
      </main>
    )
  }

  return (
    <main style={{ maxWidth: 1240, margin: '0 auto', padding: 24, color: '#0f172a' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 16,
          flexWrap: 'wrap',
          marginBottom: 20,
        }}
      >
        <div>
          <h1 style={{ fontSize: 26, margin: '0 0 6px' }}>Master Menu</h1>
          <p style={{ margin: 0, color: '#64748b' }}>
            Atur menu di TBL_MENU. IsAktif, Route, dan Syarat Asrama menentukan menu tampil di sidebar.
          </p>
        </div>
        <button
          type="button"
          onClick={bukaTambah}
          style={{
            padding: '10px 18px',
            borderRadius: 10,
            border: 'none',
            background: '#0e7490',
            color: '#fff',
            fontWeight: 800,
            cursor: 'pointer',
          }}
        >
          + Tambah Menu
        </button>
      </div>

      {error && (
        <div style={{ ...cardStyle, background: '#fef2f2', borderColor: '#fecaca', color: '#991b1b' }}>
          {error}
        </div>
      )}
      {sukses && (
        <div style={{ ...cardStyle, background: '#f0fdf4', borderColor: '#bbf7d0', color: '#166534' }}>
          {sukses}
        </div>
      )}

      {tampilForm && (
        <section style={cardStyle}>
          <h2 style={{ margin: '0 0 16px', fontSize: 18 }}>
            {editId ? `Edit Menu ${form.kodeMenu}` : 'Tambah Menu Baru'}
          </h2>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 14,
            }}
          >
            <div>
              <label style={labelStyle}>Kode Menu</label>
              <input
                style={{ ...inputStyle, background: editId ? '#f1f5f9' : '#fff' }}
                value={form.kodeMenu}
                disabled={Boolean(editId)}
                onChange={(e) => setForm({ ...form, kodeMenu: e.target.value.toUpperCase() })}
                placeholder="Contoh MASTER_MENU"
              />
            </div>
            <div>
              <label style={labelStyle}>Nama Menu</label>
              <input
                style={inputStyle}
                value={form.namaMenu}
                onChange={(e) => setForm({ ...form, namaMenu: e.target.value })}
                placeholder="Contoh Master Menu"
              />
            </div>
            <div>
              <label style={labelStyle}>Kategori</label>
              <select
                style={inputStyle}
                value={form.kategori}
                onChange={(e) => setForm({ ...form, kategori: e.target.value })}
              >
                {kategoriOptions.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={labelStyle}>Route</label>
              <input
                style={inputStyle}
                value={form.route}
                onChange={(e) => setForm({ ...form, route: e.target.value })}
                placeholder="/master-menu, kosongkan kalau belum ada halaman"
              />
            </div>
            <div>
              <label style={labelStyle}>Urutan</label>
              <input
                style={inputStyle}
                type="number"
                min={0}
                value={form.urutan}
                onChange={(e) => setForm({ ...form, urutan: e.target.value })}
              />
            </div>
            <div>
              <label style={labelStyle}>Syarat Asrama</label>
              <select
                style={inputStyle}
                value={form.syaratAsrama}
                onChange={(e) => setForm({ ...form, syaratAsrama: e.target.value })}
              >
                <option value="">Semua Asrama</option>
                {ASRAMA.map((a) => (
                  <option key={a} value={a}>
                    Hanya {a}
                  </option>
                ))}
              </select>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: 10 }}>
              <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontWeight: 700 }}>
                <input
                  type="checkbox"
                  checked={form.isAktif}
                  onChange={(e) => setForm({ ...form, isAktif: e.target.checked })}
                />
                Aktif di sidebar
              </label>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 18, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={simpan}
              disabled={saving}
              style={{
                padding: '11px 22px',
                borderRadius: 10,
                border: 'none',
                background: saving ? '#94a3b8' : '#0e7490',
                color: '#fff',
                fontWeight: 800,
                cursor: saving ? 'not-allowed' : 'pointer',
              }}
            >
              {saving ? 'Menyimpan...' : 'Simpan Menu'}
            </button>
            <button
              type="button"
              onClick={() => setTampilForm(false)}
              style={{
                padding: '11px 22px',
                borderRadius: 10,
                border: '1px solid #cbd5e1',
                background: '#fff',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              Batal
            </button>
          </div>
        </section>
      )}

      <section style={cardStyle}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 14,
          }}
        >
          <div>
            <label style={labelStyle}>Cari Kode / Nama / Route</label>
            <input
              style={inputStyle}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Contoh rekom"
            />
          </div>
          <div>
            <label style={labelStyle}>Kategori</label>
            <select
              style={inputStyle}
              value={kategoriFilter}
              onChange={(e) => setKategoriFilter(e.target.value)}
            >
              <option value="">Semua Kategori</option>
              {kategoriOptions.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: 10, fontWeight: 800 }}>
            {tampil.length} dari {data.length} menu
          </div>
        </div>
      </section>

      <section style={{ ...cardStyle, padding: 0, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', minWidth: 1120, borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={thStyle}>Kode Menu</th>
                <th style={thStyle}>Nama Menu</th>
                <th style={thStyle}>Kategori</th>
                <th style={thStyle}>Route</th>
                <th style={thStyle}>Urutan</th>
                <th style={thStyle}>Syarat Asrama</th>
                <th style={thStyle}>Aktif</th>
                <th style={thStyle}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {tampil.map((m) => (
                <tr key={m.IDMenu} style={{ opacity: m.IsAktif ? 1 : 0.55 }}>
                  <td style={{ ...tdStyle, fontWeight: 800, whiteSpace: 'nowrap' }}>{m.KodeMenu}</td>
                  <td style={{ ...tdStyle, fontWeight: 700 }}>{m.NamaMenu}</td>
                  <td style={tdStyle}>{m.Kategori}</td>
                  <td style={tdStyle}>
                    {m.Route ? (
                      m.Route
                    ) : (
                      <span
                        style={{
                          display: 'inline-block',
                          padding: '4px 9px',
                          borderRadius: 999,
                          background: '#fef3c7',
                          color: '#92400e',
                          fontSize: 12,
                          fontWeight: 800,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        Belum ada halaman
                      </span>
                    )}
                  </td>
                  <td style={tdStyle}>{m.Urutan}</td>
                  <td style={tdStyle}>{m.SyaratAsrama || 'Semua'}</td>
                  <td style={tdStyle}>
                    <button
                      type="button"
                      onClick={() => toggleAktif(m)}
                      style={{
                        padding: '7px 12px',
                        borderRadius: 999,
                        border: 'none',
                        background: m.IsAktif ? '#dcfce7' : '#fee2e2',
                        color: m.IsAktif ? '#166534' : '#991b1b',
                        fontWeight: 800,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {m.IsAktif ? 'Aktif' : 'Nonaktif'}
                    </button>
                  </td>
                  <td style={tdStyle}>
                    <button
                      type="button"
                      onClick={() => bukaEdit(m)}
                      style={{
                        padding: '8px 14px',
                        borderRadius: 9,
                        border: '1px solid #0e7490',
                        background: '#fff',
                        color: '#0e7490',
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
              {!loading && tampil.length === 0 && (
                <tr>
                  <td style={{ ...tdStyle, textAlign: 'center', color: '#64748b' }} colSpan={8}>
                    Tidak ada menu pada filter ini.
                  </td>
                </tr>
              )}
              {loading && (
                <tr>
                  <td style={{ ...tdStyle, textAlign: 'center', color: '#64748b' }} colSpan={8}>
                    Memuat master menu...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  )
}