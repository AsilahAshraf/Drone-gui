import React, { useState, useEffect } from 'react';
import './CompassCard.css';

const CompassCard = ({ data }) => {
  const [heading, setHeading] = useState(0);
  const [previousPosition, setPreviousPosition] = useState(null);
  
  // Function to calculate bearing between two GPS coordinates
  const calculateBearing = (lat1, lon1, lat2, lon2) => {
    const toRadians = (degrees) => degrees * (Math.PI / 180);
    const toDegrees = (radians) => radians * (180 / Math.PI);
    
    const dLon = toRadians(lon2 - lon1);
    const lat1Rad = toRadians(lat1);
    const lat2Rad = toRadians(lat2);
    
    const y = Math.sin(dLon) * Math.cos(lat2Rad);
    const x = Math.cos(lat1Rad) * Math.sin(lat2Rad) - 
              Math.sin(lat1Rad) * Math.cos(lat2Rad) * Math.cos(dLon);
    
    let bearing = toDegrees(Math.atan2(y, x));
    return (bearing + 360) % 360; // Normalize to 0-360 degrees
  };
  
  // Calculate direction from GPS coordinates
  useEffect(() => {
    const latitude = data?.gps?.location?.latitude;
    const longitude = data?.gps?.location?.longitude;
    const hasValidGPS = data?.gps?.location?.valid && latitude && longitude;
    
    if (hasValidGPS) {
      const currentPosition = { lat: latitude, lon: longitude };
      
      if (previousPosition) {
        // Calculate bearing from previous position to current position
        const bearing = calculateBearing(
          previousPosition.lat,
          previousPosition.lon,
          currentPosition.lat,
          currentPosition.lon
        );
        setHeading(bearing);
      } else {
        // First GPS reading, set to North
        setHeading(0);
      }
      
      // Update previous position for next calculation
      setPreviousPosition(currentPosition);
    } else {
      // No valid GPS data, set to North
      setHeading(0);
    }
  }, [data?.gps?.location?.latitude, data?.gps?.location?.longitude, data?.gps?.location?.valid]);
  
  // Get GPS coordinates
  const latitude = data?.gps?.location?.latitude;
  const longitude = data?.gps?.location?.longitude;
  const hasValidGPS = data?.gps?.location?.valid && latitude && longitude;
  
  // Check if we have enough data to calculate direction (need at least 2 points)
  const hasDirectionData = hasValidGPS && previousPosition !== null;
  
  // Calculate rotation for the compass needle
  const needleRotation = heading;
  
  return (
    <div className="compass-container">
      <div className="compass-header">
        <div className="gps-coordinates">
          <div className="coordinate-row">
            <span className="coordinate-label">LAT</span>
            <span className="coordinate-value">
              {hasValidGPS ? latitude.toFixed(6) : '-- . ------'}
            </span>
          </div>
          <div className="coordinate-row">
            <span className="coordinate-label">LON</span>
            <span className="coordinate-value">
              {hasValidGPS ? longitude.toFixed(6) : '-- . ------'}
            </span>
          </div>
          <div className="coordinate-row">
            <span className="coordinate-label">HDG</span>
            <span className="coordinate-value">
              {hasDirectionData ? `${heading.toFixed(0)}°` : '--°'}
            </span>
          </div>
        </div>
      </div>
      
      <div className="compass-dial">
        <svg className="compass-svg" viewBox="0 0 200 200">
          {/* Outer circle */}
          <circle 
            cx="100" 
            cy="100" 
            r="95" 
            fill="none" 
            stroke="rgba(255, 255, 255, 0.1)" 
            strokeWidth="1"
          />
          
          {/* Inner circle */}
          <circle 
            cx="100" 
            cy="100" 
            r="85" 
            fill="none" 
            stroke="rgba(255, 255, 255, 0.05)" 
            strokeWidth="1"
          />
          
          {/* Degree markings */}
          {[...Array(36)].map((_, i) => {
            const angle = i * 10;
            const isMainMark = angle % 30 === 0;
            const markLength = isMainMark ? 12 : 6;
            const strokeWidth = isMainMark ? 2 : 1;
            const opacity = isMainMark ? 0.8 : 0.4;
            
            const x1 = 100 + 85 * Math.cos((angle - 90) * Math.PI / 180);
            const y1 = 100 + 85 * Math.sin((angle - 90) * Math.PI / 180);
            const x2 = 100 + (85 - markLength) * Math.cos((angle - 90) * Math.PI / 180);
            const y2 = 100 + (85 - markLength) * Math.sin((angle - 90) * Math.PI / 180);
            
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="white"
                strokeWidth={strokeWidth}
                opacity={opacity}
              />
            );
          })}
          

          
          {/* Center crosshair */}
          <g opacity="0.6">
            <line x1="85" y1="100" x2="115" y2="100" stroke="white" strokeWidth="1"/>
            <line x1="100" y1="85" x2="100" y2="115" stroke="white" strokeWidth="1"/>
            <circle cx="100" cy="100" r="3" fill="white"/>
          </g>
          
          {/* Compass needle */}
          <g transform={`rotate(${needleRotation} 100 100)`}>
            {/* Red arrow pointing to heading */}
            <polygon
              points="100,25 105,40 95,40"
              fill={hasDirectionData ? "#FF3B30" : "#666"}
              opacity={hasDirectionData ? "0.9" : "0.5"}
            />
            {/* White tail */}
            <polygon
              points="100,175 105,160 95,160"
              fill={hasDirectionData ? "white" : "#999"}
              opacity={hasDirectionData ? "0.7" : "0.4"}
            />
            {/* Center dot */}
            <circle cx="100" cy="100" r="4" fill={hasDirectionData ? "#FF3B30" : "#666"}/>
          </g>
        </svg>
      </div>

    </div>
  );
};

export default CompassCard;
