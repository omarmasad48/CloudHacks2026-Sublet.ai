import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

const STAGES = [
  {
    id: "upload",
    label: "Photos uploaded to S3",
    description: "Your room photos are stored and ready for analysis",
  },
  {
    id: "vision",
    label: "Vision analysis",
    description: "AI analyzing each room photo for amenities and features",
  },
  {
    id: "context",
    label: "UCI context",
    description: "Fetching commute times, nearby places, and comparable rent",
  },
  {
    id: "generate",
    label: "Generating listings",
    description: "Writing platform-native listings for each site",
  },
  {
    id: "post",
    label: "Posting to platforms",
    description: "Publishing your listing to selected platforms",
  },
];

export default function Listing() {
  const { jobId } = useParams();
  const [completedStages, setCompletedStages] = useState(["upload"]);
  const [details, setDetails] = useState({
    // vision details: what AI found per room
    // context details: commute times, nearby places, rent estimate
    // post details: links to posted listings
  });
  const [done, setDone] = useState(false);
  const [listings, setListings] = useState(null);
  const [wsConnected, setWsConnected] = useState(false);

  useEffect(() => {
    // TEMP simulation — replace with WebSocket when Person 4 is ready
    const stages = ["vision", "context", "generate", "post"];
    const stageDetails = {
      vision: [
        "Bedroom: queen bed, desk, natural light, closet",
        "Kitchen: stainless appliances, granite counters, dishwasher",
        "Bathroom: updated fixtures, good condition",
      ],
      context: [
        "12 min drive to UCI campus",
        "8 min walk to Albertsons",
        "Comparable rent in area: $1,650–$1,900/mo",
      ],
      generate: [
        "Reddit listing written (casual tone)",
        "Zillow listing written (formal tone)",
        "Facebook listing written (punchy tone)",
      ],
      post: [
        "Posted to r/UCI",
        "Posted to Zillow",
        "Posted to Facebook Marketplace",
      ],
    };

    let i = 0;
    const interval = setInterval(() => {
      if (i >= stages.length) {
        clearInterval(interval);
        setDone(true);
        setListings({
          reddit: "Hey r/UCI! Got a cozy sublease available Aug–Sep near campus. 1BR with full kitchen, granite counters, stainless appliances. 12 min drive to UCI. DM for details!",
          zillow: "Spacious one-bedroom sublease available August 1 – September 30. Features updated kitchen with stainless steel appliances and granite countertops. 12-minute commute to UC Irvine. Contact for showing.",
          facebook: "🏠 Sublease available NOW near UCI! Fully furnished bedroom, modern kitchen, great location. $1,750/mo. Aug–Sep only. Message me!",
        });
        return;
      }
      const stage = stages[i];
      setCompletedStages((prev) => [...prev, stage]);
      setDetails((prev) => ({
        ...prev,
        [stage]: stageDetails[stage],
      }));
      i++;
    }, 2500);

    return () => clearInterval(interval);

    // REAL WebSocket implementation (uncomment when Person 4 is ready):
    // const ws = new WebSocket(`${import.meta.env.VITE_WS_URL}?jobId=${jobId}`);
    // setWsConnected(true);
    // ws.onmessage = (event) => {
    //   const msg = JSON.parse(event.data);
    //   setCompletedStages((prev) =>
    //     prev.includes(msg.stage) ? prev : [...prev, msg.stage]
    //   );
    //   if (msg.detail) {
    //     setDetails((prev) => ({
    //       ...prev,
    //       [msg.stage]: [...(prev[msg.stage] || []), msg.detail],
    //     }));
    //   }
    //   if (msg.done) {
    //     setDone(true);
    //     setListings(msg.listings);
    //   }
    // };
    // ws.onerror = (err) => console.error("WebSocket error:", err);
    // return () => ws.close();
  }, [jobId]);

  const getStatus = (stageId) => {
    if (completedStages.includes(stageId)) return "done";
    const stageIds = STAGES.map((s) => s.id);
    const lastCompleted = completedStages[completedStages.length - 1];
    const lastIdx = stageIds.indexOf(lastCompleted);
    const thisIdx = stageIds.indexOf(stageId);
    if (thisIdx === lastIdx + 1) return "active";
    return "pending";
  };

  const statusIcon = (status) => {
    if (status === "done") return "✓";
    if (status === "active") return "⟳";
    return "◯";
  };

  const statusColor = (status) => {
    if (status === "done") return "#1D9E75";
    if (status === "active") return "#111";
    return "#bbb";
  };

  return (
    <div className="form-page">
      <div className="form-card" style={{ maxWidth: "640px" }}>

        <h2>Generating Your Listing</h2>
        <p className="subtitle">
          {done ? "Your listing is live! 🎉" : "Sit tight while we handle everything..."}
        </p>

        <p style={{ fontSize: "11px", color: "#aaa", fontFamily: "monospace", marginBottom: "1.5rem" }}>
          Job ID: {jobId}
        </p>

        {/* Pipeline stages */}
        <div>
          {STAGES.map((stage) => {
            const status = getStatus(stage.id);
            return (
              <div key={stage.id} style={{ marginBottom: "1rem" }}>

                {/* Stage row */}
                <div style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  padding: "12px 0",
                  borderBottom: "1px solid #f0f0f0",
                }}>
                  <span style={{
                    fontSize: "16px",
                    width: "24px",
                    textAlign: "center",
                    color: statusColor(status),
                    animation: status === "active" ? "spin 1s linear infinite" : "none",
                  }}>
                    {statusIcon(status)}
                  </span>
                  <div style={{ flex: 1 }}>
                    <p style={{
                      margin: 0,
                      fontWeight: status === "active" ? "600" : "400",
                      color: statusColor(status),
                      fontSize: "15px",
                    }}>
                      {stage.label}
                    </p>
                    {status === "active" && (
                      <p style={{ margin: 0, fontSize: "12px", color: "#888" }}>
                        {stage.description}
                      </p>
                    )}
                  </div>
                </div>

                {/* Per-stage details */}
                {details[stage.id] && (
                  <div style={{ paddingLeft: "36px", paddingTop: "6px", paddingBottom: "4px" }}>
                    {details[stage.id].map((d, i) => (
                      <p key={i} style={{
                        fontSize: "13px",
                        color: "#555",
                        margin: "3px 0",
                      }}>
                        → {d}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Final generated listings */}
        {done && listings && (
          <div style={{ marginTop: "2rem" }}>
            <h3 style={{ marginBottom: "1rem" }}>Your Listings</h3>
            {Object.entries(listings).map(([platform, text]) => (
              <div key={platform} style={{
                marginBottom: "1rem",
                padding: "1rem",
                border: "1px solid #e0e0e0",
                borderRadius: "10px",
              }}>
                <p style={{
                  fontWeight: "600",
                  marginBottom: "8px",
                  textTransform: "capitalize",
                  color: "#111",
                }}>
                  {platform === "reddit" ? "🤖 Reddit" : platform === "zillow" ? "🏠 Zillow" : "📘 Facebook"}
                </p>
                <p style={{
                  fontSize: "14px",
                  color: "#444",
                  whiteSpace: "pre-wrap",
                  lineHeight: "1.6",
                  margin: 0,
                }}>
                  {text}
                </p>
              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  );
}