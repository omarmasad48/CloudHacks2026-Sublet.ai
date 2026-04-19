import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { getPresignedUrls, uploadToS3, startJob } from "../services/s3Upload";

export default function Create() {
  const navigate = useNavigate();
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState({});
  const [labeledPhotos, setLabeledPhotos] = useState([]);

  const [form, setForm] = useState({
    address: "", city: "", state: "", zip: "",
    name: "", email: "", phone: "",
    dateStart: "", dateEnd: "",
  });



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

  const handleSubmit = async (e) => {
    e.preventDefault();
    console.log("Photos ready to upload:", labeledPhotos);
    console.log("Form data:", form);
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

      await startJob(jobId, labeledPhotos, form);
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
            <button
              type="submit"
              className="primary-btn create-btn"
              disabled={uploading}
            >
              {uploading ? "Uploading..." : "Generate Listing"}
            </button>

            <button
              type="button"
              className="secondary-btn back-btn-inline"
              onClick={() => navigate("/")}
            >
              Back Home
            </button>
          </div>
        </form>
      </div>

    </div>
  );
}