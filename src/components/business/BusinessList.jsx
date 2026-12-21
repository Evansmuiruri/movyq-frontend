import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import { formatCurrency } from '../../utils/formatters';
import { FaBuilding, FaPlus, FaEdit, FaTrash, FaCashRegister, FaSignOutAlt } from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext';
import { IS_BUSINESS_STANDALONE } from '../../utils/constants';
import Button from '../shared/Button';
import Modal from '../shared/Modal';
import BusinessForm from './BusinessForm';

const BusinessList = () => {
    const navigate = useNavigate();
    const { logout } = useAuth();
    const [businesses, setBusinesses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [editingBusiness, setEditingBusiness] = useState(null);

    useEffect(() => {
        loadBusinesses();
    }, []);

    const loadBusinesses = async () => {
        setLoading(true);
        try {
            const response = await api.get('/business');
            setBusinesses(response.data.businesses || []);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to load businesses');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this business?')) return;
        
        try {
            await api.delete(`/business/${id}`);
            loadBusinesses();
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to delete business');
        }
    };

    const handleEdit = (business) => {
        setEditingBusiness(business);
        setShowForm(true);
    };

    const handleFormClose = () => {
        setShowForm(false);
        setEditingBusiness(null);
        loadBusinesses();
    };

    if (loading && businesses.length === 0) {
        return (
            <div style={{ textAlign: 'center', padding: '40px' }}>
                <div className="spinner" style={{ margin: '0 auto' }} />
                <p style={{ marginTop: '12px', color: 'var(--text-secondary)' }}>Loading businesses...</p>
            </div>
        );
    }

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h2 style={{ fontSize: '18px' }}>My Businesses</h2>
                {IS_BUSINESS_STANDALONE && (
                    <button onClick={logout} title="Log out" style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: '18px', cursor: 'pointer' }}><FaSignOutAlt /></button>
                )}
                <Button onClick={() => { setEditingBusiness(null); setShowForm(true); }}>
                    <FaPlus /> Add Business
                </Button>
            </div>

            {error && (
                <div style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', padding: '12px', borderRadius: '8px', marginBottom: '16px' }}>
                    {error}
                </div>
            )}

            {businesses.length === 0 ? (
                <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
                    <p style={{ fontSize: '48px', marginBottom: '8px' }}>🏢</p>
                    <h3 style={{ fontSize: '16px' }}>No businesses yet</h3>
                    <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Add your first business to start tracking</p>
                    <Button onClick={() => { setEditingBusiness(null); setShowForm(true); }} style={{ marginTop: '16px' }}>
                        <FaPlus /> Add Business
                    </Button>
                </div>
            ) : (
                <div>
                    {businesses.map((business) => (
                        <div key={business.id} className="card">
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <div style={{ fontSize: '32px' }}>
                                    <FaBuilding />
                                </div>
                                <div style={{ flex: 1 }}>
                                    <h3 style={{ fontSize: '16px', fontWeight: '600' }}>{business.name}</h3>
                                    <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                                        {business.type || 'Business'} • {business.location || 'No location'}
                                        {business.transaction_count && (
                                            <span style={{ marginLeft: '8px' }}>
                                                • {business.transaction_count} transactions
                                            </span>
                                        )}
                                    </p>
                                </div>
                                <div style={{ display: 'flex', gap: '6px' }}>
                                    <Button 
                                        variant="outline" 
                                        size="small" 
                                        onClick={() => navigate(`/business/${business.id}`)}
                                        style={{ padding: '6px 10px', fontSize: '12px', width: 'auto' }}
                                    >
                                        <FaCashRegister /> Open
                                    </Button>
                                    <Button 
                                        variant="outline" 
                                        size="small" 
                                        onClick={() => handleEdit(business)}
                                        style={{ padding: '6px 10px', fontSize: '12px', width: 'auto' }}
                                    >
                                        <FaEdit />
                                    </Button>
                                    <Button 
                                        variant="danger" 
                                        size="small" 
                                        onClick={() => handleDelete(business.id)}
                                        style={{ padding: '6px 10px', fontSize: '12px', width: 'auto' }}
                                    >
                                        <FaTrash />
                                    </Button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <Modal isOpen={showForm} onClose={handleFormClose} title={editingBusiness ? 'Edit Business' : 'Add Business'}>
                <BusinessForm business={editingBusiness} onSuccess={handleFormClose} onCancel={handleFormClose} />
            </Modal>

        </div>
    );
};

export default BusinessList;