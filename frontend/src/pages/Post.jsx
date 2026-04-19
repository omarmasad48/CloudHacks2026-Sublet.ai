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

    const handleCopyListing = async () => {
      if (!listing) return;

      const text = `
      🏠 ${listing.title}
      📍 ${listing.address}

      ${listing.furnished ? "✓ Furnished\n" : ""}

      AMENITIES:
      ${(listing.amenities || []).join("\n")}

      NEARBY:
      ${(listing.features || []).join("\n")}
        `.trim();

        try {
          await navigator.clipboard.writeText(text);
          alert("Listing copied to clipboard!");
        } catch (err) {
          console.error("Copy failed:", err);
        }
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
      {listing.furnished && (
        <p style={{ color: "#1D9E75", fontWeight: 600 }}>✓ Furnished</p>
      )}

      <h3>Amenities</h3>
      <ul>
        {(listing.amenities || []).slice(0, 9).map((a, i) => (
          <li key={i}>{a}</li>
        ))}
      </ul>

      <h3>Nearby</h3>
      <ul>
        {(listing.features || []).map((f, i) => (
          <li key={i}>{f.replace(/_/g, ' ')}</li>
        ))}
      </ul>

      {/* Button INSIDE card */}
      <div className="button-row">
        <button
          className="secondary-btn back-btn-inline"
          onClick={() => navigate("/")}
        >
          Home
        </button>

        <button
          className="primary-btn"
          onClick={handleCopyListing}
        >
          Copy Listing
        </button>
      </div>
    </div>
  </div>
);
}