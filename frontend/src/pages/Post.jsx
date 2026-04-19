import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

export default function Post() {
  const navigate = useNavigate();
  const [listing, setListing] = useState(undefined);
  const [selectedPlatforms, setSelectedPlatforms] = useState([]);
  const [credentials, setCredentials] = useState({});

  const PLATFORMS = [
    { id: "reddit", name: "Reddit", subtitle: "r/UCI", icon: "🤖" },
    { id: "zillow", name: "Zillow", subtitle: "Zillow listing", icon: "🏠" },
    { id: "facebook", name: "Facebook", subtitle: "Marketplace", icon: "📘" },
    { id: "craigslist", name: "Craigslist", subtitle: "Housing section", icon: "📋" },
    ];

    const togglePlatform = (id) => {
    setSelectedPlatforms((prev) =>
        prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
    };

    const handleCredentialChange = (platformId, field, value) => {
    setCredentials((prev) => ({
        ...prev,
        [platformId]: { ...prev[platformId], [field]: value },
    }));
    };

    const handlePost = (listing, selectedPlatforms, credentials) => {
        console.log("Posting credentials");
        navigate("/links");
    };

  useEffect(() => {
    const saved = localStorage.getItem("finalListing");

    console.log("Loaded from storage:", saved);

    if (saved) {
      setListing(JSON.parse(saved));
    } else {
      setListing(null);
    }
  }, []);

  if (listing === undefined) {
    return <div className="page-container">Loading...</div>;
  }

  if (listing === null) {
    return (
      <div className="page-container">
        <div className="card">
          <h2>No listing found</h2>

          <button
            className="primary-btn"
            onClick={() => navigate("/create")}
          >
            Go Create Listing
          </button>
        </div>
      </div>
    );
  }
  return (
  <div className="create-page-layout">

    {/* LEFT: Listing Preview */}
    <div className="form-card">
      <h2 className="subtitle">{listing.title}</h2>
      <p className="subtitle">{listing.address}</p>
      <p className="price">{listing.price}</p>

      <h3>Description</h3>
      <p>{listing.description}</p>

      <h3>Features</h3>
      <ul>
        {(listing.features || []).map((f, i) => (
          <li key={i}>{f}</li>
        ))}
      </ul>

      {/* Button INSIDE card */}
      <div className="button-row">
        <button
          className="primary-btn"
          onClick={() => {
            handlePost(listing, selectedPlatforms, credentials);
          }}
        >
          Post Listing
        </button>
      </div>
    </div>

    {/* RIGHT: Platform Selector */}
    <div className="form-card platform-card">
      <h2>Post To</h2>
      <p className="subtitle">
        Select where you want your listing published.
      </p>

      <div className="platform-list">
        {PLATFORMS.map((platform) => {
          const selected = selectedPlatforms.includes(platform.id);

          return (
            <div key={platform.id}>
              <div
                className={`platform-row ${
                  selected ? "platform-selected" : ""
                }`}
                onClick={() => togglePlatform(platform.id)}
              >
                <span className="platform-icon">
                  {platform.icon}
                </span>

                <div className="platform-info">
                  <span className="platform-name">
                    {platform.name}
                  </span>
                  <span className="platform-subtitle">
                    {platform.subtitle}
                  </span>
                </div>

                <div
                  className={`platform-toggle ${
                    selected ? "toggle-on" : ""
                  }`}
                >
                  {selected ? "✓" : "+"}
                </div>
              </div>

              {selected && (
                <div className="credentials-box">
                  <input
                    type="text"
                    className="platform-input"
                    placeholder={`${platform.name} username`}
                    value={credentials[platform.id]?.username || ""}
                    onChange={(e) =>
                      handleCredentialChange(
                        platform.id,
                        "username",
                        e.target.value
                      )
                    }
                    onClick={(e) => e.stopPropagation()}
                  />

                  <input
                    type="password"
                    className="platform-input"
                    placeholder={`${platform.name} password`}
                    value={credentials[platform.id]?.password || ""}
                    onChange={(e) =>
                      handleCredentialChange(
                        platform.id,
                        "password",
                        e.target.value
                      )
                    }
                    onClick={(e) => e.stopPropagation()}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="platform-summary">
        {selectedPlatforms.length === 0
          ? "No platforms selected"
          : `Posting to ${selectedPlatforms.length} platform${
              selectedPlatforms.length > 1 ? "s" : ""
            }`}
      </div>
    </div>
  </div>
);
}