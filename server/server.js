const express = require("express");
const cors = require("cors");
const Database = require("better-sqlite3");
const fs = require("fs");
const path = require("path");
const multer = require("multer");
const { parse } = require("csv-parse/sync");
const bcrypt = require("bcryptjs");

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

const dbPath = path.join(__dirname, "db", "database.sqlite");
const schemaPath = path.join(__dirname, "db", "schema.sql");

const db = new Database(dbPath);
db.pragma("foreign_keys = ON");

const schema = fs.readFileSync(schemaPath, "utf8");
db.exec(schema);

const upload = multer({ dest: path.join(__dirname, "uploads") });

function seedAdmin() {
  const existing = db.prepare("SELECT * FROM users WHERE email = ?").get("admin@umbc.edu");

  if (!existing) {
    const passwordHash = bcrypt.hashSync("admin123", 10);

    db.prepare(`
      INSERT INTO users (umbc_id, first_name, last_name, email, password_hash, role)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run("ADMIN00001", "Admin", "User", "admin@umbc.edu", passwordHash, "admin");
  }
}

seedAdmin();
function findOrCreateCourse(subjectCode, subjectName, courseNumber, courseTitle) {
  let subject = db.prepare(`
    SELECT * FROM subjects
    WHERE subject_code = ?
  `).get(subjectCode);

  if (!subject) {
    const subjectResult = db.prepare(`
      INSERT INTO subjects (subject_code, subject_name)
      VALUES (?, ?)
    `).run(subjectCode, subjectName);

    subject = { subject_id: subjectResult.lastInsertRowid };
  }

  let course = db.prepare(`
    SELECT * FROM courses
    WHERE subject_id = ? AND course_number = ?
  `).get(subject.subject_id, courseNumber);

  if (!course) {
    const courseResult = db.prepare(`
      INSERT INTO courses (subject_id, course_number, course_title)
      VALUES (?, ?, ?)
    `).run(subject.subject_id, courseNumber, courseTitle);

    course = { course_id: courseResult.lastInsertRowid };
  }

  return course.course_id;
}
function getNextDateForWeekday(weekdayName) {
  const weekdays = {
    Sunday: 0,
    Monday: 1,
    Tuesday: 2,
    Wednesday: 3,
    Thursday: 4,
    Friday: 5,
    Saturday: 6,
  };

  const targetDay = weekdays[weekdayName];

  if (targetDay === undefined) {
    throw new Error("Invalid weekday.");
  }

  const today = new Date();
  const todayDay = today.getDay();

  let daysUntil = targetDay - todayDay;

  if (daysUntil < 0) {
    daysUntil += 7;
  }

  const nextDate = new Date(today);
  nextDate.setDate(today.getDate() + daysUntil);

  const year = nextDate.getFullYear();
  const month = String(nextDate.getMonth() + 1).padStart(2, "0");
  const day = String(nextDate.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function makeDateTime(date, time) {
  return `${date} ${time}:00`;
}
function findOrCreateTutor(displayName) {
  let tutor = db.prepare(`
    SELECT tutors.tutor_id
    FROM tutors
    WHERE LOWER(tutors.display_name) = LOWER(?)
    LIMIT 1
  `).get(displayName);

  if (tutor) {
    return tutor.tutor_id;
  }

  const nameParts = displayName.trim().split(" ");
  const firstName = nameParts[0] || "Tutor";
  const lastName = nameParts.slice(1).join(" ") || "User";
  const suffix = String(Date.now()).slice(-5);

  const generatedId =
    firstName.charAt(0).toUpperCase() +
    lastName.charAt(0).toUpperCase() +
    suffix;

  const generatedEmail =
    displayName.toLowerCase().replace(/\s+/g, ".") +
    "." +
    suffix +
    "@umbc.edu";

  const passwordHash = bcrypt.hashSync("password123", 10);

  const userResult = db.prepare(`
    INSERT INTO users (umbc_id, first_name, last_name, email, password_hash, role)
    VALUES (?, ?, ?, ?, ?, 'tutor')
  `).run(
    generatedId,
    firstName,
    lastName,
    generatedEmail,
    passwordHash
  );

  const tutorResult = db.prepare(`
    INSERT INTO tutors (user_id, display_name)
    VALUES (?, ?)
  `).run(userResult.lastInsertRowid, displayName);

  return tutorResult.lastInsertRowid;
}
function getNextDateForWeekday(weekdayName) {
  const weekdays = {
    Sunday: 0,
    Monday: 1,
    Tuesday: 2,
    Wednesday: 3,
    Thursday: 4,
    Friday: 5,
    Saturday: 6,
  };

  const targetDay = weekdays[weekdayName];

  if (targetDay === undefined) {
    throw new Error("Invalid weekday.");
  }

  const today = new Date();
  const todayDay = today.getDay();

  let daysUntil = targetDay - todayDay;

  if (daysUntil < 0) {
    daysUntil += 7;
  }

  const nextDate = new Date(today);
  nextDate.setDate(today.getDate() + daysUntil);

  const year = nextDate.getFullYear();
  const month = String(nextDate.getMonth() + 1).padStart(2, "0");
  const day = String(nextDate.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function makeDateTime(date, time) {
  return `${date} ${time}:00`;
}

function splitName(displayName) {
  const parts = displayName.trim().split(" ");
  return {
    firstName: parts[0] || "Tutor",
    lastName: parts.slice(1).join(" ") || "User",
  };
}

function generateTutorHiddenFields(displayName) {
  const { firstName, lastName } = splitName(displayName);
  const suffix = String(Date.now()).slice(-5);

  const generatedId =
    firstName.charAt(0).toUpperCase() +
    lastName.charAt(0).toUpperCase() +
    suffix;

  const generatedEmail =
    displayName.toLowerCase().replace(/\s+/g, ".") +
    "." +
    suffix +
    "@umbc.edu";

  return {
    firstName,
    lastName,
    generatedId,
    generatedEmail,
  };
}
app.post("/api/admin/login", (req, res) => {
  const { email, password } = req.body;

  const user = db.prepare(`
    SELECT * FROM users
    WHERE email = ? AND role IN ('admin', 'supervisor') AND is_active = 1
  `).get(email);

  if (!user) {
    return res.status(401).json({ message: "Invalid admin login." });
  }

  const validPassword = bcrypt.compareSync(password, user.password_hash);

  if (!validPassword) {
    return res.status(401).json({ message: "Invalid admin login." });
  }

  db.prepare(`
    INSERT INTO login_events (user_id, success_flag)
    VALUES (?, 1)
  `).run(user.user_id);

  res.json({
    message: "Login successful.",
    user: {
      user_id: user.user_id,
      email: user.email,
      role: user.role,
    },
  });
});

app.get("/api/shifts", (req, res) => {
  const shifts = db.prepare(`
    SELECT
      shifts.shift_id,
      shifts.status,
      shifts.shift_date,
      shifts.scheduled_start,
      shifts.scheduled_end,
      users.umbc_id,
      tutors.tutor_id,
      tutors.display_name,
      subjects.subject_name,
      subjects.subject_code,
      courses.course_number,
      courses.course_title
    FROM shifts
    JOIN tutors ON shifts.tutor_id = tutors.tutor_id
    JOIN users ON tutors.user_id = users.user_id
    LEFT JOIN tutor_courses ON tutors.tutor_id = tutor_courses.tutor_id
    LEFT JOIN courses ON tutor_courses.course_id = courses.course_id
    LEFT JOIN subjects ON courses.subject_id = subjects.subject_id
    WHERE tutors.active_flag = 1
    ORDER BY subjects.subject_name, courses.course_number, shifts.scheduled_start
  `).all();

  const formatted = shifts.map((row) => ({
    shiftId: row.shift_id,
    id: row.umbc_id,
    tutorId: row.tutor_id,
    name: row.display_name,
    subject: row.subject_name || "Other",
    course: row.subject_code && row.course_number
      ? `${row.subject_code} ${row.course_number}`
      : "Unassigned Course",
    courseTitle: row.course_title || "",
    day: new Date(row.scheduled_start).toLocaleDateString("en-US", { weekday: "long" }),
    time: `${new Date(row.scheduled_start).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })} - ${new Date(row.scheduled_end).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`,
    status: row.status,
  }));

  res.json(formatted);
});

app.post("/api/tutors", (req, res) => {
  const {
    display_name,
    subject_name,
    subject_code,
    course_number,
    course_title,
    weekday,
    scheduled_start,
    scheduled_end,
  } = req.body;

  if (
    !display_name ||
    !subject_name ||
    !subject_code ||
    !course_number ||
    !course_title ||
    !weekday ||
    !scheduled_start ||
    !scheduled_end
  ) {
    return res.status(400).json({ message: "Missing required tutor fields." });
  }

  try {
    const insert = db.transaction(() => {
      const tutorId = findOrCreateTutor(display_name);

      const courseId = findOrCreateCourse(
        subject_code,
        subject_name,
        course_number,
        course_title
      );

      db.prepare(`
        INSERT OR IGNORE INTO tutor_courses (tutor_id, course_id)
        VALUES (?, ?)
      `).run(tutorId, courseId);

      const shiftDate = getNextDateForWeekday(weekday);
      const scheduledStart = makeDateTime(shiftDate, scheduled_start);
      const scheduledEnd = makeDateTime(shiftDate, scheduled_end);

      db.prepare(`
        INSERT INTO shifts (tutor_id, shift_date, scheduled_start, scheduled_end, status)
        VALUES (?, ?, ?, ?, 'not_clocked_in')
      `).run(tutorId, shiftDate, scheduledStart, scheduledEnd);

      return tutorId;
    });

    const tutorId = insert();

    res.status(201).json({
      message: "Tutor shift added.",
      tutorId,
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: "Could not add tutor." });
  }
});

app.patch("/api/shifts/:shiftId/status", (req, res) => {
  const { shiftId } = req.params;
  const { status, updatedByUserId } = req.body;

  const allowed = ["not_clocked_in", "present", "late", "cancelled"];

  if (!allowed.includes(status)) {
    return res.status(400).json({ message: "Invalid status." });
  }

  const shift = db.prepare(`
    SELECT * FROM shifts WHERE shift_id = ?
  `).get(shiftId);

  if (!shift) {
    return res.status(404).json({ message: "Shift not found." });
  }

  const adminId = updatedByUserId || 1;

  const update = db.transaction(() => {
    db.prepare(`
      UPDATE shifts
      SET status = ?,
          status_updated_at = CURRENT_TIMESTAMP,
          updated_by_user_id = ?,
          checked_in_at = CASE WHEN ? = 'present' THEN CURRENT_TIMESTAMP ELSE checked_in_at END,
          cancelled_at = CASE WHEN ? = 'cancelled' THEN CURRENT_TIMESTAMP ELSE cancelled_at END,
          late_marked_at = CASE WHEN ? = 'late' THEN CURRENT_TIMESTAMP ELSE late_marked_at END
      WHERE shift_id = ?
    `).run(status, adminId, status, status, status, shiftId);

    db.prepare(`
      INSERT INTO shift_status_history (shift_id, old_status, new_status, changed_by_user_id)
      VALUES (?, ?, ?, ?)
    `).run(shiftId, shift.status, status, adminId);
  });

  update();

  res.json({ message: "Status updated." });
});
app.post("/api/tutors/csv", upload.single("file"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: "No CSV file uploaded." });
  }

  const fileText = fs.readFileSync(req.file.path, "utf8");

  const records = parse(fileText, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  });

  let added = 0;
  let skipped = 0;

  const insertRecord = db.transaction((record) => {
    const tutorId = findOrCreateTutor(record.display_name);

    const courseId = findOrCreateCourse(
      record.subject_code,
      record.subject_name,
      record.course_number,
      record.course_title
    );

    db.prepare(`
      INSERT OR IGNORE INTO tutor_courses (tutor_id, course_id)
      VALUES (?, ?)
    `).run(tutorId, courseId);

    const shiftDate = getNextDateForWeekday(record.weekday);
    const scheduledStart = makeDateTime(shiftDate, record.scheduled_start);
    const scheduledEnd = makeDateTime(shiftDate, record.scheduled_end);

    db.prepare(`
      INSERT INTO shifts (tutor_id, shift_date, scheduled_start, scheduled_end, status)
      VALUES (?, ?, ?, ?, 'not_clocked_in')
    `).run(tutorId, shiftDate, scheduledStart, scheduledEnd);

    added++;
  });

  for (const record of records) {
    try {
      insertRecord(record);
    } catch (err) {
      console.error("CSV row skipped:", err.message);
      skipped++;
    }
  }

  fs.unlinkSync(req.file.path);

  res.json({
    message: "CSV processed.",
    added,
    skipped,
  });
});
app.get("/", (req, res) => {
  res.send("DTSS backend is running. Try /api/shifts");
});
app.delete("/api/shifts/:shiftId", (req, res) => {
  const { shiftId } = req.params;

  const shift = db.prepare(`
    SELECT * FROM shifts
    WHERE shift_id = ?
  `).get(shiftId);

  if (!shift) {
    return res.status(404).json({ message: "Shift not found." });
  }

  db.prepare(`
    DELETE FROM shift_status_history
    WHERE shift_id = ?
  `).run(shiftId);

  db.prepare(`
    DELETE FROM shifts
    WHERE shift_id = ?
  `).run(shiftId);

  res.json({ message: "Shift removed." });
});
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});