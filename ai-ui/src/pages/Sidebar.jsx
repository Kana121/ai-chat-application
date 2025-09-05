import { Link } from 'react-router-dom'; // Assuming you're using React Router for navigation
import './Sidebar.css';

const Sidebar = () => {
  return (
    <div className="sidebar">
      <h3 className="sidebar-title">Dashboard</h3>
      <ul className="sidebar-links">
        <li>
          <Link to="/chat" className="sidebar-link">Chat</Link>
        </li>
        <li>
          <Link to="/profile" className="sidebar-link">Profile</Link>
        </li>
        <li>
          <Link to="/activity" className="sidebar-link">Activity</Link>
        </li>
        {/* Add more links here */}
      </ul>
    </div>
  );
};

export default Sidebar;
