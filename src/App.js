import React, { useState } from 'react';
import './App.css';
import DarkVeil from './DarkVeil';
import DroneDashboard from './DroneDashboard';
import IPDialog from './IPDialog';

function App() {
  const [serverIP, setServerIP] = useState(null);
  const [showIPDialog, setShowIPDialog] = useState(true);

  const handleIPSubmit = (ip) => {
    setServerIP(ip);
    setShowIPDialog(false);
  };

  return (
    <div className="App">
      <div style={{ width: '100vw', height: '100vh', position: 'relative' }}>
        <DarkVeil />
        {showIPDialog ? (
          <IPDialog onIPSubmit={handleIPSubmit} />
        ) : (
          <DroneDashboard serverIP={serverIP} />
        )}
      </div>
    </div>
  );
}

export default App;
