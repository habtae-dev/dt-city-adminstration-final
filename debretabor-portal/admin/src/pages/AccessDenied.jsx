import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldOff } from 'lucide-react';
import { getUser, ROLE_LABELS } from '../auth';

export default function AccessDenied() {
  const navigate = useNavigate();
  const user = getUser();
  return (
    <div role="alert" style={{ maxWidth: 520, margin: '60px auto', textAlign: 'center', background: 'var(--dt-surface)', border: '1px solid var(--dt-border)', borderRadius: 14, padding: '40px 28px', color: 'var(--dt-text)' }}>
      <ShieldOff size={52} color="var(--dt-danger)" />
      <h2 style={{ margin: '14px 0 4px', fontSize: 28 }}>403</h2>
      <h3 style={{ margin: '0 0 12px', fontSize: 20 }}>Access Denied</h3>
      <p style={{ margin: '0 0 22px', color: 'var(--dt-muted)', fontSize: 14, lineHeight: 1.6 }}>
        Your account{user?.role ? ` (${ROLE_LABELS[user.role] || user.role})` : ''} does not have permission to open this page.
        If you think this is a mistake, ask the Central Admin to review your role.
      </p>
      <button onClick={() => navigate('/admin/dashboard')} style={{ padding: '10px 22px', background: 'var(--dt-primary)', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 700, cursor: 'pointer' }}>
        Back to dashboard
      </button>
    </div>
  );
}
