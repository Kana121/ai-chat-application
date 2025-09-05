import React from 'react';
import './LoadingSpinner.css';

const LoadingSpinner = ({ fullPage = false, size = 'medium' }) => {
  const sizeClass = {
    small: 'spinner-small',
    medium: 'spinner-medium',
    large: 'spinner-large'
  }[size];

  const spinner = (
    <div className={`spinner-container ${fullPage ? 'full-page' : ''}`}>
      <div className={`spinner ${sizeClass}`}></div>
    </div>
  );

  if (fullPage) {
    return (
      <div className="full-page-wrapper">
        {spinner}
      </div>
    );
  }

  return spinner;
};

export default LoadingSpinner;
