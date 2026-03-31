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
      } else if (role === 'Inspector') {
        navigate('/inspector/dashboard');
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
        <div className="signin-shell">
          <aside className="signin-showcase">
            <div>
              <div className="signin-showcase__eyebrow">
                <span className="signin-showcase__eyebrow-dot" />
                Franchise Operations Portal
              </div>
              <h2 className="signin-showcase__title">Operate every role from one system.</h2>
              <p className="signin-showcase__text">
                Access the workspace for franchise admin, franchisee, manager, consultant, inspector, and staff with the same
                secure sign-in flow. The platform is already organized around approval, inventory, contracts, and
                store execution so each role can continue exactly where they left off.
              </p>

              <div className="signin-showcase__metrics">
                <div className="signin-showcase__metric">
                  <strong>6</strong>
                  <span>Role dashboards available from one account system.</span>
                </div>
                <div className="signin-showcase__metric">
                  <strong>24/7</strong>
                  <span>Access to approvals, inventory, and order workflows.</span>
                </div>
                <div className="signin-showcase__metric">
                  <strong>1</strong>
                  <span>Unified source for franchise operations.</span>
                </div>
              </div>
            </div>

            <div className="signin-showcase__highlights">
              <div className="signin-showcase__highlight">
                <span className="signin-showcase__highlight-badge">01</span>
                <div>
                  <strong>Fast role routing</strong>
                  <p>After sign-in, the system sends each user straight to the correct dashboard automatically.</p>
                </div>
              </div>
              <div className="signin-showcase__highlight">
                <span className="signin-showcase__highlight-badge">02</span>
                <div>
                  <strong>Operational continuity</strong>
                  <p>Purchase orders, contracts, store inventory, and application workflows stay in one place.</p>
                </div>
              </div>
            </div>
          </aside>

          <div className="signin-card">
            <div className="signin-card__inner">
              <div className="signin-card__header">
                <div className="signin-card__tag">
                  <span className="signin-card__tag-dot" />
                  Secure access
                </div>
                <h1 className="signin-title">Sign in</h1>
                <p className="signin-desc">Enter your credentials to access your account.</p>
              </div>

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
        </div>
      </div>
    </AuthLayout>
  );
};

export default SignInPage;
