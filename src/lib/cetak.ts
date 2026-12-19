export function cetakHtml(html: string, jeda = 350): boolean {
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
  jendela.document.write(html)
  jendela.document.close()
  jendela.focus()
  window.setTimeout(() => {
    jendela.print()
    window.setTimeout(() => iframe.remove(), 1000)
  }, jeda)
  return true
}