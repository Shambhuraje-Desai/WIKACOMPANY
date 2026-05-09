const { sql, poolPromise } = require('../config/db');

// 1. Search Machine by FA Number (The "Smart" Step)
exports.getMachineByFA = async (req, res) => {
    const { faNumber } = req.params;

    try {
        const pool = await poolPromise;
        const result = await pool.request()
            .input('fa', sql.NVarChar, faNumber)
            .query(`
                SELECT MachineID, MachineName, AssetNumber, FANo, PlantLocation, Dept, Model 
                FROM MachineryMaster 
                WHERE FANo = @fa
            `);

        if (result.recordset.length === 0) {
            return res.status(404).json({ message: 'Machine not found. Please check FA Number.' });
        }

        res.json(result.recordset[0]); // Return the specific machine details

    } catch (err) {
        console.error('❌ [Breakdown] Machine Search Error:', err);
        res.status(500).json({ message: 'Server error while searching machine' });
    }
};

// 2. Create Breakdown Ticket
exports.createTicket = async (req, res) => {
    try {
        const { 
            raiserId, raiserName, raiserDept, plantLocation, 
            machineId, machineName, assetNumber, 
            breakdownType, description, priority 
        } = req.body;

        const ticketNo = `BRK-${Date.now()}`; // Simple unique ID: BRK-1709...
        let imageUrl = null;
        
        // Handle Image Upload (Multer)
        if (req.file) {
            const base64Image = req.file.buffer.toString('base64');
            imageUrl = `data:${req.file.mimetype};base64,${base64Image}`;
        }

        const pool = await poolPromise;
        await pool.request()
            .input('ticketNo', sql.NVarChar, ticketNo)
            .input('raiserId', sql.NVarChar, raiserId)
            .input('raiserName', sql.NVarChar, raiserName)
            .input('raiserDept', sql.NVarChar, raiserDept)
            .input('plantLocation', sql.NVarChar, plantLocation)
            .input('machineId', sql.Int, machineId)
            .input('machineName', sql.NVarChar, machineName)
            .input('assetNumber', sql.NVarChar, assetNumber)
            .input('breakdownType', sql.NVarChar, breakdownType)
            .input('priority', sql.NVarChar, priority || 'Medium')
            .input('description', sql.NVarChar, description)
            .input('image', sql.NVarChar(sql.MAX), imageUrl) // Store Base64 string
            .query(`
                INSERT INTO BreakdownTickets 
                (TicketNo, RaiserID, RaiserName, RaiserDept, PlantLocation, MachineID, MachineName, AssetNumber, BreakdownType, Priority, Description, ImageURL, Status, CurrentStage, CreatedDate)
                VALUES 
                (@ticketNo, @raiserId, @raiserName, @raiserDept, @plantLocation, @machineId, @machineName, @assetNumber, @breakdownType, @priority, @description, @image, 'Open', 'Raised', GETDATE())
            `);

        res.json({ success: true, message: 'Breakdown Ticket Raised Successfully!', ticketNo });

    } catch (err) {
        console.error('❌ [Breakdown] Create Ticket Error:', err);
        res.status(500).json({ message: 'Failed to create breakdown ticket.' });
    }
};

// 3. Get All Tickets (For Admin, Planner, Technician Dashboard)
// 3. Get All Tickets (Updated with Debugging)
exports.getAllTickets = async (req, res) => {
    const { location, role, userId } = req.query;

    console.log(`🔍 [Breakdown] Fetching tickets. Role: ${role}, UserID: ${userId}, Location: ${location}`);

    try {
        const pool = await poolPromise;
        let query = "SELECT * FROM BreakdownTickets";
        const request = pool.request();

        // -- LOGIC: Filter based on Role --
        
        // 1. If Technician: Show only tickets assigned to THIS User ID
        if (role === 'Technician') {
            if (!userId) {
                console.log("⚠️ [Breakdown] Technician request missing UserID");
                return res.status(400).json({ message: "User ID required for Technician view" });
            }
            
            // Matches the 'AssignedTo' column in DB
            query += " WHERE AssignedTo = @userId";
            request.input('userId', sql.NVarChar, userId);
        } 
        
        // 2. If Admin/Planner: Show all tickets for their Location
        else if (location) {
            query += " WHERE PlantLocation = @location";
            request.input('location', sql.NVarChar, location);
        }

        query += " ORDER BY CreatedDate DESC"; 

        const result = await request.query(query);
        
        console.log(`✅ [Breakdown] Found ${result.recordset.length} tickets.`);
        res.json(result.recordset);

    } catch (err) {
        console.error('❌ [Breakdown] Fetch Tickets Error:', err);
        res.status(500).json({ message: 'Failed to fetch tickets' });
    }
};

// 4. Assign Ticket (Planner Action)
exports.assignTicket = async (req, res) => {
    const { ticketId, technicianId, technicianName } = req.body;

    try {
        const pool = await poolPromise;
        await pool.request()
            .input('tid', sql.Int, ticketId)
            .input('techId', sql.NVarChar, technicianId)
            .input('techName', sql.NVarChar, technicianName)
            .query(`
                UPDATE BreakdownTickets 
                SET AssignedTo = @techId, AssignedName = @techName, 
                    Status = 'Assigned', CurrentStage = 'Assigned', AssignedDate = GETDATE()
                WHERE TicketID = @tid
            `);

        res.json({ success: true, message: 'Ticket Assigned Successfully' });

    } catch (err) {
        console.error('❌ [Breakdown] Assign Error:', err);
        res.status(500).json({ message: 'Assignment Failed' });
    }
};

// 5. Update Status (Technician Action: In Progress -> Resolved)
exports.updateStatus = async (req, res) => {
    const { ticketId, status, remark } = req.body; // status: 'In Progress' or 'Resolved'

    try {
        const pool = await poolPromise;
        let query = `UPDATE BreakdownTickets SET Status = @status, CurrentStage = @status`;

        // If starting work, log Start Time
        if (status === 'In Progress') {
            query += `, WorkStartedDate = GETDATE()`;
        }
        // If resolved, log End Time and Remark
        if (status === 'Resolved') {
            query += `, ResolvedDate = GETDATE(), ResolutionRemark = @remark`;
        }

        query += ` WHERE TicketID = @tid`;

        await pool.request()
            .input('tid', sql.Int, ticketId)
            .input('status', sql.NVarChar, status)
            .input('remark', sql.NVarChar, remark || '')
            .query(query);

        res.json({ success: true, message: `Ticket Updated to ${status}` });

    } catch (err) {
        console.error('❌ [Breakdown] Update Status Error:', err);
        res.status(500).json({ message: 'Status Update Failed' });
    }
};

// 6. Get Breakdown Types (For Dropdown)
exports.getBreakdownTypes = async (req, res) => {
    try {
        const pool = await poolPromise;
        const result = await pool.request().query("SELECT TypeName FROM BreakdownTypes");
        res.json(result.recordset.map(item => item.TypeName));
    } catch (err) {
        res.status(500).json({ message: 'Failed to load types' });
    }
};

// --- MACHINERY MASTER API ---

// 7. Get All Machines
exports.getAllMachines = async (req, res) => {
    try {
        const pool = await poolPromise;
        const result = await pool.request().query("SELECT MachineID, MachineName, FANo, AssetNumber, Dept, PlantLocation FROM MachineryMaster ORDER BY MachineID DESC");
        res.json(result.recordset);
    } catch (err) { res.status(500).json({ message: 'Error fetching machines' }); }
};

// 8. Add New Machine
exports.addMachine = async (req, res) => {
    const { MachineName, FANo, AssetNumber, Model, Dept, PlantLocation } = req.body;
    try {
        const pool = await poolPromise;
        await pool.request()
            .input('name', sql.NVarChar, MachineName)
            .input('fa', sql.NVarChar, FANo)
            .input('asset', sql.NVarChar, AssetNumber)
            .input('model', sql.NVarChar, Model)
            .input('dept', sql.NVarChar, Dept)
            .input('loc', sql.NVarChar, PlantLocation)
            .query(`INSERT INTO MachineryMaster (MachineName, FANo, AssetNumber, Model, Dept, PlantLocation) VALUES (@name, @fa, @asset, @model, @dept, @loc)`);
        res.json({ success: true, message: 'Machine Added' });
    } catch (err) { res.status(500).json({ message: 'Error adding machine' }); }
};

// 9. Delete Machine
exports.deleteMachine = async (req, res) => {
    const { id } = req.params;
    try {
        const pool = await poolPromise;
        await pool.request().input('id', sql.Int, id).query("DELETE FROM MachineryMaster WHERE MachineID = @id");
        res.json({ success: true, message: 'Machine Deleted' });
    } catch (err) { res.status(500).json({ message: 'Error deleting machine' }); }
};

// ... existing imports

// 7. Get Technicians for Breakdown
exports.getTechnicians = async (req, res) => {
    try {
        const pool = await poolPromise;
        
        // 🔍 DEBUG LOG
        console.log("🔍 [Breakdown] Fetching Technicians from 'Employees' table...");

        const result = await pool.request().query(`
            SELECT DISTINCT e.GlobalID, e.FullName 
            FROM Employees e
            INNER JOIN EmployeeRoles r ON e.GlobalID = r.GlobalID
            WHERE r.RoleCode = 'TEC' AND r.DepartmentCode = 'BRK'
        `);
        
        console.log(`✅ [Breakdown] Found ${result.recordset.length} technicians.`);
        res.json(result.recordset);

    } catch (err) {
        console.error('❌ [Breakdown] SQL Error:', err.message);
        res.status(500).json({ message: 'Failed to fetch technicians' });
    }
};