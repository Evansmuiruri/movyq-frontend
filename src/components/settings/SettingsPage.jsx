import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { formatDate } from '../../utils/formatters';
import { FaCog, FaUser, FaLock, FaMobileAlt, FaTrash, FaShieldAlt } from 'react-icons/fa';
import Button from '../shared/Button';
import Input from '../shared/Input';
import { useAuth } from '../../context/AuthContext';
import SecuritySettings from '../security/SecuritySettings';

const SettingsPage = () => {
    const { user, logout } = useAuth();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const [profile, setProfile] = useState({ name: '', phone: '', location: '' });
    const [preferences, setPreferences] = useState({ notifications: true, currency: 'KES' });
    const [passwordForm, setPasswordForm] = useState({ current_password: '', new_password: '', confirm_password: '' });
    const [devices, setDevices] = useState([]);
    const [deleteConfirm, setDeleteConfirm] = useState('');
    const [savingSection, setSavingSection] = useState('');

    useEffect(() => {
        loadSettings();
    }, []);

    const loadSettings = async () => {
        setLoading(true);
        try {
            const [profileRes, devicesRes] = await Promise.all([
                api.get('/settings/profile'),
                api.get('/settings/devices'),
            ]);
            setProfile({
                name: profileRes.data.user?.name || '',
                phone: profileRes.data.user?.phone || '',
                location: profileRes.data.user?.location || '',
            });
            setPreferences({ notifications: true, currency: 'KES', ...profileRes.data.preferences });
            setDevices(devicesRes.data.devices || []);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to load settings');
        } finally {
            setLoading(false);
        }
    };

    const flash = (msg) => { setSuccess(msg); setTimeout(() => setSuccess(''), 3000); };

    const saveProfile = async (e) => {
        e.preventDefault();
        setSavingSection('profile'); setError('');
        try {
            await api.put('/settings/profile', profile);
            flash('Profile updated');
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to update profile');
        } finally {
            setSavingSection('');
        }
    };

    const savePreferences = async (next) => {
        setSavingSection('preferences'); setError('');
        try {
            const merged = { ...preferences, ...next };
            setPreferences(merged);
            await api.put('/settings/preferences', merged);
            flash('Preferences saved');
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to update preferences');
        } finally {
            setSavingSection('');
        }
    };

    const changePassword = async (e) => {
        e.preventDefault();
        setError('');
        if (passwordForm.new_password !== passwordForm.confirm_password) {
            setError('New passwords do not match');
            return;
        }
        setSavingSection('password');
        try {
            await api.put('/settings/password', {
                current_password: passwordForm.current_password,
                new_password: passwordForm.new_password,
            });
            setPasswordForm({ current_password: '', new_password: '', confirm_password: '' });
            flash('Password updated');
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to change password');
        } finally {
            setSavingSection('');
        }
    };

    const revokeDevice = async (id) => {
        if (!window.confirm('Sign this device out?')) return;
        try {
            await api.delete(`/settings/devices/${id}`);
            setDevices((prev) => prev.map((d) => (d.id === id ? { ...d, is_active: 0 } : d)));
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to revoke device');
        }
    };

    const deleteAccount = async () => {
        if (!deleteConfirm) {
            setError('Enter your password to confirm account deletion');
            return;
        }
        if (!window.confirm('This permanently deletes your account and all data. Continue?')) return;
        try {
            await api.delete('/settings/account', { data: { password: deleteConfirm } });
            await logout();
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to delete account');
        }
    };

    if (loading) {
        return <div style={{ textAlign: 'center', padding: '40px' }}><div className="spinner" style={{ margin: '0 auto' }} /></div>;
    }

    return (
        <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '16px 0', borderBottom: '1px solid var(--border-color)', marginBottom: '16px' }}>
                <div className="module-icon"><FaCog /></div>
                <div>
                    <h1 style={{ fontSize: '18px' }}>Settings</h1>
                    <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{user?.email}</p>
                </div>
            </div>

            {error && <div style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', padding: '12px', borderRadius: '8px', marginBottom: '16px' }}>{error}</div>}
            {success && <div style={{ background: 'rgba(34,197,94,0.1)', color: 'var(--success)', padding: '12px', borderRadius: '8px', marginBottom: '16px' }}>{success}</div>}

            <div className="card">
                <h3 style={{ fontSize: '14px', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}><FaUser /> Profile</h3>
                <form onSubmit={saveProfile}>
                    <Input label="Name" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
                    <Input label="Phone" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} placeholder="07XX XXX XXX" />
                    <Input label="Location" value={profile.location} onChange={(e) => setProfile({ ...profile, location: e.target.value })} placeholder="Town / County" />
                    <Button type="submit" size="small" disabled={savingSection === 'profile'}>{savingSection === 'profile' ? 'Saving...' : 'Save Profile'}</Button>
                </form>
            </div>

            <div className="card">
                <h3 style={{ fontSize: '14px', marginBottom: '12px' }}>Preferences</h3>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0' }}>
                    <span style={{ fontSize: '13px' }}>Notifications</span>
                    <input
                        type="checkbox"
                        checked={!!preferences.notifications}
                        onChange={(e) => savePreferences({ notifications: e.target.checked })}
                    />
                </div>
            </div>

            <div className="card">
                <h3 style={{ fontSize: '14px', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}><FaLock /> Change Password</h3>
                <form onSubmit={changePassword}>
                    <Input label="Current Password" type="password" value={passwordForm.current_password} onChange={(e) => setPasswordForm({ ...passwordForm, current_password: e.target.value })} required />
                    <Input label="New Password" type="password" value={passwordForm.new_password} onChange={(e) => setPasswordForm({ ...passwordForm, new_password: e.target.value })} required />
                    <Input label="Confirm New Password" type="password" value={passwordForm.confirm_password} onChange={(e) => setPasswordForm({ ...passwordForm, confirm_password: e.target.value })} required />
                    <Button type="submit" size="small" disabled={savingSection === 'password'}>{savingSection === 'password' ? 'Updating...' : 'Update Password'}</Button>
                </form>
            </div>

            <SecuritySettings />

            <div className="card">
                <h3 style={{ fontSize: '14px', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}><FaMobileAlt /> Devices & Sessions</h3>
                {devices.length === 0 ? (
                    <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>No device history recorded yet.</p>
                ) : (
                    devices.map((d) => (
                        <div key={d.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border-color)' }}>
                            <div>
                                <div style={{ fontSize: '13px' }}>{d.device_name || d.device_id}{!d.is_active && ' (revoked)'}</div>
                                <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Last active {formatDate(d.last_active)}</div>
                            </div>
                            {!!d.is_active && (
                                <Button variant="outline" size="small" onClick={() => revokeDevice(d.id)} style={{ padding: '4px 8px', fontSize: '11px', width: 'auto' }}>Sign out</Button>
                            )}
                        </div>
                    ))
                )}
            </div>

            <div className="card" style={{ borderColor: 'rgba(239,68,68,0.3)' }}>
                <h3 style={{ fontSize: '14px', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--danger)' }}><FaShieldAlt /> Danger Zone</h3>
                <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '10px' }}>Deleting your account permanently removes all your data. This cannot be undone.</p>
                <Input label="Confirm with your password" type="password" value={deleteConfirm} onChange={(e) => setDeleteConfirm(e.target.value)} />
                <Button variant="danger" size="small" onClick={deleteAccount}><FaTrash /> Delete Account</Button>
            </div>
        </div>
    );
};

export default SettingsPage;
