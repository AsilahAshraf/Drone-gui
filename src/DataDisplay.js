import React, { useState, useEffect } from 'react';
import './DataDisplay.css';

const DataDisplay = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchData = async () => {
    try {
      const response = await fetch('/data.json');
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const jsonData = await response.json();
      setData(jsonData);
      setLastUpdated(new Date().toLocaleTimeString());
      setError(null);
    } catch (err) {
      setError(err.message);
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Fetch data immediately
    fetchData();
    
    // Set up interval to fetch data every 1 second
    const interval = setInterval(fetchData, 1000);
    
    // Cleanup interval on component unmount
    return () => clearInterval(interval);
  }, []);

  if (loading && !data) {
    return (
      <div className="data-container">
        <div className="loading">Loading data...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="data-container">
        <div className="error">Error: {error}</div>
        <button onClick={fetchData} className="retry-btn">Retry</button>
      </div>
    );
  }

  return (
    <div className="data-container">
      <div className="data-header">
        <h2>Drone Dashboard Data</h2>
        <div className="last-updated">
          Last updated: {lastUpdated}
        </div>
      </div>
      
      <div className="data-content">
        {data ? (
          <pre className="json-display">
            {JSON.stringify(data, null, 2)}
          </pre>
        ) : (
          <div className="no-data">No data available</div>
        )}
      </div>
      
      <div className="data-controls">
        <button onClick={fetchData} className="refresh-btn">
          Refresh Now
        </button>
      </div>
    </div>
  );
};

export default DataDisplay;
