import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

export default function Links() {
  const navigate = useNavigate();

  const [listing, setListing] = useState(undefined);
  const [links, setLinks] = useState({});

  useEffect(() => {
  const savedListing = localStorage.getItem("finalListing");

  if (savedListing) {
    setListing(JSON.parse(savedListing));
  } else {
    setListing(null);
  }

  const mockLinks = {
    reddit: "https://www.reddit.com/r/UCI/",
    zillow: "https://www.zillow.com/",
    facebook: "https://www.facebook.com/marketplace/",
    craigslist: "https://orangecounty.craigslist.org/",
  };

  setLinks(mockLinks);
}, []);

  // loading state
  if (listing === undefined) {
    return <div className="page-container">Loading...</div>;
  }

  // no data fallback
  if (listing === null) {
    return (
      <div className="page-container">
        <div className="card">
          <h2>No listing found</h2>
          <button
            className="primary-btn"
            onClick={() => navigate("/create")}
          >
            Create New Listing
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="create-page-layout">

      {/* LEFT: Confirmation + Listing */}
      <div className="form-card">
        <h2 className="success-title">🎉 Listings Posted!</h2>
        <p className="subtitle">
          Your property has been successfully published.
        </p>

        <hr />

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
      </div>

      {/* RIGHT: Links */}
      <div className="form-card platform-card">
        <h2>Your Listings</h2>
        <p className="subtitle">
          View your live posts on each platform.
        </p>

        <div className="platform-list">
          {Object.keys(links).length === 0 ? (
            <p>No links available yet.</p>
          ) : (
            Object.entries(links).map(([platform, url]) => (
              <div key={platform} className="platform-row">
                <div className="platform-info">
                  <span className="platform-name">
                    {platform.charAt(0).toUpperCase() + platform.slice(1)}
                  </span>
                  <span className="platform-subtitle">
                    Live listing
                  </span>
                </div>

                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="primary-btn small-btn"
                >
                  View
                </a>
              </div>
            ))
          )}
        </div>

        {/* Actions */}
        <div className="button-row">
          <button
            className="secondary-btn back-btn-inline"
            onClick={() => navigate("/")}
          >
            Back Home
          </button>

          <button
            className="primary-btn"
            onClick={() => navigate("/create")}
          >
            Create Another
          </button>
        </div>
      </div>
    </div>
  );
}