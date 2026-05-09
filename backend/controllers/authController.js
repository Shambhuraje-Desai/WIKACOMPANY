const { poolPromise } = require('../config/db');
const sql = require('mssql');
const jwt = require('jsonwebtoken'); 
const bcrypt = require('bcryptjs'); // <--- IMPORTANT IMPORT

// ---------------------------------------------------------
// 1. UPDATE LOGIN FUNCTION (With Hashing Check)
// ---------------------------------------------------------
exports.login = async (req, res) => {
    // 1. EXTRACT CREDENTIALS
    const { globalId, password } = req.body;

    // --- DEBUG LOGS ---
    console.log("------------------------------------------------");
    console.log("🟢 LOGIN ATTEMPT (Global ID)");
    console.log(`🔹 Global ID: '${globalId}'`);

    // Basic Validation
    if (!globalId || !password) {
        console.log("❌ ERROR: Missing Global ID or Password");
        return res.status(400).json({ message: "Global ID and Password are required" });
    }

    try {
        const pool = await poolPromise;

        if (!pool) {
            console.error("❌ DB ERROR: Connection pool missing.");
            return res.status(500).json({ message: "Database error." });
        }

        // 2. QUERY DATABASE BY GLOBAL ID (User Profile)
        const result = await pool.request()
            .input('gid', sql.NVarChar, globalId)
            .query("SELECT * FROM Employees WHERE GlobalID = @gid");

        const user = result.recordset[0];

        // 3. CHECK IF USER EXISTS
        if (!user) {
            console.log(`❌ FAILED: User with Global ID '${globalId}' not found.`);
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        // 4. CHECK ACTIVE STATUS
        if (!user.IsActive) {
            console.log("❌ FAILED: Account is inactive.");
            return res.status(403).json({ message: 'Account Not Activated' }); 
        }

        // 5. CHECK PASSWORD
        const isMatch = await bcrypt.compare(password, user.PasswordHash);

        if (!isMatch) {
            console.log("❌ FAILED: Password mismatch.");
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        // --- NEW: FETCH ROLES TO CHECK SYSTEM ADMIN ---
        const roleResult = await pool.request()
            .input('gid', sql.NVarChar, globalId)
            .query("SELECT RoleCode, DepartmentCode FROM EmployeeRoles WHERE GlobalID = @gid");
        
        const roles = roleResult.recordset;

        // Check specifically for 'SYADM' role code
        const isSystemAdmin = roles.some(r => r.RoleCode === 'SYADM');

        console.log("✅ LOGIN SUCCESSFUL");
        console.log(`🔹 System Admin Status: ${isSystemAdmin}`);

        // 6. GENERATE TOKEN
        const token = jwt.sign(
            { 
                id: user.GlobalID,      
                role: user.DesigID,      
                location: user.PlantLocation, 
                name: user.FullName,
                isSystemAdmin: isSystemAdmin // Optional: Add to token payload if needed
            },
            process.env.JWT_SECRET || 'secretkey',
            { expiresIn: '1d' }
        );

        res.json({
            success: true, 
            data: {        
                token,
                user: {
                    id: user.GlobalID,
                    name: user.FullName,
                    role: user.DesigID,
                    location: user.PlantLocation,
                    email: user.Email,
                    deptId: user.DeptID,
                    // --- NEW FIELD FOR FRONTEND ---
                    isSystemAdmin: isSystemAdmin 
                }
            }
        });

    } catch (err) {
        console.error("❌ SERVER ERROR:", err);
        res.status(500).json({ message: "Login failed due to server error." });
    }
};

// ---------------------------------------------------------
// 2. UPDATE ACTIVATE ACCOUNT (With Hashing)
// ---------------------------------------------------------
exports.activateAccount = async (req, res) => {
    const { globalId, password } = req.body;
    
    if (!globalId || !password) {
        return res.status(400).json({ message: "Global ID and New Password are required" });
    }
    
    try {
        const pool = await poolPromise;

        // --- HASHING STEP ---
        // 1. Generate salt
        const salt = await bcrypt.genSalt(10);
        // 2. Hash the password
        const hashedPassword = await bcrypt.hash(password, salt);
        // --------------------

        await pool.request()
            .input('gid', sql.NVarChar, globalId)
            .input('pass', sql.NVarChar, hashedPassword) // Save the HASH, not the plain text
            .query('UPDATE Employees SET PasswordHash = @pass, IsActive = 1 WHERE GlobalID = @gid');

        res.json({ success: true, message: "Account Activated. Please Login." });
    } catch (err) {
        console.error("Activation Error:", err);
        res.status(500).json({ message: "Activation Failed" });
    }
};

// ---------------------------------------------------------
// 3. OTHER FUNCTIONS (No Changes Needed)
// ---------------------------------------------------------

exports.updateProfilePic = async (req, res) => {
    const { globalId, imageBase64 } = req.body;
    try {
        const pool = await poolPromise;
        await pool.request()
            .input('id', sql.VarChar, globalId)
            .input('img', sql.NVarChar(sql.MAX), imageBase64)
            .query('UPDATE Employees SET ProfileImage = @img WHERE GlobalID = @id');

        res.json({ message: 'Profile updated successfully', profileImage: imageBase64 });
    } catch (err) {
        console.error("Profile Update Error:", err);
        res.status(500).json({ message: 'Failed to update image' });
    }
};

exports.getPermissions = async (req, res) => {
    const { id } = req.params;
    try {
        const pool = await poolPromise;
        const result = await pool.request()
            .input('gid', sql.NVarChar, id)
            .query('SELECT RoleCode, DepartmentCode FROM EmployeeRoles WHERE GlobalID = @gid');
        
        res.json(result.recordset);
    } catch (err) {
        console.error("Permission Fetch Error:", err);
        res.status(500).json({ message: "Failed to fetch permissions" });
    }
};

exports.verifyUser = async (req, res) => {
    const { globalId } = req.body;
    try {
        const pool = await poolPromise;
        const result = await pool.request()
            .input('gid', sql.NVarChar, globalId)
            .query('SELECT GlobalID, FullName, Email, PlantLocation, IsActive FROM Employees WHERE GlobalID = @gid');

        if (result.recordset.length === 0) {
            return res.status(404).json({ message: "Global ID not found" });
        }
        const user = result.recordset[0];
        if (user.IsActive) {
            return res.status(400).json({ message: "Account already active. Please Login." });
        }
        res.json({ 
            Name: user.FullName, 
            Email: user.Email, 
            Location: user.PlantLocation 
        });
    } catch (err) {
        console.error("Verify Error:", err);
        res.status(500).json({ message: "Verification failed" });
    }
};