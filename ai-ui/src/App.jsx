import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Suspense } from 'react';
import useAuth from './hooks/useAuth';
import LoadingSpinner from './components/common/LoadingSpinner';
import Header from './components/layout/Header';
import './App.css';

// Import pages
import Login from './components/auth/Login';
import Register from './components/auth/Register';
import Dashboard from './pages/Dashboard';
import ChatInterface from './components/chat/ChatInterface';
import Profile from './components/profile/Profile';
import Activity from './components/activity/Activity';

// Protected route component
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();
  
  if (isLoading) {
    return <LoadingSpinner fullPage />;
  }
  
  if (!isAuthenticated()) {
    // Redirect to login page with the return location
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  
  return children;
};

function App() {
  return (
    <div className="App">
      <Header />
      
      <Suspense fallback={<LoadingSpinner fullPage />}>
        <Routes>
          <Route path="/" element={<div>Welcome to the Home Page</div>} />
          {/* <Route path="/test" element={<TestComponent />} /> */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route 
            path="/dashboard" 
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } 
          />
           <Route 
            path="/chat" 
            element={
              <ProtectedRoute>
                <ChatInterface />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/profile" 
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/activity" 
            element={
              <ProtectedRoute>
                <Activity />
              </ProtectedRoute>
            } 
          />
          <Route path="*" element={<div>Page not found</div>} />
        </Routes>
      </Suspense>
    </div>
  );
}

export default App;
