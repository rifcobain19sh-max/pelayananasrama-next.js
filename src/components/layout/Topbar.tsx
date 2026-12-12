'use client'

export default function Topbar({ onMenuClick }: { onMenuClick: () => void }) {
  return (
    <header className="app-topbar">
      <button className="btn-menu" onClick={onMenuClick} aria-label="Buka menu">
        ☰
      </button>
      <div className="topbar-title">Pelayanan Asrama</div>
      <div className="topbar-right">
        <div className="user-chip">
          <div className="user-avatar">AD</div>
          <div>
            <b>Admin</b>
            <span>CREATOR • Persahabatan</span>
          </div>
        </div>
      </div>
    </header>
  )
}