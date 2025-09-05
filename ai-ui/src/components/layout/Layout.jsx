import { useState } from 'react';
import { useAuthContext } from '../../contexts/AuthContext';
import { Link } from 'react-router-dom';
import './Layout.css';

const Layout = ({ children }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { user, logout } = useAuthContext();

  const handleLogout = () => {
    logout();
  };

  return (
    <div className="app-container">
      <header className="app-header">
        <div className="container">
          <h1>AI Assistant</h1>
          <button 
            className="menu-toggle" 
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-label="Toggle navigation menu"
          >
            ☰
          </button>
          <nav className={`nav-menu ${isMenuOpen ? 'open' : ''}`}>
            <ul>
              {user ? (
                <>
                  <li><Link to="/dashboard">Dashboard</Link></li>
                  <li><Link to="/profile">Profile</Link></li>
                  <li><button onClick={handleLogout} className="btn-link">Logout</button></li>
                </>
              ) : (
                <>
                  <li><Link to="/login">Login</Link></li>
                  <li><Link to="/register">Register</Link></li>
                </>
              )}
            </ul>
          </nav>
        </div>
      </header>
      <main className="main-content">
        {children}
      </main>
    </div>
  );
};

export default Layout;
