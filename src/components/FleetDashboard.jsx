import React, { useState, useEffect, useMemo } from "react";
import { Play, Pause, RotateCcw } from "lucide-react";
import "./FleetDashboard.css";

const TRIP_FILES = [
  "trip_1_cross_country.json",
  "trip_2_urban_dense.json",
  "trip_3_mountain_cancelled.json",
  "trip_4_southern_technical.json",
  "trip_5_regional_logistics.json",
];

const FleetDashboard = () => {
  const [trips, setTrips] = useState([]);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [startTime, setStartTime] = useState(null);

  useEffect(() => {
    const loadTrips = async () => {
      const loadedTrips = await Promise.all(
        TRIP_FILES.map(async (file, index) => {
          try {
            const response = await fetch(`/data/${file}`);
            const events = await response.json();

            return {
              id: index + 1,
              name: file.replace(".json", "").replace(/_/g, " ").toUpperCase(),
              events: Array.isArray(events) ? events : [],
              metadata: {},
            };
          } catch (error) {
            console.error(`Error loading ${file}:`, error);
            return null;
          }
        })
      );

      const validTrips = loadedTrips.filter(
        (t) => t !== null && t.events.length > 0
      );
      setTrips(validTrips);

      if (validTrips.length > 0) {
        const allEvents = validTrips.flatMap((t) => t.events);
        const earliest = Math.min(
          ...allEvents.map((e) => new Date(e.timestamp).getTime())
        );
        setStartTime(earliest);
        setCurrentTime(earliest);
      }
    };

    loadTrips();
  }, []);

  useEffect(() => {
    if (!isPlaying || !startTime) return;

    const interval = setInterval(() => {
      setCurrentTime((prev) => prev + 1000 * speed);
    }, 100);

    return () => clearInterval(interval);
  }, [isPlaying, speed, startTime]);

  const currentTripStates = useMemo(() => {
    return trips.map((trip) => {
      const relevantEvents = trip.events.filter(
        (e) => new Date(e.timestamp).getTime() <= currentTime
      );

      const lastEvent = relevantEvents[relevantEvents.length - 1];
      const progress = (relevantEvents.length / trip.events.length) * 100;

      return {
        ...trip,
        currentEvents: relevantEvents,
        lastEvent,
        progress: Math.round(progress),
        status:
          progress === 100
            ? "completed"
            : progress === 0
            ? "pending"
            : "active",
      };
    });
  }, [trips, currentTime]);

  const fleetMetrics = useMemo(() => {
    const completed = currentTripStates.filter(
      (t) => t.progress === 100
    ).length;
    const active = currentTripStates.filter(
      (t) => t.progress > 0 && t.progress < 100
    ).length;
    const pending = currentTripStates.filter((t) => t.progress === 0).length;
    const over50 = currentTripStates.filter((t) => t.progress >= 50).length;
    const over80 = currentTripStates.filter((t) => t.progress >= 80).length;

    return { completed, active, pending, over50, over80 };
  }, [currentTripStates]);

  const handleReset = () => {
    setCurrentTime(startTime);
    setIsPlaying(false);
  };

  const formatDate = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString();
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "completed":
        return "#10B981";
      case "active":
        return "#3B82F6";
      case "pending":
        return "#6B7280";
      default:
        return "#6B7280";
    }
  };

  return (
    <div className="container">
      <div className="header">
        <h1 className="title">Fleet Tracking Dashboard</h1>
        <p className="subtitle">Real-time monitoring of 5 concurrent trips</p>
      </div>

      <div className="controls">
        <div className="button-group">
          <button onClick={() => setIsPlaying(!isPlaying)} className="button">
            {isPlaying ? <Pause size={24} /> : <Play size={24} />}
          </button>
          <button onClick={handleReset} className="reset-button">
            <RotateCcw size={24} />
          </button>
          <div className="time-display">
            {startTime && formatDate(currentTime)}
          </div>
        </div>

        <div className="button-group">
          <span className="speed-label">Speed:</span>
          {[1, 5, 10, 50].map((s) => (
            <button
              key={s}
              onClick={() => setSpeed(s)}
              className={`speed-button ${speed === s ? "active" : "inactive"}`}
            >
              {s}x
            </button>
          ))}
        </div>
      </div>

      <div className="section">
        <h2 className="section-title">Fleet Overview</h2>
        <div className="metrics-grid">
          <div className="metric-card">
            <div className="metric-value color-blue">{fleetMetrics.active}</div>
            <div className="metric-label">Active Trips</div>
          </div>
          <div className="metric-card">
            <div className="metric-value color-green">
              {fleetMetrics.completed}
            </div>
            <div className="metric-label">Completed</div>
          </div>
          <div className="metric-card">
            <div className="metric-value color-gray">
              {fleetMetrics.pending}
            </div>
            <div className="metric-label">Pending</div>
          </div>
          <div className="metric-card">
            <div className="metric-value color-yellow">
              {fleetMetrics.over50}
            </div>
            <div className="metric-label">≥50% Complete</div>
          </div>
          <div className="metric-card">
            <div className="metric-value color-orange">
              {fleetMetrics.over80}
            </div>
            <div className="metric-label">≥80% Complete</div>
          </div>
        </div>
      </div>

      <div className="section">
        <h2 className="section-title">Individual Trips</h2>
        <div className="trips-grid">
          {currentTripStates.map((trip) => (
            <div key={trip.id} className="trip-card">
              <div className="trip-header">
                <h3 className="trip-title">{trip.name}</h3>
                <div
                  className="status-dot"
                  style={{ backgroundColor: getStatusColor(trip.status) }}
                />
              </div>

              <div className="progress-container">
                <div className="progress-header">
                  <span className="stat-label">Progress</span>
                  <span className="stat-value">{trip.progress}%</span>
                </div>
                <div className="progress-bar">
                  <div
                    className="progress-fill"
                    style={{ width: `${trip.progress}%` }}
                  />
                </div>
              </div>

              <div className="stats">
                <div className="stat">
                  <span className="stat-label">Events Processed:</span>
                  <span className="stat-value">
                    {trip.currentEvents.length} / {trip.events.length}
                  </span>
                </div>
                <div className="stat">
                  <span className="stat-label">Status:</span>
                  <span
                    className="stat-value"
                    style={{ textTransform: "capitalize" }}
                  >
                    {trip.status}
                  </span>
                </div>
                {trip.lastEvent && (
                  <div className="stat">
                    <span className="stat-label">Last Event:</span>
                    <span className="stat-value" style={{ fontSize: "12px" }}>
                      {trip.lastEvent.event_type}
                    </span>
                  </div>
                )}
                {trip.lastEvent?.location && (
                  <div className="stat">
                    <span className="stat-label">Location:</span>
                    <span className="stat-value" style={{ fontSize: "12px" }}>
                      {trip.lastEvent.location.city},{" "}
                      {trip.lastEvent.location.state}
                    </span>
                  </div>
                )}
              </div>

              <div className="recent-events">
                <div className="recent-events-title">Recent Events:</div>
                <div className="recent-events-list">
                  {trip.currentEvents
                    .slice(-3)
                    .reverse()
                    .map((event, idx) => (
                      <div key={idx} className="event-item">
                        • {event.event_type}
                      </div>
                    ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default FleetDashboard;
