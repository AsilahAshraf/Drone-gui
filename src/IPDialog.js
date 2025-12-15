import React, { useState } from 'react';
import './IPDialog.css';

const IPDialog = ({ onIPSubmit }) => {
  const [ip, setIP] = useState('');
  const [error, setError] = useState('');

  const validateIP = (ipAddress) => {
    const ipRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
    return ipRegex.test(ipAddress);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    
    if (!ip.trim()) {
      setError('Please enter an IP address');
      return;
    }
    
    if (!validateIP(ip.trim())) {
      setError('Please enter a valid IP address');
      return;
    }
    
    onIPSubmit(ip.trim());
  };

  return (
    <div className="ip-dialog-overlay">
      <div className="ip-dialog">
        <div className="ip-dialog-header">
          <h2>Drone Dashboard Setup</h2>
          <p>Enter the IP address of your drone data server</p>
        </div>
        
        <form onSubmit={handleSubmit} className="ip-dialog-form">
          <div className="input-group">
            <label htmlFor="ip-input">Server IP Address:</label>
            <input
              id="ip-input"
              type="text"
              value={ip}
              onChange={(e) => setIP(e.target.value)}
              placeholder="e.g., 192.168.1.100"
              className={error ? 'error' : ''}
              autoFocus
            />
            {error && <span className="error-message">{error}</span>}
          </div>
          
          <div className="dialog-buttons">
            <button type="submit" className="connect-btn">
              Connect
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default IPDialog;
