import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './MapCard.css';
import logoSvg from './assets/logo.svg';

// Fix for default markers in Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const MapCard = ({ data }) => {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);
  const locationMarkersRef = useRef([]);
  
  // Location data with coordinates and dummy environmental data
  const locations = [
    {
      name: 'Mechanical Department',
      lat: 13.012478664042053,
      lng: 74.79599279950993,
      temperature: 28.5,
      humidity: 65
    },
    {
      name: 'Food Court',
      lat: 13.009014765910708,
      lng: 74.79560483485933,
      temperature: 30.2,
      humidity: 72
    },
    {
      name: 'Bus Stop',
      lat: 13.011823305852685,
      lng: 74.79289978608703,
      temperature: 26.8,
      humidity: 68
    },
    {
      name: 'Basketball Court',
      lat: 13.01357035846781,
      lng: 74.7947004191757,
      temperature: 29.1,
      humidity: 58
    }
  ];

  useEffect(() => {
    if (!mapRef.current) return;

    // Initialize map only once
    if (!mapInstanceRef.current) {
      // Default location (NITK Surathkal) if no GPS data
      const defaultLat = 13.0067;
      const defaultLng = 74.7951;
      
      mapInstanceRef.current = L.map(mapRef.current, {
        zoomControl: false,
        attributionControl: false,
      }).setView([defaultLat, defaultLng], 16);

      // Add OpenStreetMap tiles with dark theme
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        className: 'map-tiles'
      }).addTo(mapInstanceRef.current);

      // Add custom zoom control
      L.control.zoom({
        position: 'topright'
      }).addTo(mapInstanceRef.current);

      // Create custom pulsating circle marker
      const pulsingIcon = L.divIcon({
        className: 'pulsating-marker',
        html: '<div class="pulse-ring"></div><div class="pulse-dot"></div>',
        iconSize: [30, 30],
        iconAnchor: [15, 15]
      });

      // Initial marker
      markerRef.current = L.marker([defaultLat, defaultLng], { icon: pulsingIcon })
        .addTo(mapInstanceRef.current)
        .bindPopup('Drone Location')
        .openPopup();

      // Create custom circular icon with logo inside
      const customIcon = L.divIcon({
        className: 'custom-marker',
        html: `<div class="marker-circle">
                 <img src="${logoSvg}" alt="Location" class="marker-logo" />
               </div>`,
        iconSize: [40, 40],
        iconAnchor: [20, 20],
        popupAnchor: [0, -20]
      });

      // Add location markers
      locations.forEach(location => {
        const marker = L.marker([location.lat, location.lng], { icon: customIcon })
          .addTo(mapInstanceRef.current);

        // Create hover dialog content
        const hoverContent = `
          <div style="
            background: rgba(25, 25, 25, 0.95);
            color: white;
            padding: 12px;
            border-radius: 8px;
            border: 1px solid rgba(255, 255, 255, 0.1);
            font-size: 12px;
            min-width: 150px;
          ">
            <div style="font-weight: bold; margin-bottom: 8px;">${location.name}</div>
            <div style="margin-bottom: 4px;">Temperature: ${location.temperature}°C</div>
            <div>Humidity: ${location.humidity}%</div>
          </div>
        `;

        // Bind tooltip that shows on hover
        marker.bindTooltip(hoverContent, {
          permanent: false,
          direction: 'top',
          offset: [0, -10],
          className: 'custom-tooltip'
        });

        locationMarkersRef.current.push(marker);
      });
    }

    // Update marker position if GPS data is available and valid
    if (data?.gps?.location?.valid && data.gps.location.latitude && data.gps.location.longitude) {
      const lat = data.gps.location.latitude;
      const lng = data.gps.location.longitude;
      
      // Create pulsating icon for GPS updates too
      const pulsingIcon = L.divIcon({
        className: 'pulsating-marker',
        html: '<div class="pulse-ring"></div><div class="pulse-dot"></div>',
        iconSize: [30, 30],
        iconAnchor: [15, 15]
      });
      
      // Update marker position
      if (markerRef.current) {
        markerRef.current.setLatLng([lat, lng]);
        markerRef.current.setIcon(pulsingIcon);
        markerRef.current.bindPopup(`Drone Position<br/>Lat: ${lat.toFixed(6)}<br/>Lng: ${lng.toFixed(6)}`);
      }
      
      // Center map on new position
      mapInstanceRef.current.setView([lat, lng], 17);
    }

    return () => {
      // Cleanup is handled by the outer useEffect
    };
  }, [data]);

  useEffect(() => {
    // Force map to resize after component mounts and layout settles
    const timeoutId = setTimeout(() => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.invalidateSize();
      }
    }, 100);

    // Cleanup function for component unmount
    return () => {
      clearTimeout(timeoutId);
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Additional effect to handle window resize
  useEffect(() => {
    const handleResize = () => {
      if (mapInstanceRef.current) {
        setTimeout(() => {
          mapInstanceRef.current.invalidateSize();
        }, 100);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const hasValidGPS = data?.gps?.location?.valid && data?.gps?.location?.latitude && data?.gps?.location?.longitude;

  return (
    <div className="map-card">
      <div className="map-container">
        <div ref={mapRef} className="map-instance"></div>
      </div>
    </div>
  );
};

export default MapCard;
