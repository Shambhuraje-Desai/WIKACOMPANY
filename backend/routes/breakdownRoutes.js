const express = require('express');
const router = express.Router();
const breakdownController = require('../controllers/breakdownController');
const multer = require('multer');

// Configure Multer for Image Uploads (Memory Storage)
const storage = multer.memoryStorage();
const upload = multer({ limits: { fileSize: 5 * 1024 * 1024 } }); // 5MB limit

// --- ROUTES ---

// 1. Search Machine by FA Number
router.get('/machine/:faNumber', breakdownController.getMachineByFA);

// 2. Create Ticket (With optional image upload)
router.post('/tickets', upload.single('breakdownImage'), breakdownController.createTicket);

// 3. Get All Tickets (Dashboard)
router.get('/tickets', breakdownController.getAllTickets);

// 4. Get Breakdown Types (Dropdown)
router.get('/types', breakdownController.getBreakdownTypes);

// 5. Assign Ticket (Planner)
router.post('/assign', breakdownController.assignTicket);

// 6. Update Status (Technician)
router.post('/update-status', breakdownController.updateStatus);

// --- MACHINE MASTER ROUTES ---
router.get('/machines', breakdownController.getAllMachines);
router.post('/machines', breakdownController.addMachine);
router.delete('/machines/:id', breakdownController.deleteMachine);

router.get('/technicians', breakdownController.getTechnicians);

module.exports = router;