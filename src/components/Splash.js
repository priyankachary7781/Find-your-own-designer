import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

function Splash() {
  const navigate = useNavigate();

  useEffect(() => {
    setTimeout(() => {
      navigate("/explore");
    }, 2000);
  }, []);

  return (
    <div style={{
      height: "100vh",
      background: "linear-gradient(135deg, #F8F5FC, #EDE1FA, #D6BBF6)",
      display: "flex",
      justifyContent: "center",
      alignItems: "center"
    }}>
      <h1 style={{ fontSize: "48px", color: "#2F2F2F" }}>
        MY APP
      </h1>
    </div>
  );
}

export default Splash;
