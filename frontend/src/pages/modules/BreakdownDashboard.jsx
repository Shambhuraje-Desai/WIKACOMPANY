import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

// 1. REUSE YOUR EXISTING API & UTILS
import { api } from '../../services/api';
import { hasRole } from '../../utils/roleHelper'; 

// Styles
import '../../styles/Facility.css'; 

// Sub-Components
import RaiseBreakdown from '../../components/breakdown/RaiseBreakdown';
import BreakdownPlanner from '../../components/breakdown/BreakdownPlanner';
import BreakdownTechnician from '../../components/breakdown/BreakdownTechnician';
// 🟢 CHANGED: Import the new Admin Dashboard instead of just Master Config
import BreakdownAdmin from '../../components/breakdown/BreakdownAdmin'; 

// --- ICONS ---
const BackIcon = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
);
const MenuIcon = () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>
);

const BreakdownDashboard = () => {
    const navigate = useNavigate();
    
    // Load user from LocalStorage
    const [user] = useState(() => JSON.parse(localStorage.getItem('user')));
    
    // State for Permissions & Loading
    const [roles, setRoles] = useState([]);
    const [loading, setLoading] = useState(true); 
    
    // UI State
    const [activeTab, setActiveTab] = useState('');
    const [isMenuOpen, setIsMenuOpen] = useState(false);

    // 2. FETCH PERMISSIONS ON LOAD
    useEffect(() => {
        if (!user) {
            navigate('/login');
            return;
        }
        
        const fetchPerms = async () => {
            try {
                // Fetch roles from EmployeeRoles table
                const data = await api.getPermissions(user.id || user.GlobalID); 
                setRoles(data);
                
                // 3. CHECK 'BRK' (BREAKDOWN) PERMISSIONS
                if (hasRole(data, 'BRK', 'ADM')) setActiveTab('admin');
                else if (hasRole(data, 'BRK', 'PLN')) setActiveTab('planner');
                else if (hasRole(data, 'BRK', 'TEC')) setActiveTab('technician');
                else setActiveTab('raiser'); 
                
            } catch (err) {
                console.error("Error loading permissions", err);
            } finally {
                setLoading(false); 
            }
        };
        fetchPerms();
    }, [navigate, user]);

    // 4. DEFINE ACCESS FLAGS
    const isRaiser = true; 
    const isPlanner = hasRole(roles, 'BRK', 'PLN');
    const isTechnician = hasRole(roles, 'BRK', 'TEC');
    const isAdmin = hasRole(roles, 'BRK', 'ADM');

    const handleTabClick = (tabName) => {
        setActiveTab(tabName);
        setIsMenuOpen(false); 
    };

    return (
        <div className="facility-wrapper" style={{ background: '#f4f7fa', minHeight: '100vh' }}>
            
            {/* STYLES (Orange Theme for Breakdown) */}
            <style>{`
                body, html { margin: 0; padding: 0; }
                .hamburger-trigger { display: none; }
                .facility-tab-btn { padding: 10px 20px; margin-right: 10px; border: none; background: white; color: #64748b; border-radius: 8px; cursor: pointer; fontWeight: 600; transition: all 0.2s; }
                .facility-tab-btn.active { background: #ea580c; color: white; box-shadow: 0 4px 6px rgba(234, 88, 12, 0.3); }
                @media (max-width: 768px) {
                    .hamburger-trigger { display: block !important; margin-right: 15px; background: none; border: none; color: white; cursor: pointer; }
                    .responsive-navbar { padding: 0 15px !important; height: 60px !important; }
                    .brand-title { font-size: 1.1rem !important; }
                    .desktop-tabs { display: none; } 
                }
            `}</style>

            {loading && <div style={{padding:'20px', textAlign:'center'}}>Loading Permissions...</div>}

            {/* --- NAVBAR --- */}
            <div className="responsive-navbar" style={styles.navbar}>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                    <button className="hamburger-trigger" onClick={() => setIsMenuOpen(true)}>
                        <MenuIcon />
                    </button>
                    <div style={styles.brand}>
                        <div className="brand-title" style={styles.logoPlain}>BREAKDOWN DEPT</div>
                        <div className="brand-sub" style={styles.subText}>{user?.PlantLocation || 'Maintenance'}</div>
                    </div>
                </div>
                <button onClick={() => navigate('/dashboard')} style={styles.backBtn}>
                    <span style={{ display: 'flex', alignItems: 'center' }}>
                        <BackIcon /> <span className="btn-text" style={{ marginLeft: '8px' }}>Main Menu</span>
                    </span>
                </button>
            </div>

            {/* --- MOBILE DRAWER --- */}
            <div className={`mobile-menu-overlay ${isMenuOpen ? 'open' : ''}`} onClick={() => setIsMenuOpen(false)}></div>
            <div className={`mobile-menu-drawer ${isMenuOpen ? 'open' : ''}`}>
                <div className="drawer-header" style={{background: '#c2410c'}}>
                    <h2>Breakdown</h2>
                    <button onClick={() => setIsMenuOpen(false)} style={{background:'none', border:'none', color:'white', fontSize:'1.5rem'}}>&times;</button>
                </div>
                <div className="drawer-items">
                    {isAdmin && <button className={`drawer-item ${activeTab === 'admin' ? 'active' : ''}`} onClick={() => handleTabClick('admin')}>📊 Admin Dashboard</button>}
                    {isPlanner && <button className={`drawer-item ${activeTab === 'planner' ? 'active' : ''}`} onClick={() => handleTabClick('planner')}>📅 Planner Board</button>}
                    {isTechnician && <button className={`drawer-item ${activeTab === 'technician' ? 'active' : ''}`} onClick={() => handleTabClick('technician')}>🔧 Technician Tasks</button>}
                    <button className={`drawer-item ${activeTab === 'raiser' ? 'active' : ''}`} onClick={() => handleTabClick('raiser')}>🚨 Raise Ticket</button>
                </div>
            </div>

            {/* --- CONTENT AREA --- */}
            <div className="facility-content" style={{ maxWidth: '1200px', margin: '20px auto', padding: '0 20px' }}>
                <div className="desktop-tabs" style={{ marginBottom: '20px' }}>
                    {/* 🟢 CHANGED: Updated label to Admin Dashboard */}
                    {isAdmin && <button className={`facility-tab-btn ${activeTab === 'admin' ? 'active' : ''}`} onClick={() => handleTabClick('admin')}>📊 Admin Dashboard</button>}
                    {isPlanner && <button className={`facility-tab-btn ${activeTab === 'planner' ? 'active' : ''}`} onClick={() => handleTabClick('planner')}>📅 Planner</button>}
                    {isTechnician && <button className={`facility-tab-btn ${activeTab === 'technician' ? 'active' : ''}`} onClick={() => handleTabClick('technician')}>🔧 Technician</button>}
                    <button className={`facility-tab-btn ${activeTab === 'raiser' ? 'active' : ''}`} onClick={() => handleTabClick('raiser')}>🚨 Raise Ticket</button>
                </div>

                <div className="tab-content-area">
                    {!loading && (
                        <>
                            {/* 🟢 CHANGED: Renders BreakdownAdmin (which contains the Master Config toggle) */}
                            {activeTab === 'admin' && <BreakdownAdmin />}
                            {activeTab === 'planner' && <BreakdownPlanner />}
                            {activeTab === 'technician' && <BreakdownTechnician />}
                            {activeTab === 'raiser' && <RaiseBreakdown />}
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

// Styles
const styles = {
    navbar: {
        position: 'sticky', top: 0, zIndex: 1000,
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '0 30px', height: '70px',
        background: 'linear-gradient(135deg, #c2410c 0%, #ea580c 100%)', // Orange Gradient
        color: 'white', boxShadow: '0 4px 20px rgba(0,0,0,0.3)', marginBottom: '20px'
    },
    brand: { display: 'flex', flexDirection: 'column', justifyContent: 'center' },
    logoPlain: { fontFamily: 'Poppins, sans-serif', fontWeight: '700', fontSize: '1.5rem', textTransform: 'uppercase' },
    subText: { fontSize: '0.75rem', opacity: 0.8, fontWeight: '500', letterSpacing: '2px', textTransform: 'uppercase' },
    backBtn: {
        display: 'flex', alignItems: 'center', background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)',
        color: 'white', padding: '10px 20px', borderRadius: '8px', cursor: 'pointer', backdropFilter: 'blur(5px)'
    }
};

export default BreakdownDashboard;