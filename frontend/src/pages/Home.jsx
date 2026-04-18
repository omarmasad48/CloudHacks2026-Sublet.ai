import { useNavigate } from "react-router-dom";

export default function Home() {
  const navigate = useNavigate();

  return (
    <div className="home-container">
      {/* Header */}
      <div className="hero">
        <h1 className="hero-title">zotLeasing 🏡</h1>
        <p className="hero-subtitle">
          Create and explore apartment listings powered by AI
        </p>
      </div>

      {/* Split sections */}
      <div className="split-container">
        {/* Create Section */}
        <div
          className="split left"
          onClick={() => navigate("/create")}
        >
          <h2>Create Listings</h2>
          <ul>
            <li>Generate descriptions with AI</li>
            <li>Save time writing listings</li>
            <li>Highlight key amenities instantly</li>
          </ul>
          <button className="split-btn primary-btn">
            Create New Listing
          </button>
        </div>

        {/* Browse Section */}
        <div
          className="split right"
          onClick={() => navigate("/browse")}
        >
          <h2>Browse Listings</h2>
          <ul>
            <li>Explore available apartments</li>
            <li>Compare listings easily</li>
            <li>Find your next home faster</li>
          </ul>
          <button className="split-btn secondary-btn">
            Browse Listings
          </button>
        </div>
      </div>
    </div>
  );
}