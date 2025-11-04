import React from 'react';
import './LoadingSpinner.css';

const LoadingSpinner = () => {
  return (
    <div className="loading-container">
      <div className="loading-spinner">
        <div className="spinner"></div>
        <h2>Waste Management Admin</h2>
        <p>Loading...</p>
      </div>
    </div>
  );
};

export default LoadingSpinner;