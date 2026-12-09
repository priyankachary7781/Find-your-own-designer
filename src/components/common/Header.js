import logo from "../../logo.jpeg";
import "./common.css";

export default function Header() {
  return (
    <header className="dashboard-header">
      <div className="dashboard-header-brand">
        <span className="dashboard-header-brand-text">MY APP</span>
        <img src={logo} alt="logo" className="dashboard-header-logo" />
      </div>
    </header>
  );
}
