import { useState } from "react";
import { useNavigate } from "react-router-dom";

const mockListings = [
  { id: 1, title: "1 Bed 1 Bath Studio", location: "Irvine, CA", price: "$1,200/mo" },
  { id: 2, title: "Cheap Studio Sublease", location: "Irvine, CA", price: "$900/mo" },
  { id: 3, title: "2 Bed 1 Bath Apartment", location: "Irvine, CA", price: "$1,600/mo" },
  { id: 4, title: "2 Bed 2 Bath Apartment", location: "Irvine, CA", price: "$2,200/mo" },
];

export default function Browse() {
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState("");

  const filteredListings = mockListings.filter((item) => {
    const matchesQuery =
      item.title.toLowerCase().includes(query.toLowerCase());

    const matchesLocation =
      location === "" ||
      item.location.toLowerCase().includes(location.toLowerCase());

    return matchesQuery && matchesLocation;
  });

  return (
    <div className="browse-page">

      <h1 className="title">Browse Listings</h1>

      {/* Search Bar */}
      <input
        className="browse-search-bar"
        type="text"
        placeholder="Search listings (e.g. textbooks, sublease, bike...)"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      {/* Location Input */}
      <input
        className="browse-location-input"
        type="text"
        placeholder="Enter city/state (e.g. Irvine, CA)"
        value={location}
        onChange={(e) => setLocation(e.target.value)}
      />

      {/* Listings Grid */}
      <div className="browse-listings-grid">
        {filteredListings.map((item) => (
          <div key={item.id} className="listing-card">
            <h3>{item.title}</h3>
            <p>{item.location}</p>
            <p className="price">{item.price}</p>
          </div>
        ))}
      </div>
    </div>
  );
}