import React, { useState, useEffect, useCallback } from 'react';
import axios from '../api';
import { getUser, ROLE_LABELS } from '../auth';
import { Plus, Pencil, Trash2, UserCog, Search } from 'lucide-react';

const input = { padding: '10px', backgroundColor: 'var(--dt-field)', border: '1px solid var(--dt-border)', color: 'var(--dt-text)', borderRadius: '6px', width: '100%', boxSizing: 'border-box' };
const card = { background: 'var(--dt-surface)', border: '1px solid var(--dt-border)', borderRadius: '12px' };
const primaryBtn = { backgroundColor: 'var(--dt-primary)', color: '#ffffff', border: 'none', padding: '10px 18px', borderRadius: '8px', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' };
const overlay = { position: 'fixed', inset: 0, backgroundColor: 'rgba(17,24,39,0.55)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: '16px' };
const th = { textAlign: 'left', padding: '12px 14px', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '.04em', color: 'var(--dt-muted)', borderBottom: '1px solid var(--dt-border)' };
const td = { padding: '12px 14px', borderBottom: '1px solid var(--dt-border)', fontSize: '14px', color: 'var(--dt-text)', verticalAlign: 'middle' };

const EMPTY = { username: '', email: '', role: '', password: '', is_active: true };
const errorOf = (err, fallback) => err.response?.data?.message || fallback;

const Field = ({ label, htmlFor, hint, children }) => (
  <div style={{ marginBottom: '14px' }}>
    <label htmlFor={htmlFor} style={{ display: 'block', marginBottom: '6px', fontSize: '13px', color: 'var(--dt-label)' }}>{label}</label>
    {children}
    {hint && <small style={{ color: 'var(--dt-muted)' }}>{hint}</small>}
  </div>
);

export default function UserManagement() {
  const me = getUser();
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [modal, setModal] = useState(null);   // { id: number|null }
  const [form, setForm] = useState(EMPTY);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [u, r] = await Promise.all([axios.get('/api/auth/users'), axios.get('/api/auth/roles')]);
      setUsers(u.data.data || []);
      setRoles(r.data.data || []);
    } catch (err) {
      setError(errorOf(err, 'Failed to load users.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const open = (user) => {
    setFormError('');
    setForm(user ? { username: user.username, email: user.email, role: user.role, password: '', is_active: !!user.is_active } : { ...EMPTY, role: roles[0]?.value || '' });
    setModal({ id: user?.id || null });
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true); setFormError('');
    try {
      if (modal.id) {
        const body = { username: form.username, email: form.email, role: form.role, is_active: form.is_active };
        if (form.password) body.new_password = form.password;
        await axios.put(`/api/auth/users/${modal.id}`, body);
      } else {
        await axios.post('/api/auth/users', form);
      }
      setModal(null);
      load();
    } catch (err) {
      setFormError(errorOf(err, 'Failed to save the user.'));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (user) => {
    if (!window.confirm(`Delete the account of ${user.username} (${user.email})? This cannot be undone.`)) return;
    try {
      await axios.delete(`/api/auth/users/${user.id}`);
      load();
    } catch (err) {
      alert(errorOf(err, 'Failed to delete the user.'));
    }
  };

  const q = query.trim().toLowerCase();
  const visible = users.filter((u) => !q || [u.username, u.email, u.role, ROLE_LABELS[u.role]].some((v) => String(v || '').toLowerCase().includes(q)));
  const editingSelf = modal?.id && modal.id === me?.id;

  return (
    <div style={{ color: 'var(--dt-text)' }}>
      <div style={{ ...card, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: '20px', padding: '18px' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '18px', display: 'flex', alignItems: 'center', gap: 8 }}><UserCog size={20} /> Users &amp; Roles</h3>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--dt-muted)' }}>Create staff accounts, assign one role each, reset passwords and deactivate access. Only the Central Admin can see this page.</p>
        </div>
        <button onClick={() => open(null)} style={primaryBtn} disabled={!roles.length}><Plus size={18} /> New user</button>
      </div>

      <div style={{ position: 'relative', maxWidth: 420, marginBottom: 16 }}>
        <Search size={16} style={{ position: 'absolute', left: 12, top: 13, color: 'var(--dt-muted)' }} />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name, e-mail or role" aria-label="Search users" style={{ ...input, paddingLeft: 36 }} />
      </div>

      {error && <p role="alert" style={{ color: 'var(--dt-danger)' }}>{error}</p>}
      {loading ? <p style={{ color: 'var(--dt-muted)' }}>Loading…</p> : (
        <div style={{ ...card, overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 640 }}>
            <thead><tr><th style={th}>User</th><th style={th}>E-mail</th><th style={th}>Role</th><th style={th}>Status</th><th style={{ ...th, textAlign: 'right' }}>Actions</th></tr></thead>
            <tbody>
              {visible.map((u) => (
                <tr key={u.id}>
                  <td style={td}><strong>{u.username}</strong>{u.id === me?.id && <span style={{ marginLeft: 8, fontSize: 11, color: 'var(--dt-muted)' }}>(you)</span>}</td>
                  <td style={{ ...td, overflowWrap: 'anywhere' }}>{u.email}</td>
                  <td style={td}>{ROLE_LABELS[u.role] || u.role}<div style={{ fontSize: 11, color: 'var(--dt-muted)' }}>{u.role}</div></td>
                  <td style={td}>
                    <span style={{ padding: '3px 10px', borderRadius: 999, fontSize: 12, fontWeight: 600, background: u.is_active ? 'rgba(52,211,153,.15)' : 'rgba(248,113,113,.15)', color: u.is_active ? 'var(--dt-success)' : 'var(--dt-danger)' }}>
                      {u.is_active ? 'Active' : 'Deactivated'}
                    </span>
                  </td>
                  <td style={{ ...td, textAlign: 'right', whiteSpace: 'nowrap' }}>
                    <button onClick={() => open(u)} aria-label={`Edit ${u.username}`} title="Edit" style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--dt-link)', padding: 6 }}><Pencil size={17} /></button>
                    <button onClick={() => remove(u)} disabled={u.id === me?.id} aria-label={`Delete ${u.username}`} title={u.id === me?.id ? 'You cannot delete yourself' : 'Delete'} style={{ background: 'none', border: 'none', cursor: u.id === me?.id ? 'not-allowed' : 'pointer', color: 'var(--dt-danger)', padding: 6, opacity: u.id === me?.id ? 0.35 : 1 }}><Trash2 size={17} /></button>
                  </td>
                </tr>
              ))}
              {!visible.length && <tr><td style={{ ...td, textAlign: 'center', color: 'var(--dt-muted)' }} colSpan={5}>No users found.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {modal && (
        <div style={overlay} role="dialog" aria-modal="true">
          <div style={{ ...card, padding: 25, width: 460, maxWidth: '95vw', maxHeight: '90vh', overflowY: 'auto' }}>
            <h3 style={{ margin: '0 0 15px' }}>{modal.id ? 'Edit user' : 'New user'}</h3>
            <form onSubmit={save}>
              {formError && <p role="alert" style={{ color: 'var(--dt-danger)', fontSize: 13, marginTop: 0 }}>{formError}</p>}
              <Field label="Username" htmlFor="um-username"><input id="um-username" style={input} value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required maxLength={100} /></Field>
              <Field label="E-mail" htmlFor="um-email"><input id="um-email" type="email" style={input} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required maxLength={150} /></Field>
              <Field label="Role" htmlFor="um-role" hint={editingSelf ? 'You cannot change your own role.' : undefined}>
                <select id="um-role" style={input} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} required disabled={editingSelf}>
                  {roles.map((r) => <option key={r.value} value={r.value}>{r.label} ({r.value})</option>)}
                </select>
              </Field>
              <Field label={modal.id ? 'New password' : 'Password'} htmlFor="um-password" hint={modal.id ? 'Leave empty to keep the current password. 8–72 characters.' : '8–72 characters.'}>
                <input id="um-password" type="password" autoComplete="new-password" style={input} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required={!modal.id} minLength={8} maxLength={72} />
              </Field>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, marginBottom: 6 }}>
                <input type="checkbox" checked={form.is_active} disabled={editingSelf} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} /> Account is active
              </label>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
                <button type="button" onClick={() => setModal(null)} style={{ padding: '8px 16px', backgroundColor: 'var(--dt-subtle)', color: 'var(--dt-text)', border: 'none', borderRadius: 6, cursor: 'pointer' }}>Cancel</button>
                <button type="submit" disabled={saving} style={{ padding: '8px 16px', backgroundColor: 'var(--dt-primary)', color: '#fff', border: 'none', borderRadius: 6, fontWeight: 'bold', cursor: 'pointer', opacity: saving ? 0.6 : 1 }}>{saving ? 'Saving…' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
