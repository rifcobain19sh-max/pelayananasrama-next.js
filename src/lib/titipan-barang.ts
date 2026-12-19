
export type TitipanBarang = {
  IdBarang: number
  TglBarangDate: string | null
  NoBarang: string
  Id: string | null
  Nama: string | null
  Gender: string | null
  Tingkat: string | null
  Kelas: string | null
  Asal: string | null
  Kamar: string | null
  Asrama: string | null
  Instansi: string | null
  KeteranganBarang: string | null
  TglBarang: string | null
  JamBarang: string | null
  PetugasBarang: string | null
}

function escapeHtml(nilai: string | null | undefined) {
  return String(nilai || '-')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

export function htmlBuktiTitipanBarang(t: TitipanBarang) {
  const asrama = (t.Asrama || '').toUpperCase()
  const baris: [string, string][] = [
    ['Nama', t.Nama || '-'],
    ['No. Induk', t.Id || '-'],
    ['L/P', t.Gender || '-'],
    ['Kamar', `${t.Kamar || '-'}  ${t.Asrama || ''}`.trim()],
    ['Kelas', `${t.Tingkat || '-'}  ( ${t.Kelas || '-'}  )`],
    ['Koordinator', t.Asal || '-'],
    ['Keterangan', t.KeteranganBarang || '-'],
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
<title>${escapeHtml(t.NoBarang)}</title>
<style>
  @page { size: 10.7cm 11cm; margin: 3mm 4mm; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    color: #111827;
    font-family: Arial, Helvetica, sans-serif;
    font-size: 8.2pt;
    line-height: 1.22;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .kotak {
    border: 1.2px solid #111827;
    height: calc(11cm - 6mm - 2px);
    padding: 6px 9px 8px;
    position: relative;
    overflow: hidden;
  }
  .kop { text-align: center; color: #07823a; }
  .kop .bismillah { font-size: 10.5pt; font-weight: 700; line-height: 1.2; }
  .kop .manajemen { font-size: 10pt; font-weight: 800; letter-spacing: .2px; line-height: 1.15; }
  .kop .judul { font-size: 10pt; font-weight: 800; letter-spacing: .2px; line-height: 1.15; }
  .kop .nomor { color: #111827; font-size: 8.6pt; margin-top: 1px; }
  .garis { border-top: 1.2px solid #111827; margin: 5px -9px 6px; }
  p { margin: 0 0 4px; }
  table { width: 100%; border-collapse: collapse; margin: 0 0 6px; }
  td { vertical-align: top; padding: 0.5px 0; }
  td.label { width: 78px; }
  td.titik { width: 12px; text-align: center; }
  .waktu { display: flex; justify-content: space-between; gap: 10px; }
  .tanggal { text-align: center; margin: 7px 0 0 45%; }
  .ttd { position: absolute; right: 14px; bottom: 9px; text-align: right; }
</style>
</head>
<body>
  <div class="kotak">
    <div class="kop">
      <div class="bismillah">بسم الله الر حمن الر حيم</div>
      <div class="manajemen">MANAJEMEN ASRAMA 130 ${escapeHtml(asrama)}</div>
      <div class="judul">TANDA BUKTI SERAH TERIMA BARANG</div>
      <div class="nomor">NO : ${escapeHtml(t.NoBarang)}</div>
    </div>
    <div class="garis"></div>
    <p>Diterima dari :</p>
    <table>${tabel}</table>
    <p>Diberikan kepada petugas 130&nbsp;&nbsp;${escapeHtml(t.Asrama || '')}</p>
    <table style="margin-bottom:0">
      <tr><td class="label">Nama Petugas</td><td class="titik">:</td><td>${escapeHtml(t.PetugasBarang || '-')}</td></tr>
      <tr>
        <td class="label">Waktu terima</td><td class="titik">:</td>
        <td><div class="waktu"><span>${escapeHtml(t.TglBarang || '-')}</span><span>Jam : ${escapeHtml(t.JamBarang || '-')}</span></div></td>
      </tr>
    </table>
    <div class="tanggal">Al-Zaytun,&nbsp;&nbsp;${escapeHtml(t.TglBarang || '-')}</div>
    <div class="ttd">${escapeHtml(t.PetugasBarang || '-')}</div>
  </div>
</body>
</html>`
}

export function cetakBuktiTitipanBarang(t: TitipanBarang): boolean {
  const iframe = document.createElement('iframe')
  iframe.style.position = 'fixed'
  iframe.style.right = '0'
  iframe.style.bottom = '0'
  iframe.style.width = '0'
  iframe.style.height = '0'
  iframe.style.border = '0'
  document.body.appendChild(iframe)

  const jendela = iframe.contentWindow
  if (!jendela) {
    iframe.remove()
    return false
  }

  jendela.document.open()
  jendela.document.write(htmlBuktiTitipanBarang(t))
  jendela.document.close()
  jendela.focus()
  window.setTimeout(() => {
    jendela.print()
    window.setTimeout(() => iframe.remove(), 1000)
  }, 350)
  return true
}

