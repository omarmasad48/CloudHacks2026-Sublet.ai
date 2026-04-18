import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import Create from "./pages/Create";
import Browse from "./pages/Browse";
import Listing from "./pages/Listing";
import "./App.css";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/create" element={<Create />} />
        <Route path="/browse" element={<Browse />} />
        <Route path="/listing/:jobId" element={<Listing />} />
      </Routes>
    </Router>
  );
}