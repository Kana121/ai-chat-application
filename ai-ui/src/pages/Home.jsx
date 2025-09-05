import { Link } from 'react-router-dom';
import './Home.css';

const Home = () => {
  return (
    <div className="home">
      <h2>Welcome to AI Assistant</h2>
      <p>Please log in to access the dashboard.</p>
      <div className="home-actions">
        <Link to="/login" className="btn btn-primary">Login</Link>
        <span className="divider">or</span>
        <Link to="/register" className="btn btn-secondary">Create an account</Link>
      </div>
    </div>
  );
};

export default Home;
