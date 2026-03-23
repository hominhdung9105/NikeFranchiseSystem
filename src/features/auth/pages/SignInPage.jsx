import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../../../shared/layouts/AuthLayout';
import { request, persistAuthSession } from '@/shared/api/http.js';
import './SignInPage.css';

const normalizeRole = (value) => {
  if (Array.isArray(value)) return value[0] || '';
  return String(value || '').trim();
};

const SignInPage = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    username: '',
    password: '',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const data = await request(
        { path: '/api/auth/login', method: 'POST' },
        {
          username: formData.username,
          password: formData.password,
        },
        { skipAuth: true }
      );

      if (data?.succeeded === false) {
        throw new Error(data?.message || 'Sign in failed');
      }

      const sessionData =
        data && typeof data.data === 'object' && data.data !== null ? data.data : data;

      setSuccess('Sign in successful');
      persistAuthSession(data, formData.username);

      const role = normalizeRole(sessionData?.user?.role || sessionData?.role);

      if (role === 'Admin') {
        navigate('/admin/dashboard');
      } else if (role === 'Franchisee') {
        navigate('/franchisee/dashboard');
      } else if (role === 'Manager') {
        navigate('/manager/shift');
      } else if (role === 'Staff') {
        navigate('/staff/shifts');
      } else if (role === 'Consultant') {
        navigate('/consultant/dashboard');
      } else {
        navigate('/');
      }
    } catch (err) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div className="signin-page">
        <div className="signin-card">
          <h1 className="signin-title">Sign in</h1>
          <p className="signin-desc">Enter your credentials to access your account.</p>

          <form className="signin-form" onSubmit={handleSubmit}>
            <div className="signin-group">
              <label htmlFor="username" className="signin-label">
                Username
              </label>
              <input
                id="username"
                name="username"
                type="text"
                className="signin-input"
                value={formData.username}
                onChange={handleChange}
                placeholder="Enter your username"
                required
              />
            </div>

            <div className="signin-group">
              <label htmlFor="password" className="signin-label">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                className="signin-input"
                value={formData.password}
                onChange={handleChange}
                placeholder="Enter your password"
                required
              />
            </div>

            {error && <p className="signin-error">{error}</p>}
            {success && <p className="signin-success">{success}</p>}

            <button type="submit" className="signin-button" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <div className="signin-footer">
            Don&apos;t have an account?{' '}
            <Link to="/" className="signin-link">
              Go back to home
            </Link>
          </div>
        </div>
      </div>
    </AuthLayout>
  );
};

export default SignInPage;
