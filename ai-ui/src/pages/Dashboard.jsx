import { useState } from 'react';
import { Tabs, Tab, Box, Typography } from '@mui/material';
import Sidebar from './Sidebar';
import { useAuthContext } from '../contexts/AuthContext';
import ChatInterface from '../components/chat/ChatInterface';
import './Dashboard.css';

const Dashboard = () => {
  const { user } = useAuthContext();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  return (
    <div className="dashboard">
      <button
        className={`sidebar-toggle ${isSidebarOpen ? 'active' : ''}`}
        onClick={toggleSidebar}
      >
        ☰
      </button>

      <Sidebar className={isSidebarOpen ? 'active' : ''} />

      <div className="dashboard-content">
        <h2>Welcome back, {user?.name || 'User'}!</h2>
        
        <div className="dashboard-card">
          <h3>Your Profile</h3>
          <p>Email: {user?.email || 'N/A'}</p>
          {/* Add more user details as needed */}
        </div>

        <div className="dashboard-card">
          <h3>Quick Actions</h3>
          <div className="action-buttons">
            <button className="btn btn-primary">View Profile</button>
            <button className="btn btn-secondary">Edit Settings</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
