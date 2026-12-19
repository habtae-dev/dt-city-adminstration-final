import React, { useState, useEffect } from 'react';
import { API_ORIGIN } from '../config';
import axios from '../api';
import { User, Lock, Mail, Shield, CheckCircle, AlertCircle } from 'lucide-react';
import { ROLE_LABELS } from '../auth';

export default function Profile() {
  const [profile, setProfile] = useState({ username: '', email: '', role: '', is_active: true });
  const [passwords, setPasswords] = useState({ current_password: '', new_password: '' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);


  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const res = await axios.get(`${API_ORIGIN}/api/auth/profile`);
      if (res.data.success) {
        setProfile(res.data.user);
      }
    } catch (err) {
      setError('Failed to load profile data.');
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    setLoading(true);

    try {
      const res = await axios.put(`${API_ORIGIN}/api/auth/profile`, {
        username: profile.username,
        email: profile.email,
        current_password: passwords.current_password || undefined,
        new_password: passwords.new_password || undefined
      });

      if (res.data.success) {
        setMessage('Profile updated successfully!');
        setPasswords({ current_password: '', new_password: '' });
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Error updating profile.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '700px', margin: '0 auto', color: 'var(--dt-text)' }}>
      <div style={{ marginBottom: '25px' }}>
        <h3 style={{ margin: '0 0 5px 0', fontSize: '22px', color: 'var(--dt-text)', fontWeight: '700' }}>My Profile & Security</h3>
        <p style={{ margin: 0, fontSize: '14px', color: 'var(--dt-muted)' }}>Manage your account credentials and security settings based on system records.</p>
      </div>

      {message && (
        <div style={{ background: 'rgba(52, 211, 153, 0.1)', border: '1px solid var(--dt-success)', padding: '12px 16px', borderRadius: '8px', color: 'var(--dt-success)', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <CheckCircle size={18} /> {message}
        </div>
      )}

      {error && (
        <div style={{ background: 'rgba(248, 113, 113, 0.1)', border: '1px solid var(--dt-danger)', padding: '12px 16px', borderRadius: '8px', color: 'var(--dt-danger)', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <AlertCircle size={18} /> {error}
        </div>
      )}

      <form onSubmit={handleUpdate} style={{ background: 'var(--dt-surface)', border: '1px solid var(--dt-border)', borderRadius: '12px', padding: '30px', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.2)' }}>
        
        {/* Role & Status Info Badge */}
        <div style={{ display: 'flex', gap: '15px', marginBottom: '25px', paddingBottom: '20px', borderBottom: '1px solid var(--dt-border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(56, 189, 248, 0.1)', color: 'var(--dt-link)', padding: '6px 12px', borderRadius: '6px', fontSize: '13px', fontWeight: '600' }}>
            <Shield size={16} /> Role: {profile.role ? (ROLE_LABELS[profile.role] || profile.role) : '—'}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(52, 211, 153, 0.1)', color: 'var(--dt-success)', padding: '6px 12px', borderRadius: '6px', fontSize: '13px', fontWeight: '600' }}>
            Status: Active
          </div>
        </div>

        <div style={{ marginBottom: '20px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', fontSize: '14px', fontWeight: '600', color: 'var(--dt-label)' }}>
            <User size={16} color="#004280" /> Username
          </label>
          <input 
            type="text" 
            value={profile.username} 
            onChange={(e) => setProfile({ ...profile, username: e.target.value })} 
            style={{ width: '100%', padding: '10px 14px', backgroundColor: 'var(--dt-field)', border: '1px solid var(--dt-border)', borderRadius: '6px', color: 'var(--dt-text)', boxSizing: 'border-box', fontSize: '14px' }}
            required
          />
        </div>

        <div style={{ marginBottom: '25px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', fontSize: '14px', fontWeight: '600', color: 'var(--dt-label)' }}>
            <Mail size={16} color="#004280" /> Email Address
          </label>
          <input 
            type="email" 
            value={profile.email} 
            onChange={(e) => setProfile({ ...profile, email: e.target.value })} 
            style={{ width: '100%', padding: '10px 14px', backgroundColor: 'var(--dt-field)', border: '1px solid var(--dt-border)', borderRadius: '6px', color: 'var(--dt-text)', boxSizing: 'border-box', fontSize: '14px' }}
            required
          />
        </div>

        <hr style={{ margin: '25px 0', border: '0', borderTop: '1px solid var(--dt-border)' }} />

        <h4 style={{ margin: '0 0 15px 0', color: 'var(--dt-text)', fontSize: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Lock size={16} color="#7c3aed" /> Password Management
        </h4>

        <div style={{ marginBottom: '20px' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600', color: 'var(--dt-label)' }}>Current Password</label>
          <input 
            type="password" 
            value={passwords.current_password} 
            onChange={(e) => setPasswords({ ...passwords, current_password: e.target.value })} 
            placeholder="Enter current password if changing"
            style={{ width: '100%', padding: '10px 14px', backgroundColor: 'var(--dt-field)', border: '1px solid var(--dt-border)', borderRadius: '6px', color: 'var(--dt-text)', boxSizing: 'border-box', fontSize: '14px' }}
          />
        </div>

        <div style={{ marginBottom: '25px' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600', color: 'var(--dt-label)' }}>New Password</label>
          <input 
            type="password" 
            value={passwords.new_password} 
            onChange={(e) => setPasswords({ ...passwords, new_password: e.target.value })} 
            placeholder="Leave blank to keep existing password"
            style={{ width: '100%', padding: '10px 14px', backgroundColor: 'var(--dt-field)', border: '1px solid var(--dt-border)', borderRadius: '6px', color: 'var(--dt-text)', boxSizing: 'border-box', fontSize: '14px' }}
          />
        </div>

        <button 
          type="submit" 
          disabled={loading}
          style={{ padding: '12px 24px', backgroundColor: 'var(--dt-primary)', color: '#ffffff', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer', fontSize: '14px', transition: 'background 0.2s' }}
          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#003366'}
          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#004280'}
        >
          {loading ? 'Saving Changes...' : 'Save Profile Changes'}
        </button>
      </form>
    </div>
  );
}