import React, { useState, useEffect } from 'react';
import { breakdownApi } from '../../services/breakdownApi';
import { useNotification } from '../../context/NotificationContext';

const BreakdownTechnician = () => {
    const { notify } = useNotification();
    const [tickets, setTickets] = useState([]);
    const [loading, setLoading] = useState(true);
    
    // 1. Get Logged In User
    const user = JSON.parse(localStorage.getItem('user') || '{}');

    // 🟢 FIX 1: Handle both 'id' and 'GlobalID' (Safety Check)
    const currentUserId = user.GlobalID || user.id; 

    useEffect(() => {
        if (currentUserId) {
            loadMyTickets();
        } else {
            notify("User ID missing. Please login again.", "error");
            setLoading(false);
        }
    }, [currentUserId]);

    const loadMyTickets = async () => {
        setLoading(true);
        try {
            console.log("🔍 Fetching tickets for Technician ID:", currentUserId);
            
            // 2. Fetch tickets using the correct ID
            const data = await breakdownApi.getAllTickets({ 
                role: 'Technician', 
                userId: currentUserId 
            });
            
            console.log("✅ Tickets Found:", data.length);
            setTickets(data);
        } catch (err) {
            console.error("Fetch Error:", err);
            notify("Failed to load your tickets", "error");
        } finally {
            setLoading(false);
        }
    };

    const handleUpdate = async (ticketId, status) => {
        let remark = "";
        
        if (status === 'Resolved') {
            remark = prompt("Enter Resolution Remark (Required):");
            if (!remark) return notify("Resolution remark is required!", "warning");
        }

        try {
            await breakdownApi.updateStatus({ ticketId, status, remark });
            notify(`Ticket marked as ${status}`, "success");
            loadMyTickets(); 
        } catch (err) {
            notify("Update Failed", "error");
        }
    };

    // Helper for Border Colors
    const getStatusColor = (status) => {
        switch (status) {
            case 'Assigned': return '5px solid #eab308'; // Yellow
            case 'In Progress': return '5px solid #3b82f6'; // Blue
            case 'Resolved': return '5px solid #22c55e'; // Green
            default: return '5px solid #ccc';
        }
    };

    return (
        <div className="dashboard-container">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h2>🔧 Technician Dashboard</h2>
                <button onClick={loadMyTickets} className="btn-secondary" style={{ padding: '5px 10px', cursor: 'pointer' }}>
                    🔄 Refresh
                </button>
            </div>

            {loading ? <p>Loading your tasks...</p> : (
                <>
                    {tickets.length === 0 ? (
                        <div style={{ textAlign: 'center', color: '#666', marginTop: '30px' }}>
                            <h3>No pending tickets found.</h3>
                            <p>Logged in as: <strong>{user.FullName || user.name} ({currentUserId})</strong></p>
                        </div>
                    ) : (
                        <div className="ticket-list">
                            {tickets.map(ticket => (
                                /* 🟢 FIX 2: Use TicketID as key to stop React Error */
                                <div key={ticket.TicketID} className="ticket-card" style={{ borderLeft: getStatusColor(ticket.Status) }}>
                                    
                                    <div className="ticket-header" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                                        <span style={{ fontWeight: 'bold', color: '#555' }}>#{ticket.TicketNo}</span>
                                        <span className={`status-badge ${ticket.Status.toLowerCase()}`}>{ticket.Status}</span>
                                    </div>

                                    <h4 style={{ margin: '0 0 5px 0', color: '#0f172a' }}>{ticket.MachineName}</h4>
                                    <small style={{ color: '#64748b', display: 'block', marginBottom: '10px' }}>
                                        Asset: {ticket.AssetNumber} | Location: {ticket.PlantLocation}
                                    </small>

                                    <div style={{ background: '#f8fafc', padding: '10px', borderRadius: '6px', marginBottom: '15px' }}>
                                        <p style={{ margin: 0 }}><strong>🚨 Issue:</strong> {ticket.Description}</p>
                                    </div>

                                    <div className="action-buttons" style={{ display: 'flex', gap: '10px' }}>
                                        {ticket.Status === 'Assigned' && (
                                            <button 
                                                onClick={() => handleUpdate(ticket.TicketID, 'In Progress')} 
                                                className="btn-primary"
                                                style={{ flex: 1, background: '#0284c7' }}
                                            >
                                                ▶ Start Work
                                            </button>
                                        )}
                                        
                                        {ticket.Status === 'In Progress' && (
                                            <button 
                                                onClick={() => handleUpdate(ticket.TicketID, 'Resolved')} 
                                                className="btn-success"
                                                style={{ flex: 1, background: '#16a34a' }}
                                            >
                                                ✅ Resolve & Close
                                            </button>
                                        )}
                                        
                                        {ticket.Status === 'Resolved' && (
                                            <div style={{ color: 'green', fontSize: '0.9rem' }}>
                                                <em>Resolved on {new Date(ticket.ResolvedDate).toLocaleDateString()}</em>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

export default BreakdownTechnician;