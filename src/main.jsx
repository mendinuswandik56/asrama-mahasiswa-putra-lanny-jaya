
import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./styles.css";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: "" };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      error: error?.message || "Kesalahan tidak diketahui"
    };
  }

  componentDidCatch(error, info) {
    console.error("AMPLJ Application Error:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: "100vh",
          padding: "30px 20px",
          background: "#faf9f6",
          color: "#351018",
          fontFamily: "Arial, sans-serif"
        }}>
          <h2>Terjadi Kesalahan</h2>
          <p>Dashboard AMPLJ mengalami kendala.</p>
          <pre style={{
            whiteSpace: "pre-wrap",
            overflowWrap: "anywhere",
            background: "#eee",
            padding: "15px",
            borderRadius: "8px"
          }}>
            {this.state.error}
          </pre>
          <button onClick={() => window.location.reload()}>
            Muat Ulang
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
