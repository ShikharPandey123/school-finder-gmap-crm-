"use client";

import * as React from "react";
import MapView from "./MapView";
import { useJsApiLoader } from "@react-google-maps/api";

type School = {
  id: string;
  name: string;
  address: string;
  city: string;
  lat: number;
  lng: number;
  leadStatus: "COLD" | "WARM" | "HOT";
  principalName: string;
  principalPhone: string;
  distanceMeters: number;
};

export default function AppClient() {
  const [origin, setOrigin] = React.useState<google.maps.LatLngLiteral | null>(
    null
  );
  const [destination, setDestination] =
    React.useState<google.maps.LatLngLiteral | null>(null);
  const [schools, setSchools] = React.useState<School[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [route, setRoute] = React.useState<google.maps.DirectionsResult | null>(
    null
  );

  // ✅ Hold actual Google Map instance
  const mapRef = React.useRef<google.maps.Map | null>(null);

  // Convert "lat,lng" string to object
  function parseLatLng(value: string): google.maps.LatLngLiteral | null {
    const [latS, lngS] = value.split(",").map((s) => s.trim());
    const lat = Number(latS),
      lng = Number(lngS);
    if (!Number.isNaN(lat) && !Number.isNaN(lng)) return { lat, lng };
    return null;
  }

  //Load Google Maps SDK
  const { isLoaded } = useJsApiLoader({
    googleMapsApiKey: process.env.NEXT_PUBLIC_GMAPS_KEY!,
    libraries: ["places"],
  });

  // Fetch directions between origin and destination
  async function fetchRoute() {
    if (!origin || !destination || !mapRef.current) return;
    setLoading(true);

    try {
      // 1. Request route
      const directionsService = new google.maps.DirectionsService();
      const result = await directionsService.route({
        origin,
        destination,
        travelMode: google.maps.TravelMode.DRIVING,
      });

      setRoute(result);

      // 2. Decode polyline into LatLng points
      const path = result.routes[0].overview_path;

      // Sample every ~20th point (adjust as needed)
      const sampledPoints = path.filter((_, i) => i % 20 === 0);

      // 3. Setup Places service
      const service = new google.maps.places.PlacesService(mapRef.current);

      let allSchools: google.maps.places.PlaceResult[] = [];

      // 4. Query schools near each sampled point
      await Promise.all(
        sampledPoints.map(
          (point) =>
            new Promise<void>((resolve) => {
              service.nearbySearch(
                {
                  location: point,
                  radius: 1500, // search radius in meters
                  type: "school",
                },
                (results, status) => {
                  if (
                    status === google.maps.places.PlacesServiceStatus.OK &&
                    results
                  ) {
                    allSchools = [...allSchools, ...results];
                  }
                  resolve();
                }
              );
            })
        )
      );

      // 5. Remove duplicates (by place_id)
      const uniqueSchools = Array.from(
        new Map(allSchools.map((s) => [s.place_id, s])).values()
      );

      // ✅ Convert results into our School type
      setSchools(
        uniqueSchools.map((s) => ({
          id: s.place_id!,
          name: s.name || "Unknown",
          address: s.vicinity || "",
          city: "",
          lat: s.geometry?.location?.lat() || 0,
          lng: s.geometry?.location?.lng() || 0,
          leadStatus: "COLD",
          principalName: "",
          principalPhone: "",
          distanceMeters: 0,
        }))
      );
    } catch (err) {
      console.error("Error fetching route:", err);
    }

    setLoading(false);
  }

  function handleLog(
    schoolId: string,
    status: "DONE" | "NO_SHOW" | "RESCHEDULED"
  ) {
    console.log(`School ${schoolId} marked as ${status}`);
  }

  if (!isLoaded) {
    return (
      <div className="w-full h-screen flex items-center justify-center">
        Loading Google Maps...
      </div>
    );
  }

  return (
    <div className="grid grid-cols-[360px_1fr] h-screen">
      {/* Sidebar */}
      <aside className="p-4 border-r border-gray-200 font-sans overflow-y-auto">
        <h2 className="text-lg font-bold mb-4">🗺️ GMAP Field CRM</h2>

        {/* Origin */}
        <div className="mb-4">
          <label className="block text-xs text-gray-600 mb-1">
            Start Location (lat,lng)
          </label>
          <input
            className="w-full border rounded px-2 py-1 text-sm"
            placeholder="18.5204,73.8567"
            onBlur={(e) => setOrigin(parseLatLng(e.target.value))}
          />
        </div>

        {/* Destination */}
        <div className="mb-4">
          <label className="block text-xs text-gray-600 mb-1">
            End Location (lat,lng)
          </label>
          <input
            className="w-full border rounded px-2 py-1 text-sm"
            placeholder="19.0760,72.8777"
            onBlur={(e) => setDestination(parseLatLng(e.target.value))}
          />
        </div>

        <button
          onClick={fetchRoute}
          disabled={loading}
          className="bg-blue-600 text-white px-3 py-2 rounded hover:bg-blue-700 text-sm disabled:opacity-50"
        >
          {loading ? "Loading..." : "Get Route"}
        </button>

        {/* School list */}
        <div className="mt-6">
          <h3 className="font-semibold mb-2">Schools along route</h3>
          <div className="space-y-3 max-h-[60vh] overflow-y-auto">
            {schools.map((s) => (
              <div key={s.id} className="border-b pb-2">
                <div className="font-medium">{s.name}</div>
                <div className="text-xs text-gray-600">{s.address}</div>
                <div className="text-xs">Lead: {s.leadStatus}</div>
              </div>
            ))}
            {!schools.length && (
              <div className="text-gray-500 text-sm">No schools yet</div>
            )}
          </div>
        </div>
      </aside>

      {/* Main map */}
      <main>
        {origin && destination ? (
          <MapView
            origin={origin}
            destination={destination}
            route={route}
            schools={schools}
            onLog={handleLog}
            onMapLoad={(map) => {
              mapRef.current = map;
            }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            Enter origin and destination
          </div>
        )}
      </main>
    </div>
  );
}
