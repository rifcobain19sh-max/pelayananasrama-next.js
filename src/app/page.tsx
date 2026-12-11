import Link from "next/link";

export default function Home() {
  return (
    <main style={{ maxWidth: 800, margin: "40px auto", padding: "0 20px", fontFamily: "Arial, sans-serif" }}>
      <h1 style={{ fontSize: 28, marginBottom: 4 }}>Pelayanan Asrama</h1>
      <p style={{ color: "#666", marginBottom: 24 }}>
        API: https://api.pelayananasrama.my.id
      </p>

      <div style={{ display: "grid", gap: 12 }}>
        <Link href="/pelanggaran" style={card}>
          <b>Daftar Kasus Pelanggaran</b>
          <span style={desc}>Lihat kode KSR001, KSS001, dst dari database</span>
        </Link>

        <Link href="/pelanggaran/input" style={card}>
          <b>Input Pelanggaran</b>
          <span style={desc}>Cari santri, pilih kasus, simpan — NoTransaksi otomatis</span>
        </Link>
      </div>
    </main>
  );
}

const card: React.CSSProperties = {
  display: "block",
  border: "1px solid #ddd",
  borderRadius: 10,
  padding: 16,
  textDecoration: "none",
  color: "#111",
  background: "#fff",
};

const desc: React.CSSProperties = {
  display: "block",
  color: "#666",
  fontSize: 13,
  marginTop: 4,
};