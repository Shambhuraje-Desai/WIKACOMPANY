import React, { useState, useEffect } from 'react';
import { breakdownApi } from '../../services/breakdownApi';
import { useNotification } from '../../context/NotificationContext';

const BreakdownPlanner = () => {
    const { notify } = useNotification();
    const [tickets, setTickets] = useState([]);
    const [technicians, setTechnicians] = useState([]); // 🟢 State for real technicians
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        setLoading(true);
        try {
            const user = JSON.parse(localStorage.getItem('user'));
            
            // 1. Fetch Tickets & Technicians in parallel
            const [ticketData, techData] = await Promise.all([
                breakdownApi.getAllTickets({ location: user.PlantLocation }),
                breakdownApi.getTechnicians() // 🟢 Fetch real technicians
            ]);

            setTickets(ticketData);
            setTechnicians(techData); // 🟢 Store them
        } catch (err) {
            console.error(err);
            notify("Failed to load dashboard data", "error");
        } finally {
            setLoading(false);
        }
    };

    const handleAssign = async (ticketId, techId) => {
        if (!techId) return notify("Please select a technician", "warning");

        // Find the full technician object to get the Name
        // Note: We use 'GlobalID' because that's what comes from the DB
        const tech = technicians.find(t => t.GlobalID === techId); 

        try {
            await breakdownApi.assignTicket({
                ticketId,
                technicianId: tech.GlobalID,
                technicianName: tech.FullName
            });
            notify("Technician Assigned Successfully", "success");
            
            // Refresh tickets to show the new status
            const user = JSON.parse(localStorage.getItem('user'));
            const updatedTickets = await breakdownApi.getAllTickets({ location: user.PlantLocation });
            setTickets(updatedTickets);
            
        } catch (err) {
            notify("Assignment Failed", "error");
        }
    };

    return (
        <div className="dashboard-container">
            <h2>📅 Planner Dashboard (Breakdown)</h2>
            
            {loading ? <p>Loading Data...</p> : (
                <div className="ticket-list">
                    {tickets.length === 0 && <p>No tickets found for your location.</p>}
                    
                    {tickets.map(ticket => (
                        <div key={ticket.TicketID} className="ticket-card" style={{ borderLeft: `5px solid ${ticket.Status === 'Open' ? 'red' : 'green'}` }}>
                            <div className="ticket-header">
                                <span className="ticket-id">#{ticket.TicketNo}</span>
                                <span className={`status-badge ${ticket.Status.toLowerCase()}`}>{ticket.Status}</span>
                            </div>
                            <h4>{ticket.MachineName} ({ticket.AssetNumber})</h4>
                            <p><strong>Issue:</strong> {ticket.BreakdownType} - {ticket.Description}</p>
                            
                            {/* Assign Section (Only for Open tickets) */}
                            {ticket.Status === 'Open' && (
                                <div style={{ marginTop: '10px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                                    <select id={`assign-${ticket.TicketID}`} style={{ padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}>
                                        <option value="">-- Select Technician --</option>
                                        {/* 🟢 Map through REAL technicians */}
                                        {technicians.map(t => (
                                            <option key={t.GlobalID} value={t.GlobalID}>
                                                {t.FullName}
                                            </option>
                                        ))}
                                    </select>
                                    <button 
                                        onClick={() => handleAssign(ticket.TicketID, document.getElementById(`assign-${ticket.TicketID}`).value)}
                                        className="btn-primary-sm"
                                        style={{background: '#0284c7', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '4px', cursor: 'pointer'}}
                                    >
                                        Assign Task
                                    </button>
                                </div>
                            )}
                            {ticket.Status !== 'Open' && (
                                <p style={{marginTop: '10px', color: '#64748b'}}>
                                    <small><strong>Assigned to:</strong> {ticket.AssignedName}</small>
                                </p>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default BreakdownPlanner;