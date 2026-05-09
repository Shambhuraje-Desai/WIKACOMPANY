import React, { useState, useEffect } from 'react';
import { breakdownApi } from '../../services/breakdownApi'; 
import MachineryMasterConfig from './MachineryMasterConfig'; 
import { useNotification } from '../../context/NotificationContext'; 

// Simple Chevron Left Icon
const ChevronLeft = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="15 18 9 12 15 6"></polyline>
    </svg>
);

const BreakdownAdmin = () => {
    const { notify } = useNotification();
    const [tickets, setTickets] = useState([]);
    const [viewMode, setViewMode] = useState('dashboard'); 
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (viewMode === 'dashboard') {
            loadAllTickets();
        }
    }, [viewMode]);

    const loadAllTickets = async () => {
        setLoading(true);
        try {
            const user = JSON.parse(localStorage.getItem('user') || '{}');
            const data = await breakdownApi.getAllTickets({ location: user.PlantLocation });
            setTickets(data);
        } catch (err) {
            console.error(err);
            notify("Failed to load tickets", "error");
        } finally {
            setLoading(false);
        }
    };

    // --- MASTER DATA MODE ---
    if (viewMode === 'master') {
        return (
            <div>
                {/* 🟢 NEW: Stylish Back Button */}
                <button 
                    onClick={() => setViewMode('dashboard')} 
                    style={styles.backBtn}
                    className="btn-hover-effect"
                >
                    <ChevronLeft /> Back
                </button>
                
                <MachineryMasterConfig />
            </div>
        );
    }

    // --- DASHBOARD MODE ---
    const openCount = tickets.filter(t => t.Status === 'Open').length;
    const progressCount = tickets.filter(t => t.Status === 'Assigned' || t.Status === 'In Progress').length;
    const resolvedCount = tickets.filter(t => t.Status === 'Resolved').length;

    return (
        <div className="dashboard-container">
            {/* STYLES */}
            <style>{`
                .admin-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
                .stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; margin-bottom: 30px; }
                .stat-card { background: white; padding: 20px; border-radius: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.05); transition: transform 0.2s; }
                .stat-card:hover { transform: translateY(-2px); }
                .stat-card h3 { font-size: 1.8rem; margin: 0; color: #333; }
                .stat-card p { margin: 5px 0 0; color: #64748b; font-size: 0.9rem; font-weight: 500; }
                
                .table-container { background: white; padding: 20px; border-radius: 12px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1); overflow-x: auto; }
                .admin-table { width: 100%; border-collapse: collapse; min-width: 600px; }
                .admin-table th { padding: 15px; color: #64748b; font-size: 0.85rem; font-weight: 700; text-align: left; background: #f8fafc; border-bottom: 2px solid #e2e8f0; text-transform: uppercase; letter-spacing: 0.5px; }
                .admin-table td { padding: 15px; font-size: 0.95rem; color: #334155; border-bottom: 1px solid #f1f5f9; }
                
                .btn-manage { background: #334155; color: white; border: none; padding: 10px 20px; border-radius: 8px; cursor: pointer; font-weight: 600; display: flex; align-items: center; gap: 8px; transition: background 0.2s; }
                .btn-manage:hover { background: #1e293b; }

                /* Hover Effect for Back Button */
                .btn-hover-effect:hover { background: #e2e8f0 !important; }

                @media (max-width: 768px) {
                    .stats-grid { grid-template-columns: 1fr 1fr; gap: 10px; }
                    .stat-card { padding: 15px; }
                    .stat-card h3 { font-size: 1.5rem; }
                    .admin-header { flex-direction: column; align-items: stretch; gap: 15px; }
                    .btn-manage { justify-content: center; }
                }
            `}</style>

            <div className="admin-header">
                <h2 style={{margin: 0, color: '#1e293b'}}>📊 Admin Dashboard</h2>
                <button onClick={() => setViewMode('master')} className="btn-manage">
                    ⚙️ Master Data
                </button>
            </div>

            <div className="stats-grid">
                <div className="stat-card" style={{ borderLeft: '5px solid #ef4444' }}>
                    <h3>{openCount}</h3>
                    <p>Open</p>
                </div>
                <div className="stat-card" style={{ borderLeft: '5px solid #f97316' }}>
                    <h3>{progressCount}</h3>
                    <p>In Progress</p>
                </div>
                <div className="stat-card" style={{ borderLeft: '5px solid #22c55e' }}>
                    <h3>{resolvedCount}</h3>
                    <p>Resolved</p>
                </div>
                <div className="stat-card" style={{ borderLeft: '5px solid #3b82f6' }}>
                    <h3>{tickets.length}</h3>
                    <p>Total</p>
                </div>
            </div>

            <div className="table-container">
                <h3 style={{marginTop: 0, marginBottom: '15px', color: '#334155'}}>Recent Breakdown Tickets</h3>
                {loading ? <p>Loading...</p> : (
                    <table className="admin-table">
                        <thead>
                            <tr>
                                <th>Ticket No</th>
                                <th>Machine</th>
                                <th>Issue</th>
                                <th>Raiser</th>
                                <th>Status</th>
                                <th>Technician</th>
                                <th>Date</th>
                            </tr>
                        </thead>
                        <tbody>
                            {tickets.map(t => (
                                <tr key={t.TicketID}>
                                    <td><strong>#{t.TicketNo}</strong></td>
                                    <td>
                                        <div style={{fontWeight:'600'}}>{t.MachineName}</div>
                                        <div style={{color:'#94a3b8', fontSize:'0.8em'}}>{t.AssetNumber}</div>
                                    </td>
                                    <td>{t.BreakdownType}</td>
                                    <td>{t.RaiserName}</td>
                                    <td>
                                        <span style={{
                                            padding: '4px 10px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: '700',
                                            background: t.Status === 'Open' ? '#fee2e2' : t.Status === 'Resolved' ? '#dcfce7' : '#ffedd5',
                                            color: t.Status === 'Open' ? '#991b1b' : t.Status === 'Resolved' ? '#166534' : '#9a3412'
                                        }}>
                                            {t.Status}
                                        </span>
                                    </td>
                                    <td>{t.AssignedName || '-'}</td>
                                    <td>{new Date(t.CreatedDate).toLocaleDateString()}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
};

const styles = {
    backBtn: {
        background: 'white', 
        border: '1px solid #cbd5e1', 
        color: '#334155', 
        fontSize: '0.95rem', 
        cursor: 'pointer', 
        marginBottom: '20px', 
        fontWeight: '600',
        padding: '8px 16px',
        borderRadius: '8px',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        transition: 'all 0.2s'
    }
};

export default BreakdownAdmin;