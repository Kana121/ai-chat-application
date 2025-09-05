import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';

const Header = () => {
  const { isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  return (
    <header style={{
      padding: '1rem',
      backgroundColor: '#f8f9fa',
      marginBottom: '2rem',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center'
    }}>
      <div>
        <Link to="/" style={{ marginRight: '1rem', textDecoration: 'none', color: '#333' }}>Home</Link>
        <Link to="/test" style={{ marginRight: '1rem', textDecoration: 'none', color: '#333' }}>Test</Link>
      </div>
      
      <div>
        {isAuthenticated() ? (
          <>
            <Link to="/dashboard" style={{ marginRight: '1rem', textDecoration: 'none', color: '#333' }}>Dashboard</Link>
            <button 
              onClick={handleLogout}
              style={{
                background: 'none',
                border: '1px solid #dc3545',
                color: '#dc3545',
                padding: '0.25rem 0.5rem',
                borderRadius: '4px',
                cursor: 'pointer'
              }}
              onMouseOver={(e) => {
                e.target.style.background = '#dc3545';
                e.target.style.color = 'white';
              }}
              onMouseOut={(e) => {
                e.target.style.background = 'none';
                e.target.style.color = '#dc3545';
              }}
            >
              Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/login" style={{ marginRight: '1rem', textDecoration: 'none', color: '#333' }}>Login</Link>
            <Link to="/register" style={{ textDecoration: 'none', color: '#333' }}>Register</Link>
          </>
        )}
      </div>
    </header>
  );
};

export default Header;
