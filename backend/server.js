const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const exercisePlan = require('../src/shared/exercisePlan.json');

const app = express();
app.use(cors());
app.use(express.json());

// Default XAMPP MySQL Configuration
const dbConfig = {
    host: 'localhost',
    user: 'root', 
    password: '', 
    database: 'physioai'
};

let dbPool;

// Self-Migrating Database Hook
async function initDB() {
    try {
        console.log("Attempting to connect to XAMPP MySQL on localhost...");
        
        // Connect to purely local MySQL server first without specifying DB
        const connection = await mysql.createConnection({ 
            host: 'localhost', 
            user: 'root', 
            password: '' 
        });
        
        // Auto-create database if the user hasn't made one yet
        await connection.query(`CREATE DATABASE IF NOT EXISTS physioai;`);
        await connection.end();

        // Establish the persistent pool
        dbPool = mysql.createPool(dbConfig);
        
        // Auto-create the users table scheme
        await dbPool.query(`
            CREATE TABLE IF NOT EXISTS users (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(100) NOT NULL,
                email VARCHAR(100) UNIQUE NOT NULL,
                phone VARCHAR(20),
                password VARCHAR(255) NOT NULL,
                role ENUM('patient', 'doctor') NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Auto-create therapy and analytics tables
        await dbPool.query(`
            CREATE TABLE IF NOT EXISTS exercises (
                id INT AUTO_INCREMENT PRIMARY KEY,
                patient_id INT NOT NULL,
                name VARCHAR(255) NOT NULL,
                reps VARCHAR(50),
                duration VARCHAR(50),
                status ENUM('pending', 'completed') DEFAULT 'pending',
                FOREIGN KEY(patient_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);

        await dbPool.query(`
            CREATE TABLE IF NOT EXISTS health_logs (
                id INT AUTO_INCREMENT PRIMARY KEY,
                patient_id INT NOT NULL,
                pain_score INT DEFAULT 2,
                compliance_score INT DEFAULT 100,
                logged_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(patient_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);

        // Safely auto-migrate existing tables with new dynamic logging columns
        try { await dbPool.query("ALTER TABLE health_logs ADD COLUMN fatigue_score INT DEFAULT 2"); } catch(e) {}
        try { await dbPool.query("ALTER TABLE health_logs ADD COLUMN swelling VARCHAR(50) DEFAULT 'none'"); } catch(e) {}
        try { await dbPool.query("ALTER TABLE health_logs ADD COLUMN notes TEXT"); } catch(e) {}

        console.log("✅ MySQL Database 'physioai' and ALL related schema tables are ready!");
    } catch (err) {
        console.error("❌ Database Connection Failed! Is XAMPP Apache & MySQL running?");
        console.error(err.message);
    }
}

// Start database sequence
initDB();

// ------- API ROUTES -------

// 1. Post Route: Register
app.post('/api/auth/register', async (req, res) => {
    try {
        const { name, email, phone, password, role } = req.body;
        
        // Check if user exists
        const [existing] = await dbPool.query('SELECT * FROM users WHERE email = ?', [email]);
        if (existing.length > 0) {
            return res.status(400).json({ error: 'This email is already registered.' });
        }

        // Encrypt password securely for database storage
        const hashedPassword = await bcrypt.hash(password, 10);

        // Insert new user
        const [insertResult] = await dbPool.query(
            'INSERT INTO users (name, email, phone, password, role) VALUES (?, ?, ?, ?, ?)',
            [name, email, phone, hashedPassword, role]
        );
        const newUserId = insertResult.insertId;

        // Auto-Seed Data for Patient Accounts
        if (role === 'patient') {
            const patientExercises = exercisePlan.map(exercise => [
                newUserId,
                exercise.name,
                `${exercise.sets} sets of ${exercise.reps}`,
                '5 min'
            ]);
            await dbPool.query('INSERT INTO exercises (patient_id, name, reps, duration) VALUES ?', [patientExercises]);
            
            await dbPool.query(`INSERT INTO health_logs (patient_id, pain_score, compliance_score) VALUES (?, 4, 85)`, [newUserId]);
        }

        res.status(201).json({ 
            message: 'User registered securely!',
            user: { id: newUserId, name, email, role }
        });
    } catch (err) {
        console.error("Registration Error:", err);
        res.status(500).json({ error: 'Server error during registration process.' });
    }
});

// 2. Post Route: Login
app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        const [users] = await dbPool.query('SELECT * FROM users WHERE email = ?', [email]);
        if (users.length === 0) {
            return res.status(401).json({ error: 'Invalid email or password.' });
        }

        const user = users[0];
        
        // Use bcrypt to check logic
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ error: 'Invalid email or password.' });
        }

        res.status(200).json({ 
            message: 'Login successful!', 
            user: { id: user.id, name: user.name, email: user.email, role: user.role } 
        });
    } catch (err) {
        console.error("Login Error:", err);
        res.status(500).json({ error: 'Server error during login algorithm.' });
    }
});

const PORT = 5000;

// 3. GET Route: Dynamic Patient Dashboard Data
app.get('/api/dashboard/patient/:id', async (req, res) => {
    try {
        const patientId = req.params.id;

        // Fetch User Info
        const [users] = await dbPool.query('SELECT name, email, phone FROM users WHERE id = ? AND role = "patient"', [patientId]);
        if (users.length === 0) return res.status(404).json({ error: "Patient not found." });

        // Fetch Exercises
        let [exercises] = await dbPool.query('SELECT id, name, reps, duration, status FROM exercises WHERE patient_id = ?', [patientId]);
        
        // Auto-heal legacy accounts that have 0 exercises
        if (exercises.length === 0) {
            const patientExercises = exercisePlan.map(exercise => [
                patientId,
                exercise.name,
                `${exercise.sets} sets of ${exercise.reps}`,
                '5 min'
            ]);
            await dbPool.query('INSERT INTO exercises (patient_id, name, reps, duration) VALUES ?', [patientExercises]);
            [exercises] = await dbPool.query('SELECT id, name, reps, duration, status FROM exercises WHERE patient_id = ?', [patientId]);
        }

        // Fetch Analytics (Latest Health Log)
        const [logs] = await dbPool.query('SELECT pain_score, compliance_score, fatigue_score, swelling, notes FROM health_logs WHERE patient_id = ? ORDER BY logged_at DESC LIMIT 1', [patientId]);
        
        // Fetch History for Progress Charts
        const [historical_logs] = await dbPool.query('SELECT pain_score, compliance_score, fatigue_score, swelling, DATE_FORMAT(logged_at, "%b %d") as date FROM health_logs WHERE patient_id = ? ORDER BY logged_at DESC LIMIT 7', [patientId]);
        
        const analytics = logs.length > 0 ? logs[0] : { pain_score: 0, compliance_score: 0, fatigue_score: 2, swelling: 'none', notes: '' };

        res.json({
            profile: users[0],
            plan: {
                title: "Personalized Protocol",
                focus: "Stamina & ROM",
                total_duration: "12 minutes"
            },
            analytics,
            exercises,
            history: historical_logs
        });
    } catch (err) {
        console.error("Dashboard Fetch Error:", err);
        res.status(500).json({ error: "Server error retrieving dashboard API stream." });
    }
});

// 4. GET Route: Dynamic Doctor Dashboard Data
app.get('/api/dashboard/doctor/:id', async (req, res) => {
    try {
        const doctorId = req.params.id;

        const [doctors] = await dbPool.query('SELECT name FROM users WHERE id = ? AND role = "doctor"', [doctorId]);
        if (doctors.length === 0) return res.status(404).json({ error: "Doctor not found." });

        // Grab ALL registered patients and compute their true SQL behavioral health metrics
        const [patients] = await dbPool.query(`
            SELECT u.id, u.name, u.email, 
                   COALESCE((SELECT ROUND(SUM(CASE WHEN e.status = 'completed' THEN 1 ELSE 0 END) / COUNT(e.id) * 100) FROM exercises e WHERE e.patient_id = u.id), 0) as compliance,
                   COALESCE((SELECT pain_score FROM health_logs h WHERE h.patient_id = u.id ORDER BY logged_at DESC LIMIT 1), 0) as pain,
                   COALESCE((SELECT DATE_FORMAT(logged_at, '%b %d, %Y') FROM health_logs h WHERE h.patient_id = u.id ORDER BY logged_at DESC LIMIT 1), 'Never') as last_session
            FROM users u
            WHERE u.role = 'patient'
            ORDER BY u.created_at DESC
        `);

        const [topExercises] = await dbPool.query(`
            SELECT name,
                   COUNT(*) AS assigned,
                   ROUND(AVG(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) * 100) AS completed_rate
            FROM exercises
            GROUP BY name
            ORDER BY assigned DESC
            LIMIT 5
        `);

        const [exerciseTotals] = await dbPool.query(`
            SELECT
              SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_exercises,
              SUM(CASE WHEN status != 'completed' THEN 1 ELSE 0 END) AS pending_exercises
            FROM exercises
        `);

        res.json({
            profile: doctors[0],
            stats: {
                total_patients: patients.length,
                active_sessions: patients.filter(p => p.last_session !== 'Never').length,
                attention_needed: patients.filter(p => p.compliance < 80 || p.pain >= 6).length,
                top_exercises: topExercises,
                completed_exercises: exerciseTotals[0]?.completed_exercises || 0,
                pending_exercises: exerciseTotals[0]?.pending_exercises || 0,
            },
            recent_patients: patients.map(p => ({
                id: p.id,
                name: p.name,
                condition: 'General Rehabilitation',
                compliance: p.compliance === 0 ? 'N/A' : p.compliance + '%',
                last: p.last_session,
                status: (p.compliance > 0 && p.compliance < 80) || p.pain >= 6 ? 'Attention' : 'Good'
            }))
        });
    } catch (err) {
        console.error("Doctor Dashboard Fetch Error:", err);
        res.status(500).json({ error: "Server error retrieving doctor API stream." });
    }
});

// 5. POST Route: Submit Daily Health Log
app.post('/api/health-log', async (req, res) => {
    try {
        const { patient_id, pain_score, fatigue, swelling, notes, compliance_score } = req.body;
        
        await dbPool.query(
            'INSERT INTO health_logs (patient_id, pain_score, fatigue_score, swelling, notes, compliance_score) VALUES (?, ?, ?, ?, ?, ?)',
            [patient_id, pain_score, fatigue, swelling, notes, compliance_score]
        );
        res.status(201).json({ message: 'Health log saved successfully!' });
    } catch (err) {
        console.error("Health Log Error:", err);
        res.status(500).json({ error: "Server error saving health log." });
    }
});

// 6. POST Route: Add Exercise
app.post('/api/exercises', async (req, res) => {
    try {
        const { patient_id, name, reps, duration } = req.body;
        const [result] = await dbPool.query(
            'INSERT INTO exercises (patient_id, name, reps, duration) VALUES (?, ?, ?, ?)',
            [patient_id, name, reps, duration]
        );
        res.status(201).json({ message: 'Exercise added successfully!', id: result.insertId });
    } catch (err) {
        console.error("Add Exercise Error:", err);
        res.status(500).json({ error: 'Server error adding exercise.' });
    }
});

// 6. PUT Route: Mark Exercise as Completed
app.put('/api/exercises/:id/complete', async (req, res) => {
    try {
        await dbPool.query('UPDATE exercises SET status = "completed" WHERE id = ?', [req.params.id]);
        res.json({ message: 'Exercise marked successfully!' });
    } catch (err) {
        res.status(500).json({ error: "Server error completing exercise." });
    }
});

app.listen(PORT, () => {
    console.log(`✅ Backend API Server running dynamically on http://localhost:${PORT}`);
});
