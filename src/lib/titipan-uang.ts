
export type SantriTitipan = {
  Sumber: string
  ID: string
  Nama: string
  Gender: string | null
  Tingkat: string | null
  Kelas: string | null
  Asal: string | null
  Kamar: string | null
  Asrama: string | null
  Instansi: string | null
  UrlFoto: string | null
}

export type Titipan = {
  IdTitipan: number
  TglTitipanDate: string | null
  NoTitipan: string
  Id: string | null
  Nama: string | null
  Gender: string | null
  Tingkat: string | null
  Kelas: string | null
  Asal: string | null
  Kamar: string | null
  Asrama: string | null
  Instansi: string | null
  NominalTitipan: string | null
  TerbilangTitipan: string | null
  TglTitipan: string | null
  JamTitipan: string | null
  PetugasTitipan: string | null
}

export function terbilang(nilai: number): string {
  const n = Math.floor(Math.abs(Number(nilai) || 0))
  if (n === 0) return 'Nol'
  const satuan = [
    '', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima',
    'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh', 'Sebelas',
  ]
  if (n < 12) return satuan[n]
  if (n < 20) return `${satuan[n - 10]} Belas`
  if (n < 100) return `${satuan[Math.floor(n / 10)]} Puluh ${terbilang(n % 10)}`.trim()
  if (n < 200) return `Seratus ${terbilang(n - 100)}`.trim()
  if (n < 1000) return `${satuan[Math.floor(n / 100)]} Ratus ${terbilang(n % 100)}`.trim()
  if (n < 2000) return `Seribu ${terbilang(n - 1000)}`.trim()
  const skala: [number, string][] = [
    [1000000000, 'Miliar'],
    [1000000, 'Juta'],
    [1000, 'Ribu'],
  ]
  for (const [nilaiSkala, nama] of skala) {
    if (n >= nilaiSkala) {
      return `${terbilang(Math.floor(n / nilaiSkala))} ${nama} ${terbilang(n % nilaiSkala)}`.trim()
    }
  }
  return ''
}

export function formatRibuan(nilai: number): string {
  return nilai ? nilai.toLocaleString('id-ID') : ''
}

export function nominalDariTeks(teks: string | null | undefined): number {
  return Number(String(teks || '').replace(/[^0-9]/g, '')) || 0
}

function escapeHtml(nilai: string | null | undefined) {
  return String(nilai || '-')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

export function htmlBuktiTitipan(t: Titipan) {
  const asrama = (t.Asrama || '').toUpperCase()
  const baris: [string, string][] = [
    ['Nama', t.Nama || '-'],
    ['No. Induk', t.Id || '-'],
    ['L/P', t.Gender || '-'],
    ['Kamar', `${t.Kamar || '-'}  ${t.Asrama || ''}`.trim()],
    ['Kelas', `${t.Tingkat || '-'}  ( ${t.Kelas || '-'}  )`],
    ['Koordinator', t.Asal || '-'],
    ['Nominal', t.NominalTitipan || '-'],
    ['Terbilang', t.TerbilangTitipan || '-'],
  ]
  const tabel = baris
    .map(
      ([label, nilai]) =>
        `<tr><td class="label">${escapeHtml(label)}</td><td class="titik">:</td><td>${escapeHtml(nilai)}</td></tr>`
    )
    .join('')

  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(t.NoTitipan)}</title>
<style>
  @page { size: 10.7cm 11cm; margin: 4mm 5mm; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    color: #111827;
    font-family: Arial, Helvetica, sans-serif;
    font-size: 8.6pt;
    line-height: 1.3;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .kotak {
    border: 1.2px solid #111827;
    min-height: calc(11cm - 8mm - 2px);
    padding: 7px 10px 9px;
  }
  .kop { text-align: center; color: #07823a; }
  .kop .bismillah { font-size: 11pt; font-weight: 700; line-height: 1.25; }
  .kop .manajemen { font-size: 10.5pt; font-weight: 800; letter-spacing: .2px; line-height: 1.2; }
  .kop .judul { font-size: 10.5pt; font-weight: 800; letter-spacing: .2px; line-height: 1.2; }
  .kop .nomor { color: #111827; font-size: 9pt; margin-top: 1px; }
  .garis { border-top: 1.2px solid #111827; margin: 6px -10px 7px; }
  p { margin: 0 0 5px; }
  table { width: 100%; border-collapse: collapse; margin: 0 0 8px; }
  td { vertical-align: top; padding: 1px 0; }
  td.label { width: 78px; }
  td.titik { width: 12px; text-align: center; }
  .waktu { display: flex; justify-content: space-between; gap: 10px; }
  .tanggal { text-align: center; margin: 10px 0 0 45%; }
  .ttd { text-align: right; margin-top: 34px; padding-right: 6px; }
</style>
</head>
<body>
  <div class="kotak">
    <div class="kop">
      <div class="bismillah">بسم الله الر حمن الر حيم</div>
      <div class="manajemen">MANAJEMEN ASRAMA 130 ${escapeHtml(asrama)}</div>
      <div class="judul">TANDA BUKTI SERAH TERIMA UANG TUNAI</div>
      <div class="nomor">NO : ${escapeHtml(t.NoTitipan)}</div>
    </div>
    <div class="garis"></div>
    <p>Diterima dari :</p>
    <table>${tabel}</table>
    <p>Diberikan kepada petugas 130&nbsp;&nbsp;${escapeHtml(t.Asrama || '')}</p>
    <table style="margin-bottom:0">
      <tr><td class="label">Nama Petugas</td><td class="titik">:</td><td>${escapeHtml(t.PetugasTitipan || '-')}</td></tr>
      <tr>
        <td class="label">Waktu terima</td><td class="titik">:</td>
        <td><div class="waktu"><span>${escapeHtml(t.TglTitipan || '-')}</span><span>Jam : ${escapeHtml(t.JamTitipan || '-')}</span></div></td>
      </tr>
    </table>
    <div class="tanggal">Al-Zaytun,&nbsp;&nbsp;${escapeHtml(t.TglTitipan || '-')}</div>
    <div class="ttd">${escapeHtml(t.PetugasTitipan || '-')}</div>
  </div>
</body>
</html>`
}

export function cetakBuktiTitipan(t: Titipan): boolean {
  const jendela = window.open('', '_blank', 'width=700,height=800')
  if (!jendela) return false
  jendela.document.open()
  jendela.document.write(htmlBuktiTitipan(t))
  jendela.document.close()
  jendela.focus()
  window.setTimeout(() => jendela.print(), 350)
  return true
}

