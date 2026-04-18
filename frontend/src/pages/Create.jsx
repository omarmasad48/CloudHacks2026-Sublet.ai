import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { getPresignedUrls, uploadToS3, startJob } from "../services/s3Upload";

const PLATFORMS = [
  { id: "reddit", name: "Reddit", subtitle: "r/UCI", icon: "🤖" },
  { id: "zillow", name: "Zillow", subtitle: "Zillow listing", icon: "🏠" },
  { id: "facebook", name: "Facebook", subtitle: "Marketplace", icon: "📘" },
  { id: "craigslist", name: "Craigslist", subtitle: "Housing section", icon: "📋" },
];

export default function Create() {
  const navigate = useNavigate();
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState({});
  const [labeledPhotos, setLabeledPhotos] = useState([]);
  const [selectedPlatforms, setSelectedPlatforms] = useState([]);

  const [form, setForm] = useState({
    address: "", city: "", state: "", zip: "",
    name: "", email: "", phone: "",
    dateStart: "", dateEnd: "",
  });

  const [credentials, setCredentials] = useState({});
// stores { reddit: { username: "", password: "" }, ... }

  const handleCredentialChange = (platformId, field, value) => {
    setCredentials((prev) => ({
      ...prev,
      [platformId]: { ...prev[platformId], [field]: value },
    }));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files).map((file) => ({
      file,
      label: "Bedroom",
    }));
    setLabeledPhotos((prev) => [...prev, ...files]);
    e.target.value = "";
  };

  const togglePlatform = (id) => {
    setSelectedPlatforms((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    console.log("Photos ready to upload:", labeledPhotos);
    console.log("Form data:", form);
    console.log("Platforms:", selectedPlatforms);
    if (!labeledPhotos.length) return;
    setUploading(true);

    try {
      const jobId = crypto.randomUUID();
      const { urls } = await getPresignedUrls(labeledPhotos, jobId);
      console.log("Presigned URL response:", urls);

      await Promise.all(
        labeledPhotos.map((photo) => {
          const roomKey = photo.label.toLowerCase().replace(" ", "_");
          const url = urls[roomKey];
          return uploadToS3(url, photo.file, (pct) =>
            setProgress((prev) => ({ ...prev, [photo.file.name]: pct }))
          );
        })
      );

      await startJob(jobId, labeledPhotos, form, selectedPlatforms, credentials);
      navigate(`/listing/${jobId}`);
    } catch (err) {
      console.error("Upload failed:", err);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="create-page-layout">

      {/* LEFT: existing form */}
      <div className="form-card">
        <h2>Create a Listing</h2>
        <p className="subtitle">Fill in the details and let AI generate your listing.</p>

        <form onSubmit={handleSubmit}>
          <h3>Property Details</h3>

          <input
            type="text" name="address" placeholder="Street Address"
            value={form.address} onChange={handleChange} required
          />

          <div className="row">
            <input type="text" name="city" placeholder="City" value={form.city} onChange={handleChange} required />
            <input type="text" name="state" placeholder="State" value={form.state} onChange={handleChange} required />
            <input type="text" name="zip" placeholder="ZIP Code" value={form.zip} onChange={handleChange} required />
          </div>

          <h3>Contact Information</h3>

          <input type="text" name="name" placeholder="Full Name" value={form.name} onChange={handleChange} required />
          <input type="email" name="email" placeholder="Email Address" value={form.email} onChange={handleChange} required />
          <input type="tel" name="phone" placeholder="Phone Number" value={form.phone} onChange={handleChange} />

          <h3>Upload Photos</h3>

          <label
            className="upload-box"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const files = Array.from(e.dataTransfer.files).map((file) => ({ file, label: "Bedroom" }));
              setLabeledPhotos((prev) => [...prev, ...files]);
            }}
          >
            <input type="file" multiple onChange={handleFileChange} />
            {labeledPhotos.length === 0 ? (
              <span>Click to upload or drag images here</span>
            ) : (
              <div className="photo-preview-grid">
                {labeledPhotos.map((photo, i) => (
                  <div key={i} className="photo-preview-card">
                    <img src={URL.createObjectURL(photo.file)} alt={photo.label} />
                    <button
                      type="button"
                      className="delete-photo-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        setLabeledPhotos((prev) => prev.filter((_, idx) => idx !== i));
                      }}
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
          </label>

          <div className="button-row">
            <button type="submit" className="primary-btn create-btn" disabled={uploading}>
              {uploading ? "Uploading..." : "Generate Listing"}
            </button>
            <button type="button" className="secondary-btn back-btn-inline" onClick={() => navigate("/")}>
              Back Home
            </button>
          </div>
        </form>
      </div>

      {/* RIGHT: platform selector */}
      <div className="form-card platform-card">
        <h2>Post To</h2>
        <p className="subtitle">Select where you want your listing published.</p>

        <div className="platform-list">
          {PLATFORMS.map((platform) => {
            const selected = selectedPlatforms.includes(platform.id);
            return (
              <div key={platform.id}>
                <div
                  className={`platform-row ${selected ? "platform-selected" : ""}`}
                  onClick={() => togglePlatform(platform.id)}
                >
                  <span className="platform-icon">{platform.icon}</span>
                  <div className="platform-info">
                    <span className="platform-name">{platform.name}</span>
                    <span className="platform-subtitle">{platform.subtitle}</span>
                  </div>
                  <div className={`platform-toggle ${selected ? "toggle-on" : ""}`}>
                    {selected ? "✓" : "+"}
                  </div>
                </div>

                {/* Credentials — only show when selected */}
                {selected && (
                  <div style={{ padding: "10px 12px", borderLeft: "3px solid #1D9E75", marginBottom: "8px" }}>
                    <input
                      type="text"
                      placeholder={`${platform.name} username`}
                      value={credentials[platform.id]?.username || ""}
                      onChange={(e) => handleCredentialChange(platform.id, "username", e.target.value)}
                      onClick={(e) => e.stopPropagation()}
                      style={{ marginBottom: "6px" }}
                    />
                    <input
                      type="password"
                      placeholder={`${platform.name} password`}
                      value={credentials[platform.id]?.password || ""}
                      onChange={(e) => handleCredentialChange(platform.id, "password", e.target.value)}
                      onClick={(e) => e.stopPropagation()}
                      style={{ marginBottom: "0" }}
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
            : `Posting to ${selectedPlatforms.length} platform${selectedPlatforms.length > 1 ? "s" : ""}`}
        </div>
      </div>

    </div>
  );
}