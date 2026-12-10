import logo from "../../logo.jpeg";

export default function Header() {
  return (
    <header style={{ display: 'flex', alignItems: 'center', width: '100%', padding: '12px 16px', background: '#fff', borderBottom: '1px solid #e3d8f2' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ fontSize: '20px', fontWeight: '700', color: '#3B165F' }}>MY APP</span>
        <img src={logo} alt="logo" style={{ height: '40px', width: '40px', borderRadius: '50%', objectFit: 'cover' }} />
      </div>
    </header>
  );
}
