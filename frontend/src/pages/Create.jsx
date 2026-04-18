import { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function Create() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    address: "",
    city: "",
    state: "",
    zip: "",
    name: "",
    email: "",
    phone: "",
    photos: []
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
  };

  const handleFileChange = (e) => {
    setForm({ ...form, photos: e.target.files });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    console.log("Form submitted:", form);
    // later: send to backend / AI
  };

  return (
    <div className="form-page">
      <div className="form-card">
        <h2>Create a Listing</h2>
        <p className="subtitle">
          Fill in the details and let AI generate your listing.
        </p>

        <form onSubmit={handleSubmit}>
          {/* Address */}
          <h3>Property Details</h3>

          <input
            type="text"
            name="address"
            placeholder="Street Address"
            value={form.address}
            onChange={handleChange}
            required
          />

          <div className="row">
            <input
              type="text"
              name="city"
              placeholder="City"
              value={form.city}
              onChange={handleChange}
              required
            />
            <input
              type="text"
              name="state"
              placeholder="State"
              value={form.state}
              onChange={handleChange}
              required
            />
            <input
              type="text"
              name="zip"
              placeholder="ZIP Code"
              value={form.zip}
              onChange={handleChange}
              required
            />
          </div>

          {/* Contact */}
          <h3>Contact Information</h3>

          <input
            type="text"
            name="name"
            placeholder="Full Name"
            value={form.name}
            onChange={handleChange}
            required
          />

          <input
            type="email"
            name="email"
            placeholder="Email Address"
            value={form.email}
            onChange={handleChange}
            required
          />

          <input
            type="tel"
            name="phone"
            placeholder="Phone Number"
            value={form.phone}
            onChange={handleChange}
          />

          {/* Upload */}
          <h3>Upload Photos</h3>

          <label className="upload-box">
            <input
              type="file"
              multiple
              onChange={handleFileChange}
            />
            <span>Click to upload or drag images here</span>
          </label>

          {/* Submit */}
          <div className="button-row">
          <button type="submit" className="primary-btn create-btn">
            Generate Listing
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