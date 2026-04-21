import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'crescent-secret-key-123';

// Initialize Database
const db = new Database('university.db');
db.pragma('journal_mode = WAL');

// Create Tables
db.exec(`
  CREATE TABLE IF NOT EXISTS students (
    matric_no TEXT PRIMARY KEY,
    full_name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    department TEXT NOT NULL,
    level INTEGER NOT NULL,
    email TEXT UNIQUE NOT NULL
  );

  CREATE TABLE IF NOT EXISTS courses (
    course_code TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    units INTEGER NOT NULL,
    department TEXT NOT NULL DEFAULT 'General',
    level INTEGER NOT NULL DEFAULT 100,
    semester_id INTEGER NOT NULL DEFAULT 1,
    FOREIGN KEY (semester_id) REFERENCES semesters(id)
  );

  CREATE TABLE IF NOT EXISTS semesters (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL
  );
`);

// Migration for existing students table
try {
  db.prepare('ALTER TABLE students ADD COLUMN email TEXT UNIQUE').run();
} catch (e) {}

// Migration for existing courses table
try {
  db.prepare('ALTER TABLE courses ADD COLUMN department TEXT NOT NULL DEFAULT "General"').run();
} catch (e) {}
try {
  db.prepare('ALTER TABLE courses ADD COLUMN level INTEGER NOT NULL DEFAULT 100').run();
} catch (e) {}
try {
  db.prepare('ALTER TABLE courses ADD COLUMN semester_id INTEGER NOT NULL DEFAULT 1').run();
} catch (e) {}

db.exec(`
  CREATE TABLE IF NOT EXISTS results (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    matric_no TEXT NOT NULL,
    course_code TEXT NOT NULL,
    semester_id INTEGER NOT NULL,
    score REAL NOT NULL,
    grade TEXT NOT NULL,
    grade_point REAL NOT NULL,
    FOREIGN KEY (matric_no) REFERENCES students(matric_no),
    FOREIGN KEY (course_code) REFERENCES courses(course_code),
    FOREIGN KEY (semester_id) REFERENCES semesters(id)
  );

  CREATE TABLE IF NOT EXISTS transcript_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    matric_no TEXT NOT NULL,
    request_date TEXT NOT NULL,
    destination TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Pending',
    processed_by TEXT,
    FOREIGN KEY (matric_no) REFERENCES students(matric_no)
  );

  CREATE TABLE IF NOT EXISTS admins (
    username TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'Records Officer'
  );

  CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    action TEXT NOT NULL,
    timestamp TEXT NOT NULL
  );
`);

// Seed Data
const seedData = () => {
  const studentCount = (db.prepare('SELECT count(*) as count FROM students').get() as { count: number }).count;
  if (studentCount === 0) {
    const hash = bcrypt.hashSync('student123', 10);
    db.prepare('INSERT INTO students (matric_no, full_name, password_hash, department, level, email) VALUES (?, ?, ?, ?, ?, ?)')
      .run('CU/CS/2020/001', 'Usman Mubarak', hash, 'Computer Science', 400, 'usman@example.com');
  }

  const adminCount = (db.prepare('SELECT count(*) as count FROM admins').get() as { count: number }).count;
  if (adminCount === 0) {
    const adminHash = bcrypt.hashSync('admin123', 10);
    db.prepare('INSERT INTO admins (username, name, password_hash, role) VALUES (?, ?, ?, ?)')
      .run('admin', 'Head of Records', adminHash, 'System Administrator');
  }

  const semesterCount = (db.prepare('SELECT count(*) as count FROM semesters').get() as { count: number }).count;
  if (semesterCount === 0) {
    db.prepare('INSERT INTO semesters (name) VALUES (?)').run('2023/2024 Harmattan');
    db.prepare('INSERT INTO semesters (name) VALUES (?)').run('2023/2024 Rain');
  }

  const courseCount = (db.prepare('SELECT count(*) as count FROM courses').get() as { count: number }).count;
  if (courseCount === 0) {
    db.prepare('INSERT INTO courses (course_code, title, units, department, level, semester_id) VALUES (?, ?, ?, ?, ?, ?)')
      .run('CSC 401', 'Software Engineering', 3, 'Computer Science', 400, 1);
    db.prepare('INSERT INTO courses (course_code, title, units, department, level, semester_id) VALUES (?, ?, ?, ?, ?, ?)')
      .run('CSC 403', 'Database Management Systems', 3, 'Computer Science', 400, 1);
    db.prepare('INSERT INTO courses (course_code, title, units, department, level, semester_id) VALUES (?, ?, ?, ?, ?, ?)')
      .run('CSC 405', 'Computer Architecture', 3, 'Computer Science', 400, 1);
  }
};

seedData();

// SSE Clients
let clients: express.Response[] = [];

async function startServer() {
  const app = express();
  app.use(express.json());
  app.use(cookieParser());

  // SSE Endpoint
  app.get('/api/events', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    clients.push(res);
    req.on('close', () => {
      clients = clients.filter(c => c !== res);
    });
  });

  const notifyClients = (data: any) => {
    clients.forEach(c => c.write(`data: ${JSON.stringify(data)}\n\n`));
  };

  // Auth Helper
  const authenticateToken = (req: any, res: any, next: any) => {
    const token = req.cookies.token;
    if (!token) return res.status(401).json({ message: 'Unauthorized' });
    jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
      if (err) return res.status(403).json({ message: 'Forbidden' });
      req.user = user;
      next();
    });
  };

  // API Routes
  app.post('/api/auth/login', (req, res) => {
    const { identifier, password, role } = req.body;
    
    if (role === 'admin') {
      const admin = db.prepare('SELECT * FROM admins WHERE username = ?').get(identifier) as any;
      if (admin && bcrypt.compareSync(password, admin.password_hash)) {
        const token = jwt.sign({ id: admin.username, role: 'admin', name: admin.name }, JWT_SECRET);
        res.cookie('token', token, { httpOnly: true });
        return res.json({ id: admin.username, role: 'admin', name: admin.name });
      }
    } else {
      const student = db.prepare('SELECT * FROM students WHERE matric_no = ?').get(identifier) as any;
      if (student && bcrypt.compareSync(password, student.password_hash)) {
        const token = jwt.sign({ id: student.matric_no, role: 'student', name: student.full_name }, JWT_SECRET);
        res.cookie('token', token, { httpOnly: true });
        return res.json({ id: student.matric_no, role: 'student', name: student.full_name, dept: student.department });
      }
    }
    res.status(401).json({ message: 'Invalid credentials' });
  });

  app.post('/api/auth/logout', (req, res) => {
    res.clearCookie('token');
    res.json({ message: 'Logged out' });
  });

  app.get('/api/me', authenticateToken, (req: any, res) => {
    res.json(req.user);
  });

  app.post('/api/auth/change-password', authenticateToken, (req: any, res) => {
    const { currentPassword, newPassword } = req.body;
    const table = req.user.role === 'admin' ? 'admins' : 'students';
    const idField = req.user.role === 'admin' ? 'username' : 'matric_no';

    const user = db.prepare(`SELECT * FROM ${table} WHERE ${idField} = ?`).get(req.user.id) as any;
    if (user && bcrypt.compareSync(currentPassword, user.password_hash)) {
      const newHash = bcrypt.hashSync(newPassword, 10);
      db.prepare(`UPDATE ${table} SET password_hash = ? WHERE ${idField} = ?`).run(newHash, req.user.id);
      return res.json({ message: 'Password updated successfully' });
    }
    res.status(400).json({ message: 'Invalid current password' });
  });

  // Student Routes
  app.get('/api/student/results', authenticateToken, (req: any, res) => {
    const results = db.prepare(`
      SELECT r.*, c.title, c.units, s.name as semester_name
      FROM results r
      JOIN courses c ON r.course_code = c.course_code
      JOIN semesters s ON r.semester_id = s.id
      WHERE r.matric_no = ?
    `).all(req.user.id);
    res.json(results);
  });

  app.get('/api/student/transcript-requests', authenticateToken, (req: any, res) => {
    const requests = db.prepare('SELECT * FROM transcript_requests WHERE matric_no = ? ORDER BY request_date DESC')
      .all(req.user.id);
    res.json(requests);
  });

  app.post('/api/student/transcript-request', authenticateToken, (req: any, res) => {
    const { destination } = req.body;
    const date = new Date().toISOString();
    db.prepare('INSERT INTO transcript_requests (matric_no, request_date, destination, status) VALUES (?, ?, ?, ?)')
      .run(req.user.id, date, destination, 'Pending');
    
    notifyClients({ type: 'NEW_REQUEST', message: 'A new transcript request was submitted.' });
    res.json({ message: 'Request submitted successfully' });
  });

  // Admin Routes
  app.get('/api/admin/dashboard-stats', authenticateToken, (req: any, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
    const students = (db.prepare('SELECT count(*) as count FROM students').get() as any).count;
    const results = (db.prepare('SELECT count(*) as count FROM results').get() as any).count;
    const pendingRequests = (db.prepare("SELECT count(*) as count FROM transcript_requests WHERE status = 'Pending'").get() as any).count;
    res.json({ students, results, pendingRequests });
  });

  app.get('/api/admin/requests', authenticateToken, (req: any, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
    const requests = db.prepare(`
      SELECT r.*, s.full_name, s.department
      FROM transcript_requests r
      JOIN students s ON r.matric_no = s.matric_no
      ORDER BY r.request_date DESC
    `).all();
    res.json(requests);
  });

  app.patch('/api/admin/requests/:id', authenticateToken, (req: any, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
    const { status } = req.body;
    db.prepare('UPDATE transcript_requests SET status = ?, processed_by = ? WHERE id = ?')
      .run(status, req.user.name, req.params.id);
    
    notifyClients({ type: 'STATUS_UPDATE', requestId: req.params.id, status });
    res.json({ message: 'Status updated' });
  });

   app.get('/api/admin/students', authenticateToken, (req: any, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
    const students = db.prepare(`
      SELECT s.matric_no, s.full_name, s.department, s.level, s.email,
        (SELECT COUNT(*) FROM results r WHERE r.matric_no = s.matric_no) as result_count
      FROM students s
    `).all();
    res.json(students);
  });

    app.post('/api/admin/students', authenticateToken, (req: any, res) => {
     if (req.user.role !== 'admin') {
       console.error('Registration forbidden for role:', req.user.role);
       return res.status(403).json({ message: 'Forbidden' });
     }
     const { matricNo, fullName, department, level, email, password } = req.body;
     console.log('Incoming registration request:', { matricNo, fullName, department, level, email, hasPassword: !!password });

     if (!matricNo || !fullName || !department || !email) {
       console.error('Registration failed: Missing fields', { matricNo, fullName, department, email });
       return res.status(400).json({ message: 'All required fields (Matric No, Name, Dept, Email) must be provided' });
     }

     const initialPassword = password || 'student123';
     const hash = bcrypt.hashSync(initialPassword, 10);
     
     try {
       const matric = matricNo.toString().toUpperCase().trim();
       const emailLower = email.toString().toLowerCase().trim();

       const info = db.prepare('INSERT INTO students (matric_no, full_name, password_hash, department, level, email) VALUES (?, ?, ?, ?, ?, ?)')
         .run(matric, fullName, hash, department, level, emailLower);
       console.log('Student registered. Rows affected:', info.changes);
       res.json({ message: 'Student registered successfully', credentials: { matricNo: matric, password: initialPassword } });
     } catch (err: any) {
       console.error('Registration Database Error:', err.message);
       if (err.message.includes('UNIQUE constraint failed: students.email')) {
         return res.status(400).json({ message: 'A student with this email address already exists.' });
       }
       if (err.message.includes('UNIQUE constraint failed: students.matric_no')) {
         return res.status(400).json({ message: 'A student with this matriculation number already exists.' });
       }
       res.status(400).json({ message: err.message });
     }
   });

  app.get('/api/admin/admins', authenticateToken, (req: any, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
    const admins = db.prepare('SELECT username, name, role FROM admins').all();
    res.json(admins);
  });

  app.post('/api/admin/admins', authenticateToken, (req: any, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
    const { username, name, role, password } = req.body;
    const hash = bcrypt.hashSync(password, 10);
    
    try {
      db.prepare('INSERT INTO admins (username, name, password_hash, role) VALUES (?, ?, ?, ?)')
        .run(username, name, hash, role);
      res.json({ message: 'Admin user added successfully' });
    } catch (err: any) {
      res.status(400).json({ message: err.message });
    }
  });

  app.patch('/api/admin/admins/:username', authenticateToken, (req: any, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
    const { name, role, password } = req.body;
    const { username } = req.params;
    
    try {
      if (password) {
        const hash = bcrypt.hashSync(password, 10);
        db.prepare('UPDATE admins SET name = ?, role = ?, password_hash = ? WHERE username = ?')
          .run(name, role, hash, username);
      } else {
        db.prepare('UPDATE admins SET name = ?, role = ? WHERE username = ?')
          .run(name, role, username);
      }
      res.json({ message: 'Admin user updated successfully' });
    } catch (err: any) {
      res.status(400).json({ message: err.message });
    }
  });

  app.delete('/api/admin/admins/:username', authenticateToken, (req: any, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
    const { username } = req.params;
    
    if (username === req.user.id) {
      return res.status(400).json({ message: 'Cannot delete your own account' });
    }

    try {
      db.prepare('DELETE FROM admins WHERE username = ?').run(username);
      res.json({ message: 'Admin user deleted successfully' });
    } catch (err: any) {
      res.status(400).json({ message: err.message });
    }
  });

  app.get('/api/admin/courses', authenticateToken, (req: any, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
    const courses = db.prepare(`
      SELECT c.*, s.name as semester_name 
      FROM courses c 
      LEFT JOIN semesters s ON c.semester_id = s.id
    `).all();
    res.json(courses);
  });

  app.post('/api/admin/courses', authenticateToken, (req: any, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
    const { courseCode, title, units, department, level, semesterId } = req.body;
    try {
      db.prepare('INSERT INTO courses (course_code, title, units, department, level, semester_id) VALUES (?, ?, ?, ?, ?, ?)')
        .run(courseCode, title, units, department, level, semesterId);
      res.json({ message: 'Course registered successfully' });
    } catch (err: any) {
      res.status(400).json({ message: err.message });
    }
  });

  app.patch('/api/admin/courses/:code', authenticateToken, (req: any, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
    const { title, units, department, level, semesterId } = req.body;
    try {
      db.prepare('UPDATE courses SET title = ?, units = ?, department = ?, level = ?, semester_id = ? WHERE course_code = ?')
        .run(title, units, department, level, semesterId, req.params.code);
      res.json({ message: 'Course updated successfully' });
    } catch (err: any) {
      res.status(400).json({ message: err.message });
    }
  });

  app.delete('/api/admin/courses/:code', authenticateToken, (req: any, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
    try {
      db.prepare('DELETE FROM courses WHERE course_code = ?').run(req.params.code);
      res.json({ message: 'Course deleted successfully' });
    } catch (err: any) {
      res.status(400).json({ message: err.message });
    }
  });

  app.get('/api/admin/semesters', authenticateToken, (req: any, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
    const semesters = db.prepare('SELECT * FROM semesters').all();
    res.json(semesters);
  });

  app.post('/api/admin/semesters', authenticateToken, (req: any, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
    const { name } = req.body;
    try {
      db.prepare('INSERT INTO semesters (name) VALUES (?)').run(name);
      res.json({ message: 'Semester added successfully' });
    } catch (err: any) {
      res.status(400).json({ message: err.message });
    }
  });

  app.get('/api/admin/transcript-preview/:matricNo', authenticateToken, (req: any, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
    const { matricNo } = req.params;
    try {
      const student = db.prepare('SELECT * FROM students WHERE matric_no = ?').get(matricNo) as any;
      if (!student) return res.status(404).json({ message: 'Student not found' });

      const results = db.prepare(`
        SELECT r.*, c.title as course_title, c.units, s.name as semester_name
        FROM results r
        JOIN courses c ON r.course_code = c.course_code
        JOIN semesters s ON r.semester_id = s.id
        WHERE r.matric_no = ?
        ORDER BY s.id ASC, c.course_code ASC
      `).all(matricNo);

      res.json({ student, results });
    } catch (err: any) {
      res.status(400).json({ message: err.message });
    }
  });

  app.get('/api/admin/students/:matricNo/results', authenticateToken, (req: any, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
    const { matricNo } = req.params;
    try {
      const results = db.prepare(`
        SELECT r.*, c.title as course_title, c.units, s.name as semester_name
        FROM results r
        JOIN courses c ON r.course_code = c.course_code
        JOIN semesters s ON r.semester_id = s.id
        WHERE r.matric_no = ?
      `).all(matricNo);
      res.json(results);
    } catch (err: any) {
      res.status(400).json({ message: err.message });
    }
  });

  app.post('/api/admin/results', authenticateToken, (req: any, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
    const { matricNo, courseCode, semesterId, score } = req.body;
    
    // Determine grade and grade point
    let grade = 'F';
    let gp = 0;
    if (score >= 70) { grade = 'A'; gp = 5; }
    else if (score >= 60) { grade = 'B'; gp = 4; }
    else if (score >= 50) { grade = 'C'; gp = 3; }
    else if (score >= 45) { grade = 'D'; gp = 2; }
    else if (score >= 40) { grade = 'E'; gp = 1; }

    try {
      db.prepare('INSERT INTO results (matric_no, course_code, semester_id, score, grade, grade_point) VALUES (?, ?, ?, ?, ?, ?)')
        .run(matricNo, courseCode, semesterId, score, grade, gp);
      res.json({ message: 'Result uploaded successfully' });
    } catch (err: any) {
      res.status(400).json({ message: err.message });
    }
  });

  // Global Error Handler
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error('Unhandled error:', err);
    res.status(500).json({ message: 'Internal Server Error', error: err.message });
  });

  // Vite Integration
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch(console.error);
