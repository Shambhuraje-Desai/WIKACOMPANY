import React, { useState, useEffect } from 'react';
import { breakdownApi } from '../../services/breakdownApi';
import { useNotification } from '../../context/NotificationContext';

const RaiseBreakdown = () => {
    const { notify } = useNotification();
    const [faNumber, setFaNumber] = useState('');
    const [machine, setMachine] = useState(null); // Stores fetched machine data
    const [loading, setLoading] = useState(false);
    const [types, setTypes] = useState([]);
    
    // Form State
    const [formData, setFormData] = useState({
        breakdownType: '',
        description: '',
        priority: 'Medium',
        image: null
    });

    useEffect(() => {
        loadTypes();
    }, []);

    const loadTypes = async () => {
        try {
            const data = await breakdownApi.getTypes();
            setTypes(data);
        } catch (err) { console.error(err); }
    };

    // 🔍 The Magic Search Function
    const handleSearch = async () => {
        if (!faNumber) return notify("Enter FA Number", "warning");
        setLoading(true);
        try {
            const data = await breakdownApi.getMachineByFA(faNumber);
            setMachine(data); // 🟢 Found it! Show details.
            notify("Machine Found!", "success");
        } catch (err) {
            setMachine(null);
            notify("Machine not found", "error");
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!machine) return notify("Please search for a machine first", "warning");

        const user = JSON.parse(localStorage.getItem('user') || '{}');
        const payload = new FormData();
        
        // Append User Info
        payload.append('raiserId', user.GlobalID);
        payload.append('raiserName', user.FullName);
        payload.append('raiserDept', user.Department || 'N/A');
        payload.append('plantLocation', user.PlantLocation || 'Pune');
        
        // Append Machine Info (From the searched result)
        payload.append('machineId', machine.MachineID);
        payload.append('machineName', machine.MachineName);
        payload.append('assetNumber', machine.AssetNumber);
        
        // Append Form Data
        payload.append('breakdownType', formData.breakdownType);
        payload.append('description', formData.description);
        payload.append('priority', formData.priority);
        if (formData.image) payload.append('breakdownImage', formData.image);

        try {
            await breakdownApi.createTicket(payload);
            notify("Breakdown Ticket Raised!", "success");
            // Reset
            setMachine(null);
            setFaNumber('');
            setFormData({ breakdownType: '', description: '', priority: 'Medium', image: null });
        } catch (err) {
            notify("Failed to raise ticket", "error");
        }
    };

    return (
        <div className="dashboard-container">
            <h2>🚨 Raise Breakdown Ticket</h2>

            {/* 1. Search Section */}
            <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
                <input 
                    type="text" 
                    placeholder="Enter FA Number (e.g., FA-101)" 
                    value={faNumber}
                    onChange={(e) => setFaNumber(e.target.value)}
                    style={{ padding: '10px', flex: 1 }}
                />
                <button onClick={handleSearch} disabled={loading} className="btn-primary">
                    {loading ? 'Searching...' : '🔍 Find Machine'}
                </button>
            </div>

            {/* 2. Machine Details Card (Only shows if found) */}
            {machine && (
                <div style={{ background: '#e0f2fe', padding: '15px', borderRadius: '8px', marginBottom: '20px' }}>
                    <h4 style={{ margin: '0 0 10px 0' }}>✅ Machine Verified</h4>
                    <p><strong>Name:</strong> {machine.MachineName}</p>
                    <p><strong>Model:</strong> {machine.Model}</p>
                    <p><strong>Location:</strong> {machine.PlantLocation} - {machine.Dept}</p>
                </div>
            )}

            {/* 3. The Form (Only enabled if machine is found) */}
            <form onSubmit={handleSubmit} style={{ opacity: machine ? 1 : 0.5, pointerEvents: machine ? 'all' : 'none' }}>
                <div className="form-group">
                    <label>Breakdown Type</label>
                    <select 
                        value={formData.breakdownType} 
                        onChange={(e) => setFormData({...formData, breakdownType: e.target.value})}
                        required
                    >
                        <option value="">Select Type</option>
                        {types.map((t, i) => <option key={i} value={t}>{t}</option>)}
                    </select>
                </div>

                <div className="form-group">
                    <label>Description</label>
                    <textarea 
                        rows="3"
                        value={formData.description} 
                        onChange={(e) => setFormData({...formData, description: e.target.value})}
                        required
                    ></textarea>
                </div>

                <div className="form-group">
                    <label>Photo (Optional)</label>
                    <input type="file" onChange={(e) => setFormData({...formData, image: e.target.files[0]})} />
                </div>

                <button type="submit" className="btn-danger" style={{ width: '100%', marginTop: '10px' }}>
                    Raise Ticket
                </button>
            </form>
        </div>
    );
};

export default RaiseBreakdown;