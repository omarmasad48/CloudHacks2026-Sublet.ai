import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import Create from "./pages/Create";
import Listing from "./pages/Listing";
import Links from "./pages/Links";
import Post from "./pages/Post";
import "./App.css";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/create" element={<Create />} />
        <Route path="/listing/:jobId" element={<Listing />} />
        <Route path="/post" element={<Post />} />
        <Route path="/links" element={<Links />} />
      </Routes>
    </Router>
  );
}