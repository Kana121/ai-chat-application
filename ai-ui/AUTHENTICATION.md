# Authentication System Documentation

This document provides an overview of the authentication system implemented in the AI Assistant application.

## Features

- User registration with email, name, and password
- User login with JWT authentication
- Protected routes that require authentication
- Role-based access control
- Token refresh mechanism
- Form validation and error handling
- Responsive UI for all devices

## Setup Instructions

1. **Environment Variables**
   Create a `.env` file in the root directory with the following variables:
   ```
   VITE_API_BASE_URL=http://localhost:9090/api/v1
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Available Scripts**
   - `npm run dev` - Start development server
   - `npm run build` - Build for production
   - `npm run preview` - Preview production build

## Authentication Flow

1. **Registration**
   - User fills out the registration form
   - Form data is validated client-side
   - On success, user is redirected to login
   - On error, user sees specific error messages

2. **Login**
   - User enters email and password
   - On success, JWT token is stored in localStorage
   - User is redirected to dashboard or previous page

3. **Protected Routes**
   - Routes can be protected using the `ProtectedRoute` component
   - Unauthorized users are redirected to login
   - Users without required roles are shown an unauthorized page

## Components

### AuthProvider
Wraps the application and provides authentication context to all child components.

### useAuth Hook
Custom hook to access authentication methods and user data:

```jsx
const { 
  user,           // Current user object
  loading,        // Loading state
  error,          // Error message
  isAuthenticated,// Check if user is authenticated
  hasRole,        // Check if user has specific role
  hasAnyRole,     // Check if user has any of specified roles
  login,          // Login function
  logout,         // Logout function
} = useAuth();
```

### ProtectedRoute
Protects routes that require authentication:

```jsx
// Basic protection
<Route element={<ProtectedRoute />}>
  <Route path="/dashboard" element={<Dashboard />} />
</Route>

// Role-based protection
<Route element={<ProtectedRoute roles={['ADMIN']} />}>
  <Route path="/admin" element={<AdminPanel />} />
</Route>
```

## API Integration

The authentication system integrates with the following API endpoints:

- `POST /auth/register` - Register new user
- `POST /auth/login` - User login
- `POST /auth/refresh-token` - Refresh access token

## Error Handling

- Form validation errors are displayed inline
- API errors are shown as toast notifications
- Session timeouts redirect to login
- Network errors are handled gracefully

## Security Considerations

- JWT tokens are stored in localStorage (consider httpOnly cookies for production)
- Password hashing is handled by the backend
- CSRF protection is implemented
- Input validation on both client and server

## Testing

Run tests with:
```bash
npm test
```

## Deployment

1. Build the application:
   ```bash
   npm run build
   ```

2. Deploy the contents of the `dist` directory to your hosting provider.

## Troubleshooting

- **Invalid Token Errors**: Clear localStorage and log in again
- **CORS Issues**: Ensure backend allows requests from your frontend domain
- **API Connection**: Verify the backend server is running and accessible

## License

This project is licensed under the MIT License.
