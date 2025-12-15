import React, { useState, useEffect } from 'react';
import './DroneDashboard.css';
import droneLogo from './assets/logo.svg';
import MapCard from './MapCard';
import CompassCard from './CompassCard';
import { 
  ComposedChart, 
  Line, 
  Bar, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend,
  ResponsiveContainer 
} from 'recharts';

const DroneDashboard = ({ serverIP }) => {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [isCelsius, setIsCelsius] = useState(true);
  const [isConnected, setIsConnected] = useState(false);
  const [chartData, setChartData] = useState([
    { time: '10:00:00', altitude: 15, temperature: 22, humidity: 65 },
    { time: '10:00:30', altitude: 18, temperature: 23, humidity: 62 },
    { time: '10:01:00', altitude: 25, temperature: 24, humidity: 60 },
    { time: '10:01:30', altitude: 32, temperature: 25, humidity: 58 },
    { time: '10:02:00', altitude: 45, temperature: 26, humidity: 55 },
    { time: '10:02:30', altitude: 52, temperature: 27, humidity: 53 },
    { time: '10:03:00', altitude: 48, temperature: 28, humidity: 52 },
    { time: '10:03:30', altitude: 55, temperature: 29, humidity: 50 },
    { time: '10:04:00', altitude: 62, temperature: 30, humidity: 48 },
    { time: '10:04:30', altitude: 68, temperature: 31, humidity: 47 },
    { time: '10:05:00', altitude: 72, temperature: 32, humidity: 45 },
    { time: '10:05:30', altitude: 75, temperature: 33, humidity: 44 },
    { time: '10:06:00', altitude: 78, temperature: 34, humidity: 42 },
    { time: '10:06:30', altitude: 82, temperature: 35, humidity: 40 },
    { time: '10:07:00', altitude: 85, temperature: 36, humidity: 38 }
  ]);

  const fetchData = async () => {
    if (!serverIP) return;
    
    try {
      const response = await fetch(`http://${serverIP}/data.json`);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const jsonData = await response.json();
      
      // Only consider connected if we have valid data structure
      if (jsonData && typeof jsonData === 'object') {
        setData(jsonData);
        setLastUpdated(new Date().toLocaleTimeString());
        setError(null);
        setIsConnected(true);
      } else {
        throw new Error('Invalid data received');
      }

      // Add data point to chart data if we have valid data
      if (jsonData) {
        const now = new Date();
        const timeLabel = now.toLocaleTimeString('en-US', { 
          hour12: false, 
          hour: '2-digit', 
          minute: '2-digit', 
          second: '2-digit' 
        });
        
        const newDataPoint = {
          time: timeLabel,
          altitude: jsonData?.gps?.altitude || 0,
          temperature: jsonData?.environment?.temperature?.celsius || 0,
          humidity: jsonData?.environment?.humidity || 0,
        };

        setChartData(prevData => {
          const newData = [...prevData, newDataPoint];
          // Keep only the last 20 data points to prevent memory issues
          return newData.length > 20 ? newData.slice(-20) : newData;
        });
      }
    } catch (err) {
      setError(err.message);
      setIsConnected(false);
      console.error('Error fetching data:', err);
    }
  };

  useEffect(() => {
    if (serverIP) {
      fetchData();
      const interval = setInterval(fetchData, 1000);
      return () => clearInterval(interval);
    }
  }, [serverIP]);

  // Show dashboard immediately, with "--" values when data is not available

  return (
    <div className="dashboard-container">
      {/* Left Sidebar with Logo Only */}
      <div className="left-sidebar">
        <div className="logo-container">
          <img src={droneLogo} alt="Drone Logo" className="drone-logo" />
        </div>
      </div>

      {/* Main Content Area */}
      <div className="main-content">
        {/* Left Column */}
        <div className="left-column">
          <div className="empty-card">
            Environmental Data Collection Platform
          </div>
          
          <div className="map-card">
            <MapCard data={data} />
          </div>

          <div className="chart-card">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
              <XAxis 
                dataKey="time" 
                axisLine={false}
                fontSize={12}
                tick={{ fill: '#888' }}
              />
              <YAxis 
                yAxisId="left"
                axisLine={false}
                fontSize={12}
                tick={{ fill: '#888' }}
              />
              <YAxis 
                yAxisId="right" 
                orientation="right"
                axisLine={false}
                fontSize={12}
                tick={{ fill: '#888' }}
              />
              <Tooltip 
                contentStyle={{
                  backgroundColor: 'rgba(25, 25, 25, 0.95)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: '8px',
                  color: '#fff'
                }}
              />
              <Legend 
                wrapperStyle={{
                  fontSize: '10px',
                  paddingTop: '5px'
                }}
                iconSize={8}
              />
              <Bar yAxisId="left" dataKey="altitude" fill="rgba(0, 212, 255, 0.6)" name="Altitude (m)" />
              <Area yAxisId="right" type="monotone" dataKey="humidity" fill="rgba(78, 205, 196, 0.3)" stroke="#4ECDC4" name="Humidity (%)" />
              <Line yAxisId="right" type="monotone" dataKey="temperature" stroke="#FF6B6B" strokeWidth={2} dot={{ fill: '#FF6B6B', strokeWidth: 2, r: 3 }} name="Temperature (°C)" />
            </ComposedChart>
          </ResponsiveContainer>
          </div>
        </div>

        {/* Right Column */}
        <div className="right-column">
          <div className="compass-card">
            <CompassCard data={data} />
          </div>

          <div className="right-side-panel">
          {/* Temperature Unit Toggle */}
          <div className="panel-header">
            <div className="temperature-toggle">
              <span 
                className={`toggle-label ${isCelsius ? 'active' : ''}`}
                onClick={() => setIsCelsius(true)}
              >
                °C
              </span>
              <span 
                className={`toggle-label ${!isCelsius ? 'active' : ''}`}
                onClick={() => setIsCelsius(false)}
              >
                °F
              </span>
            </div>
          </div>

          {/* Circular Metrics Grid (2x2) */}
          <div className="metrics-grid">
            <div className="circular-card temperature-circle">
              <div className="circular-progress">
                <svg className="progress-ring" width="140" height="140">
                  <circle
                    className="progress-ring-circle-bg"
                    stroke="rgba(255, 255, 255, 0.1)"
                    strokeWidth="8"
                    fill="transparent"
                    r="58"
                    cx="70"
                    cy="70"
                  />
                  <circle
                    className="progress-ring-circle temperature-progress"
                    stroke="url(#temperatureGradient)"
                    strokeWidth="8"
                    fill="transparent"
                    r="58"
                    cx="70"
                    cy="70"
                    strokeDasharray="364.425"
                    strokeDashoffset={364.425 - (364.425 * Math.min((data?.environment?.temperature?.celsius || 0) / 50, 1))}
                    transform="rotate(-90 70 70)"
                  />
                  <defs>
                    <linearGradient id="temperatureGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#FF6B6B" />
                      <stop offset="100%" stopColor="#FF8E53" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="circular-content">
                  <div className="circular-value">
                    {isCelsius 
                      ? `${data?.environment?.temperature?.celsius || '--'}°C`
                      : `${data?.environment?.temperature?.fahrenheit || '--'}°F`
                    }
                  </div>
                  <div className="circular-label">Temperature</div>
                </div>
              </div>
            </div>

            <div className="circular-card humidity-circle">
              <div className="circular-progress">
                <svg className="progress-ring" width="140" height="140">
                  <circle
                    className="progress-ring-circle-bg"
                    stroke="rgba(255, 255, 255, 0.1)"
                    strokeWidth="8"
                    fill="transparent"
                    r="58"
                    cx="70"
                    cy="70"
                  />
                  <circle
                    className="progress-ring-circle humidity-progress"
                    stroke="url(#humidityGradient)"
                    strokeWidth="8"
                    fill="transparent"
                    r="58"
                    cx="70"
                    cy="70"
                    strokeDasharray="364.425"
                    strokeDashoffset={364.425 - (364.425 * (data?.environment?.humidity || 0) / 100)}
                    transform="rotate(-90 70 70)"
                  />
                  <defs>
                    <linearGradient id="humidityGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#4ECDC4" />
                      <stop offset="100%" stopColor="#44A08D" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="circular-content">
                  <div className="circular-value">{data?.environment?.humidity || '--'}%</div>
                  <div className="circular-label">Humidity</div>
                </div>
              </div>
            </div>

            <div className="circular-card heat-index-circle">
              <div className="circular-progress">
                <svg className="progress-ring" width="140" height="140">
                  <circle
                    className="progress-ring-circle-bg"
                    stroke="rgba(255, 255, 255, 0.1)"
                    strokeWidth="8"
                    fill="transparent"
                    r="58"
                    cx="70"
                    cy="70"
                  />
                  <circle
                    className="progress-ring-circle heat-index-progress"
                    stroke="url(#heatIndexGradient)"
                    strokeWidth="8"
                    fill="transparent"
                    r="58"
                    cx="70"
                    cy="70"
                    strokeDasharray="364.425"
                    strokeDashoffset={364.425 - (364.425 * Math.min((data?.environment?.heat_index?.celsius || 0) / 60, 1))}
                    transform="rotate(-90 70 70)"
                  />
                  <defs>
                    <linearGradient id="heatIndexGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#FF416C" />
                      <stop offset="100%" stopColor="#FF4B2B" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="circular-content">
                  <div className="circular-value">
                    {isCelsius 
                      ? `${data?.environment?.heat_index?.celsius?.toFixed(1) || '--'}°C`
                      : `${data?.environment?.heat_index?.fahrenheit?.toFixed(1) || '--'}°F`
                    }
                  </div>
                  <div className="circular-label">Heat Index</div>
                </div>
              </div>
            </div>

            <div className="circular-card speed-circle">
              <div className="circular-progress">
                <svg className="progress-ring" width="140" height="140">
                  <circle
                    className="progress-ring-circle-bg"
                    stroke="rgba(255, 255, 255, 0.1)"
                    strokeWidth="8"
                    fill="transparent"
                    r="58"
                    cx="70"
                    cy="70"
                  />
                  <circle
                    className="progress-ring-circle speed-progress"
                    stroke="url(#speedGradient)"
                    strokeWidth="8"
                    fill="transparent"
                    r="58"
                    cx="70"
                    cy="70"
                    strokeDasharray="364.425"
                    strokeDashoffset={364.425 - (364.425 * Math.min((data?.gps?.speed || 0) / 30, 1))}
                    transform="rotate(-90 70 70)"
                  />
                  <defs>
                    <linearGradient id="speedGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#00D4FF" />
                      <stop offset="100%" stopColor="#007AFF" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="circular-content">
                  <div className="circular-value">{data?.gps?.speed?.toFixed(1) || '--'} m/s</div>
                  <div className="circular-label">Speed</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* System Status & Connection - Separate Card */}
        <div className="system-status-connection">
          <div className="status-header">
            <h3>System Status & Connection</h3>
            <div className="device-name">{data?.device || 'Unknown Device'}</div>
          </div>
          
          <div className="status-items">
            <div className="status-item">
              <div className="status-label">Signal Strength</div>
              <div className="signal-bars">
                <div className={`bar ${isConnected ? 'active' : ''}`}></div>
                <div className={`bar ${isConnected ? 'active' : ''}`}></div>
                <div className={`bar ${isConnected ? 'active' : ''}`}></div>
                <div className="bar"></div>
                <div className="bar"></div>
              </div>
            </div>
            
            <div className="status-item">
              <div className="status-label">Data Rate</div>
              <div className="status-value">{isConnected ? '1 Hz' : '--'}</div>
            </div>
            
            <div className="status-item">
              <div className="status-label">Uptime</div>
              <div className="status-value">{isConnected && data?.timestamp ? Math.floor(data.timestamp / 3600) + 'h' : '--'}</div>
            </div>

            <div className="status-item">
              <div className="status-label">Endpoint</div>
              <div className="status-value">{isConnected ? serverIP : '--'}</div>
            </div>

            <div className="status-item">
              <div className="status-label">Protocol</div>
              <div className="status-value">{isConnected ? 'HTTP' : '--'}</div>
            </div>

            <div className="status-item">
              <div className="status-label">Status</div>
              <div className={`status ${isConnected ? 'online' : 'offline'}`}>
                {isConnected ? 'Connected' : 'Disconnected'}
              </div>
            </div>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
};

export default DroneDashboard;