import { useState, useEffect } from "react";
import MapPicker from "../components/MapPicker";
import { submitReport, aiAssist } from "../api";

const CATEGORIES = [
  "potholes",
  "electricity",
  "water",
  "waste",
  "parks",
  "govt buildings",
  "bridges",
];

export default function ReportForm() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [department, setDepartment] = useState("");
  const [urgency, setUrgency] = useState("");
  const [coords, setCoords] = useState(null);
  const [latInput, setLatInput] = useState("");
  const [lngInput, setLngInput] = useState("");
  const [image, setImage] = useState(null);

  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [aiSuggestions, setAiSuggestions] = useState(null);
  const [descriptionIndex, setDescriptionIndex] = useState(0);

  // Sync lat/lng when coords changes
  useEffect(() => {
    if (coords?.coords?.length === 2) {
      setLatInput(coords.coords[0].toString());
      setLngInput(coords.coords[1].toString());
    }
  }, [coords]);

  // Use browser geolocation
  const useMyLocation = () => {
    if (!navigator.geolocation) return alert("Geolocation not supported");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;

        let locationName = "Unknown location";
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`
          );
          const data = await res.json();
          locationName = data.display_name || "Unknown location";
        } catch {
          console.warn("Reverse geocoding failed");
        }

        setCoords({ coords: [lat, lng], locationName });
      },
      (err) => alert("Location error: " + err.message)
    );
  };

  // -----------------------------
  // AI Assist (FastAPI backend)
  // -----------------------------
  const onAiAssist = async () => {
    if (!title && !description && !category && !department && !urgency && !image) {
      return alert("Provide at least one input for AI to assist");
    }

    setAiLoading(true);
    setAiError("");

    try {
      const data = await aiAssist({
        title,
        description,
        category,
        department,
        urgency,
        image,
      });

      console.log("AI Assist response:", data);
      setAiSuggestions(data);
      setDescriptionIndex(0);

      // Always apply AI suggestions (overwrite user input)
      if (data.inferred_title) setTitle(data.inferred_title);
      if (data.description) setDescription(data.description);
      if (data.suggested_category) setCategory(data.suggested_category);
      if (data.suggested_department) setDepartment(data.suggested_department);
      if (data.suggested_urgency) setUrgency(data.suggested_urgency);
    } catch (e) {
      console.error("AI Assist error:", e);
      setAiError("AI Assist failed. Try again.");
    } finally {
      setAiLoading(false);
    }
  };

  // Cycle through alternative AI descriptions
  const onRefreshDescription = () => {
    if (!aiSuggestions?.descriptions || aiSuggestions.descriptions.length <= 1) {
      return alert("No alternative AI descriptions available.");
    }
    const nextIndex = (descriptionIndex + 1) % aiSuggestions.descriptions.length;
    setDescription(aiSuggestions.descriptions[nextIndex]);
    setDescriptionIndex(nextIndex);
  };

  // Manual lat/lng update
  const handleManualCoords = async () => {
    const lat = parseFloat(latInput);
    const lng = parseFloat(lngInput);
    if (isNaN(lat) || isNaN(lng))
      return alert("Enter valid numbers for latitude and longitude");

    let locationName = "Unknown location";
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`
      );
      const data = await res.json();
      locationName = data.display_name || "Unknown location";
    } catch {
      console.warn("Reverse geocoding failed");
    }

    setCoords({ coords: [lat, lng], locationName });
  };

  // -----------------------------
  // Submit Report (FastAPI backend)
  // -----------------------------
  const onSubmit = async (e) => {
    e.preventDefault();

    const latitude = coords?.coords?.[0] ?? parseFloat(latInput);
    const longitude = coords?.coords?.[1] ?? parseFloat(lngInput);

    if (!latitude || !longitude) return alert("Please set your location");

    try {
      const data = await submitReport({
        title,
        description,
        category,
        department,
        urgency,
        latitude,
        longitude,
        location_name: coords?.locationName || "Unknown",
        image,
      });

      alert("Report submitted. ID: " + data.id);

      // Reset form
      setTitle("");
      setDescription("");
      setCategory("");
      setDepartment("");
      setUrgency("");
      setCoords(null);
      setLatInput("");
      setLngInput("");
      setImage(null);
      setAiSuggestions(null);
      setDescriptionIndex(0);
    } catch (e) {
      console.error(e);
      alert("Submit failed");
    }
  };

  return (
    <div style={{ maxWidth: 800, margin: "0 auto" }}>
      <h1>NagarAvedan – New Report</h1>

      {/* Map Picker */}
      <MapPicker value={coords} onChange={setCoords} />

      {/* Location controls */}
      <div style={{ margin: "12px 0" }}>
        <button type="button" onClick={useMyLocation} style={{ marginRight: 8 }}>
          Use My Location
        </button>
        <input
          type="text"
          placeholder="Latitude"
          value={latInput}
          onChange={(e) => setLatInput(e.target.value)}
          style={{ marginRight: 8 }}
        />
        <input
          type="text"
          placeholder="Longitude"
          value={lngInput}
          onChange={(e) => setLngInput(e.target.value)}
          style={{ marginRight: 8 }}
        />
        <button type="button" onClick={handleManualCoords}>
          Set Location
        </button>
      </div>

      {/* Report Form */}
      <form onSubmit={onSubmit} style={{ marginTop: 12 }}>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Title (optional)"
          style={{ width: "100%", padding: 8, marginBottom: 8 }}
        />
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe the issue clearly"
          rows={5}
          style={{ width: "100%", padding: 8, marginBottom: 8 }}
        />
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr 1fr",
            gap: 8,
            marginBottom: 8,
          }}
        >
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            style={{ padding: 8 }}
          >
            <option value="">Category (optional)</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            placeholder="Department (AI can fill)"
            style={{ padding: 8 }}
          />
          <select
            value={urgency}
            onChange={(e) => setUrgency(e.target.value)}
            style={{ padding: 8 }}
          >
            <option value="">Urgency</option>
            <option value="LOW">LOW</option>
            <option value="MEDIUM">MEDIUM</option>
            <option value="HIGH">HIGH</option>
          </select>
        </div>

        <input
          type="file"
          accept="image/*"
          onChange={(e) => setImage(e.target.files?.[0] || null)}
          style={{ marginBottom: 8 }}
        />

        {aiError && <p style={{ color: "red" }}>{aiError}</p>}

        <div style={{ display: "flex", gap: 8 }}>
          <button
            type="button"
            onClick={onAiAssist}
            disabled={aiLoading}
            style={{ padding: "8px 12px" }}
          >
            {aiLoading ? "AI working…" : "AI Assist"}
          </button>
          <button
            type="button"
            onClick={onRefreshDescription}
            disabled={aiLoading || !aiSuggestions?.descriptions}
            style={{ padding: "8px 12px" }}
          >
            Refresh Description
          </button>
          <button type="submit" style={{ padding: "8px 12px" }}>
            Submit
          </button>
        </div>
      </form>

      {/* Location display */}
      {coords?.coords && coords.coords.length === 2 && (
        <p style={{ marginTop: 12, fontSize: 14 }}>
          <b>Selected Location:</b> {coords.coords[0]}, {coords.coords[1]} <br />
          <b>Address:</b> {coords.locationName}
        </p>
      )}

      {/* AI Suggestions */}
      {aiSuggestions && (
        <div style={{ marginTop: 16 }}>
          {aiSuggestions.inferred_title && (
            <p>
              <b>AI Title:</b> {aiSuggestions.inferred_title}
            </p>
          )}
          {aiSuggestions.suggested_department && (
            <p>
              <b>AI Department:</b> {aiSuggestions.suggested_department}
            </p>
          )}
          {aiSuggestions.suggested_urgency && (
            <p>
              <b>AI Urgency:</b> {aiSuggestions.suggested_urgency}
            </p>
          )}
          {aiSuggestions.tags?.length > 0 && (
            <p>
              <b>AI Tags:</b> {aiSuggestions.tags.join(", ")}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
