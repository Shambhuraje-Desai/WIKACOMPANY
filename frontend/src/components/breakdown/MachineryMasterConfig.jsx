import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../../config'; 
import { useNotification } from '../../context/NotificationContext';

const MachineryMasterConfig = () => {
    const { notify } = useNotification();
    const [machines, setMachines] = useState([]);
    const [loading, setLoading] = useState(false);
    const [isFormVisible, setIsFormVisible] = useState(false);
    
    // 🟢 1. GET USER LOCATION
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const userLocation = user.PlantLocation || 'Pune'; // Default to Pune if missing

    // Initial State
    const initialForm = {
        MachineName: '', FANo: '', AssetNumber: '', SrNo: '',
        Model: '', Manufacturer: '', Description: '',
        
        // 🟢 2. AUTO-SET LOCATION
        PlantLocation: userLocation, 
        
        Dept: '', Subdept: '', WorkCentreT: '', WorkCenter: '', CostCentre: '',
        Area: '', MaintDept: '',
        ConnectedLoad: '', VoltageRating: '', PowerSource: '', PowerSourceInvNo: '', ConnectedTo: '',
        Cable: '', CableSizeRequired: '', CableActualInstalled: '', CableLength: '', SwitchNo: '',
        PONumber: '', POLineNumber: '', Supplier: '', ReceivedOn: '', GRNNumber: '',
        InstallationDate: '', WarranteeEndDate: '', InstallationAgency: '', 
        InstallationPerson: '', InstallationContact: '', StartupDate: '',
        WorkingStatus: '1', WorkingRemark: 'OK', Class: 'A',
        ListedinPm: false, ListedInDownTime: true,
        Unit: '', GroupType: 'Machinery', WorkingShift: ''
    };

    const [formData, setFormData] = useState(initialForm);

    useEffect(() => {
        loadMachines();
    }, []);

    const loadMachines = async () => {
        setLoading(true);
        try {
            // Note: In a real app, you might want to filter GET /machines by location too
            const res = await axios.get(`${API_BASE_URL}/breakdown/machines`); 
            setMachines(res.data);
        } catch (err) {
            console.error(err);
            notify("Failed to load machines", "error");
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    const handleAdd = async (e) => {
        e.preventDefault();
        const cleanData = {};
        Object.keys(formData).forEach(key => {
            cleanData[key] = formData[key] === '' ? null : formData[key];
        });

        try {
            await axios.post(`${API_BASE_URL}/breakdown/machines`, cleanData);
            notify("Machine Added Successfully", "success");
            setFormData(initialForm); 
            setIsFormVisible(false);
            loadMachines();
        } catch (err) {
            console.error(err);
            notify("Failed to add machine.", "error");
        }
    };

    const handleDelete = async (id) => {
        if(!window.confirm("Are you sure? This cannot be undone.")) return;
        try {
            await axios.delete(`${API_BASE_URL}/breakdown/machines/${id}`);
            notify("Machine Deleted", "success");
            loadMachines();
        } catch (err) {
            notify("Delete Failed", "error");
        }
    };

    return (
        <div className="dashboard-container">
            <style>{`
                .form-section { background: white; padding: 20px; border-radius: 8px; margin-bottom: 20px; box-shadow: 0 2px 5px rgba(0,0,0,0.05); }
                .section-title { font-size: 1.1rem; color: #334155; border-bottom: 2px solid #e2e8f0; padding-bottom: 8px; margin-bottom: 15px; font-weight: 600; }
                .input-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 15px; margin-bottom: 20px; }
                .form-group label { display: block; font-size: 0.85rem; color: #64748b; margin-bottom: 5px; font-weight: 500; }
                .form-control { width: 100%; padding: 8px 10px; border: 1px solid #cbd5e1; border-radius: 4px; font-size: 0.9rem; transition: border 0.2s; box-sizing: border-box; }
                .form-control:focus { border-color: #f97316; outline: none; }
                .form-control:disabled { background: #f1f5f9; color: #94a3b8; cursor: not-allowed; } /* Locked Style */
                
                .table-wrapper { overflow-x: auto; background: white; border-radius: 8px; padding: 15px; box-shadow: 0 2px 5px rgba(0,0,0,0.05); }
                .machine-table { width: 100%; border-collapse: collapse; min-width: 800px; }
                .machine-table th { background: #f8fafc; color: #475569; font-weight: 600; padding: 12px; text-align: left; border-bottom: 2px solid #e2e8f0; font-size: 0.9rem; }
                .machine-table td { padding: 12px; border-bottom: 1px solid #f1f5f9; color: #334155; font-size: 0.9rem; }
                
                @media (max-width: 768px) {
                    .input-grid { grid-template-columns: 1fr; } 
                }
            `}</style>

            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px'}}>
                <h2 style={{margin:0}}>⚙️Machinery</h2>
                <button 
                    onClick={() => setIsFormVisible(!isFormVisible)} 
                    className="btn-primary"
                    style={{ background: isFormVisible ? '#64748b' : '#f97316', border:'none', color:'white', padding:'10px 20px', borderRadius:'6px', fontWeight:'600', cursor:'pointer' }}
                >
                    {isFormVisible ? 'Close Form' : '➕ Add'}
                </button>
            </div>

            {isFormVisible && (
                <form onSubmit={handleAdd} className="form-section">
                    
                    {/* SECTION 1: IDENTITY */}
                    <div className="section-title">1. Basic Identification</div>
                    <div className="input-grid">
                        <InputGroup label="Machine Name *" name="MachineName" val={formData.MachineName} onChange={handleChange} required />
                        <InputGroup label="FA Number *" name="FANo" val={formData.FANo} onChange={handleChange} required placeholder="FA/..." />
                        <InputGroup label="Asset Number *" name="AssetNumber" val={formData.AssetNumber} onChange={handleChange} required />
                        <InputGroup label="Model" name="Model" val={formData.Model} onChange={handleChange} />
                    </div>

                    {/* SECTION 2: LOCATION (LOCKED) */}
                    <div className="section-title">2. Location & Department</div>
                    <div className="input-grid">
                        
                        {/* 🟢 LOCKED LOCATION INPUT */}
                        <div className="form-group">
                            <label>Plant Location 🔒</label>
                            <input 
                                type="text" 
                                className="form-control" 
                                value={formData.PlantLocation} 
                                disabled={true} // Read Only
                            />
                        </div>

                        <InputGroup label="Department *" name="Dept" val={formData.Dept} onChange={handleChange} required />
                        <InputGroup label="Area / Building" name="Area" val={formData.Area} onChange={handleChange} />
                    </div>

                    {/* BUTTONS */}
                    <div style={{ display: 'flex', gap: '15px', marginTop: '20px' }}>
                        <button type="submit" style={{ background:'#16a34a', color:'white', border:'none', padding:'10px 25px', borderRadius:'6px', cursor:'pointer', fontWeight:'bold' }}>💾 Save Machine</button>
                    </div>
                </form>
            )}

            <div className="table-wrapper">
                {loading ? <p style={{textAlign:'center', padding: '20px'}}>Loading data...</p> : (
                    <table className="machine-table">
                        <thead>
                            <tr>
                                <th>FA No</th>
                                <th>Machine Name</th>
                                <th>Model</th>
                                <th>Location</th>
                                <th>Dept</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {machines.map(m => (
                                <tr key={m.MachineID}>
                                    <td><strong>{m.FANo}</strong></td>
                                    <td>{m.MachineName}</td>
                                    <td>{m.Model || '-'}</td>
                                    <td>{m.PlantLocation}</td>
                                    <td>{m.Dept}</td>
                                    <td>
                                        <button 
                                            onClick={() => handleDelete(m.MachineID)} 
                                            style={{ color: '#ef4444', background: '#fee2e2', border: 'none', padding: '5px 10px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
                                        >
                                            Delete
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
};

const InputGroup = ({ label, name, val, onChange, type = "text", required = false, placeholder = "" }) => (
    <div className="form-group">
        <label>{label}</label>
        <input 
            type={type} 
            className="form-control" 
            name={name} 
            value={val} 
            onChange={onChange} 
            required={required}
            placeholder={placeholder}
        />
    </div>
);

export default MachineryMasterConfig;