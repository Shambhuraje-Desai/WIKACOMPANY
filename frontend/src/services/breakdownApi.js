import axios from 'axios';
import { API_BASE_URL } from '../config';

const BREAKDOWN_URL = `${API_BASE_URL}/breakdown`;

const getAuthHeaders = () => {
    const token = localStorage.getItem('token');
    return token ? { Authorization: `Bearer ${token}` } : {};
};

export const breakdownApi = {
    // 1. Search Machine by FA Number
    // 1. Search Machine by FA Number
    getMachineByFA: async (faNumber) => {
        // 🔴 OLD: const res = await axios.get(`${BREAKDOWN_URL}/machine/${faNumber}`, ...
        
        // 🟢 FIX: Encode the FA Number to handle slashes like "FA/001184"
        const safeFA = encodeURIComponent(faNumber);
        
        const res = await axios.get(`${BREAKDOWN_URL}/machine/${safeFA}`, {
            headers: getAuthHeaders()
        });
        return res.data;
    },

    

    // 2. Create Ticket
    createTicket: async (formData) => {
        const res = await axios.post(`${BREAKDOWN_URL}/tickets`, formData, {
            headers: { ...getAuthHeaders(), 'Content-Type': 'multipart/form-data' }
        });
        return res.data;
    },

    // 3. Get All Tickets (Filtered by Role/Location in Backend)
    getAllTickets: async (params) => { // params: { location, role, userId }
        const res = await axios.get(`${BREAKDOWN_URL}/tickets`, {
            params,
            headers: getAuthHeaders()
        });
        return res.data;
    },

    // 4. Assign Ticket
    assignTicket: async (data) => {
        const res = await axios.post(`${BREAKDOWN_URL}/assign`, data, {
            headers: getAuthHeaders()
        });
        return res.data;
    },

    // 5. Update Status
    updateStatus: async (data) => {
        const res = await axios.post(`${BREAKDOWN_URL}/update-status`, data, {
            headers: getAuthHeaders()
        });
        return res.data;
    },

    // 6. Get Breakdown Types
    getTypes: async () => {
        const res = await axios.get(`${BREAKDOWN_URL}/types`, {
            headers: getAuthHeaders()
        });
        return res.data;
    },

    // ... existing functions ...

    // 7. Get Technicians List
    getTechnicians: async () => {
        const res = await axios.get(`${BREAKDOWN_URL}/technicians`, {
            headers: getAuthHeaders()
        });
        return res.data;
    }
};

