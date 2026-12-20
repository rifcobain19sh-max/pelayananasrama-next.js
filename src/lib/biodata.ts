
import { cetakHtml } from '@/lib/cetak'

export type BiodataDaftar = {
  nis: string
  idSantri: string | null
  nama: string | null
  gender: string | null
  koordinator: string | null
  kelas: string | null
  kamar: string | null
  asrama: string | null
  tingkat: string | null
  urlFoto: string | null
  ayahNama: string | null
  ibuNama: string | null
  alamatCetak: string | null
  noHpCetak: string | null
}

export type BiodataFilterOptions = {
  asrama: string[]
  tingkat: string[]
  kelas: string[]
  kamar: string[]
  koordinator: string[]
}

function escapeHtml(nilai: string | null | undefined) {
  return String(nilai || '-')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

function potongEmpat(rows: BiodataDaftar[]) {
  const hasil: BiodataDaftar[][] = []
  for (let i = 0; i < rows.length; i += 4) {
    hasil.push(rows.slice(i, i + 4))
  }
  return hasil
}

function blokBiodata(r: BiodataDaftar, nomor: number, api: string) {
  const kelas = r.kelas || r.tingkat || '-'
  const kamar = `${r.kamar || '-'} ${r.asrama || ''}`.trim()
  const foto = `${api}/reload/${encodeURIComponent(r.nis)}.jpg`
  const idCadangan = r.idSantri || (/^D/i.test(r.nis) ? r.nis : `D${r.nis}`)
  const fotoCadangan = `${api}/reload/${encodeURIComponent(idCadangan)}.jpg`

  const baris: [string, string][] = [
    ['No. Induk', r.nis || '-'],
    ['Nama', r.nama || '-'],
    ['Kelas', kelas],
    ['Kamar', kamar],
    ['Ayah', r.ayahNama || '-'],
    ['Ibu', r.ibuNama || '-'],
    ['Koordinator', r.koordinator || '-'],
    ['Alamat', r.alamatCetak || '-'],
    ['No. HP', r.noHpCetak || '-'],
  ]

  const tabel = baris
    .map(
      ([label, nilai]) =>
        `<tr><td class="label">${escapeHtml(label)}</td><td class="titik">:</td><td>${escapeHtml(nilai)}</td></tr>`
    )
    .join('')

  return `
    <section class="blok">
      <div class="nomor">${nomor}.</div>
      <table>${tabel}</table>
      <div class="foto">
        <img src="${foto}" alt="" onerror="if(!this.dataset.coba){this.dataset.coba=1;this.src='${fotoCadangan}'}else{this.style.display='none'}" />
      </div>
    </section>
  `
}

export function htmlCetakBiodata(rows: BiodataDaftar[], api: string) {
  const halaman = potongEmpat(rows)
    .map((isi, indexHalaman) => {
      const blok = isi
        .map((r, i) => blokBiodata(r, indexHalaman * 4 + i + 1, api))
        .join('')

      return `
        <main class="sheet">
          <header class="kop">
            <div class="bismillah">بسم الله الرحمن الرحيم</div>
            <div class="judul">BIODATA PELAJAR</div>
          </header>
          ${blok}
        </main>
      `
    })
    .join('')

  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<title>Biodata Pelajar</title>
<style>
  @page { size: A4 portrait; margin: 10mm 12mm; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    color: #111827;
    font-family: Arial, Helvetica, sans-serif;
    font-size: 10pt;
    line-height: 1.32;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .sheet {
    height: 276mm;
    page-break-after: always;
    overflow: hidden;
  }
  .sheet:last-child { page-break-after: auto; }
  .kop {
    text-align: center;
    border-bottom: 1.6px solid #111827;
    padding-bottom: 5px;
    margin-bottom: 8px;
  }
  .bismillah {
    color: #07823a;
    font-size: 14pt;
    font-weight: 700;
    line-height: 1.25;
  }
  .judul {
    font-size: 13pt;
    font-weight: 800;
    letter-spacing: .4px;
  }
  .blok {
    display: grid;
    grid-template-columns: 9mm 1fr 30mm;
    gap: 4mm;
    height: 62mm;
    padding: 4mm 0 3mm;
    border-bottom: 1px solid #9ca3af;
    overflow: hidden;
  }
  .nomor {
    font-weight: 800;
    padding-top: 1px;
  }
  table {
    width: 100%;
    border-collapse: collapse;
  }
  td {
    vertical-align: top;
    padding: 0.6px 0;
  }
  td.label { width: 29mm; }
  td.titik { width: 5mm; text-align: center; }
  .foto {
    width: 30mm;
    height: 40mm;
    border: 1px solid #9ca3af;
    background: #f3f4f6;
    overflow: hidden;
  }
  .foto img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
</style>
</head>
<body>
  ${halaman}
</body>
</html>`
}

export function cetakBiodata(rows: BiodataDaftar[], api: string): boolean {
  if (!rows.length) return false
  cetakHtml(htmlCetakBiodata(rows, api))
  return true
}

