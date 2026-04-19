import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";

const POLL_URL = import.meta.env.POLL_URL;

export default function ListingGeneration() {
  const { jobId } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [listing, setListing] = useState(null);
  const [editMode, setEditMode] = useState(false);

  useEffect(() => {
  let intervalId;
  const poll = async () => {
  try {
    console.log("poll start");
    const res = await fetch(
      `https://bepjz0ymka.execute-api.us-west-2.amazonaws.com/02/agent-result?jobId=${jobId}`
    );
    console.log("poll start 2");

    const result = await res.json().catch(() => null);

    if (!result) return;

    console.log("RAW RESULT:", result);

    if (result.status === "complete") {

      const data = result.data;
      const profile = data.propertyProfile;

      const bedrooms = profile?.bedrooms;
      const bathrooms = profile?.bathrooms;
      const furnished = profile?.furnished;

      console.log(bedrooms);
      console.log(bathrooms);
      console.log(furnished);

      const title = `${bedrooms}BR ${bathrooms}BA ${
          furnished ? "Furnished " : ""
      }Apartment`;

      setListing({
        title,
        address: data.contextResult?.address?.formatted_address || "",
        amenities: data.propertyProfile?.amenities || [],
        furnished: data.propertyProfile?.furnished ?? false,
        // convert nearby_places → features list
        features:
        data.contextResult?.nearby_places?.map(
            (place) => `${place.name} (${place.type})`
        ) || [],
    });
      setLoading(false);
      clearInterval(intervalId);
    }
    else if (result.status === "processing" || result.status === "proceeding") {
      console.log("Still processing... continuing to poll");
      return; // just exit this poll cycle
    }
  } catch (err) {
    console.error("Polling error:", err);
  }
  };

  // run immediately once
  console.log("1st poll");
  poll();

  // then every 3 seconds
  intervalId = setInterval(poll, 3000);

  return () => clearInterval(intervalId);
}, [jobId]);
  const handleChange = (field, value) => {
    setListing((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleConfirm = () => {
    localStorage.setItem("finalListing", JSON.stringify(listing));
    navigate("/post");
  };

  return (
    <div className="page-container">
      <div className="card">

        {/* LOADING STATE */}
        {loading ? (
          <div className="loading-state">
            <h2 className="subtitle">Generating your listing</h2>
            <div className="spinner" />
            <p className="subtitle">
              Our AI is writing your optimized rental listing...
            </p>
          </div>
        ) : (
          <>
            {/* HEADER ACTIONS */}
            <div className="top-actions">
              <button
                className="back-btn"
                onClick={() => navigate(-1)}
              >
                ← Back
              </button>

              <button
                className="edit-btn"
                onClick={() => setEditMode(!editMode)}
              >
                {editMode ? "Preview" : "Edit"}
              </button>
            </div>

            {/* TITLE */}
            {editMode ? (
              <input
                className="edit-input title-input"
                value={listing.title}
                onChange={(e) => handleChange("title", e.target.value)}
              />
            ) : (
              <h2 className = "subtitle">{listing.title}</h2>
            )}

            {/* ADDRESS */}
            {editMode ? (
              <input
                className="edit-input"
                value={listing.address}
                onChange={(e) => handleChange("address", e.target.value)}
              />
            ) : (
              <p className="subtitle">{listing.address}</p>
            )}

            {/* FURNISHED */}
            {listing.furnished && (
              <p style={{ color: "#1D9E75", fontWeight: 600 }}>✓ Furnished</p>
            )}

            {/* AMENITIES */}
            <div style={{ marginTop: "20px" }}>
              <h3>Amenities</h3>

              {editMode ? (
                <textarea
                  className="edit-textarea"
                  value={(listing.amenities || []).join("\n")}
                  onChange={(e) =>
                    handleChange("amenities", e.target.value.split("\n"))
                  }
                />
              ) : (
                <ul>
                  {(listing.amenities || []).slice(0, 9).map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              )}
            </div>

            {/* FEATURES */}
            <div style={{ marginTop: "20px" }}>
              <h3>Features</h3>

              {editMode ? (
                <textarea
                  className="edit-textarea"
                  value={listing.features.join("\n")}
                  onChange={(e) =>
                    handleChange(
                      "features",
                      e.target.value.split("\n")
                    )
                  }
                />
              ) : (
                <ul>
                  {listing.features.map((f, i) => (
                    <li key={i}>{f.replace(/_/g, ' ')}</li>
                  ))}
                </ul>
              )}
            </div>

            {/* ACTION BUTTONS */}
            <div className="button-row">
              <button
                className="primary-btn confirm-btn"
                onClick={handleConfirm}
              >
                Confirm Listing
              </button>
            </div>

            

          </>
        )}
      </div>
    </div>
  );
}