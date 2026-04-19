import { useNavigate } from "react-router-dom";

export default function Home() {
  const navigate = useNavigate();

  return (
    <div className="home-container">
      {/* Navbar */}
      <div className="navbar">
        <h1 className="logo">Sublet.ai 🏡</h1>
      </div>

      <div className="background-decor">
        <div className="blob blob1"></div>
        <div className="blob blob2"></div>
      </div>
      {/* Hero Section */}
      <div className="hero">
        <div className="hero-content">
          <h2 className="hero-title">
            Create apartment listings in seconds
          </h2>
          <p className="hero-subtitle">
            Use AI to generate clean, professional listings without the hassle.
          </p>

          <button
            className="primary-btn hero-cta"
            onClick={() => navigate("/create")}
          >
            Get Started
          </button>
        </div>
        <div className="hero-list">
          <p className="hero-bullets">
             • Automatically detects amenities and appliances from apartment images
          </p>
          <p className="hero-bullets">
             • Adds context about the area surrounding your listing
          </p>
          <p className="hero-bullets">
             • Create copy-and-pasteable-listings for any website
          </p>
          <p className="hero-bullets">
             • Results generated in seconds!
          </p>
        </div>
      </div>
    </div>
  );
}