import { useNavigate } from "react-router-dom";

function Auth() {
  const navigate = useNavigate();

  return (
    <div style={{
      height: "100vh",
      background: "linear-gradient(135deg, #F8F5FC, #EDE1FA, #D6BBF6)",
      display: "flex",
      justifyContent: "center",
      alignItems: "center"
    }}>
      <div style={{
        background: "#fff",
        padding: "40px",
        borderRadius: "16px",
        width: "300px",
        textAlign: "center"
      }}>
        <h2>Welcome</h2>

        <button style={btn}>Login</button>

        {/* THIS IS THE IMPORTANT CHANGE */}
        <button
          style={{ ...btn, background: "#EDE1FA" }}
          onClick={() => navigate("/signup")}
        >
          Sign Up
        </button>

      </div>
    </div>
  );
}

const btn = {
  width: "100%",
  padding: "12px",
  marginTop: "12px",
  border: "none",
  borderRadius: "10px",
  cursor: "pointer",
};

export default Auth;
