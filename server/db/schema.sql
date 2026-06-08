PRAGMA foreign_keys = ON;

-- --------------------------------------------------
-- 1) USERS / AUTH
-- --------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    user_id              INTEGER PRIMARY KEY AUTOINCREMENT,
    umbc_id              TEXT NOT NULL UNIQUE,
    first_name           TEXT NOT NULL,
    last_name            TEXT NOT NULL,
    email                TEXT NOT NULL UNIQUE,
    password_hash        TEXT NOT NULL,
    role                 TEXT NOT NULL CHECK (role IN ('student', 'tutor', 'front_desk', 'supervisor', 'admin')),
    is_active            INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1)),
    created_at           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- --------------------------------------------------
-- 2) TUTOR PROFILE
-- Only users with role='tutor' should appear here
-- --------------------------------------------------
CREATE TABLE IF NOT EXISTS tutors (
    tutor_id             INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id              INTEGER NOT NULL UNIQUE,
    display_name         TEXT NOT NULL,
    bio                  TEXT,
    active_flag          INTEGER NOT NULL DEFAULT 1 CHECK (active_flag IN (0,1)),
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- --------------------------------------------------
-- 3) SUBJECTS / COURSES
-- Students need to see what each tutor supports
-- --------------------------------------------------
CREATE TABLE IF NOT EXISTS subjects (
    subject_id           INTEGER PRIMARY KEY AUTOINCREMENT,
    subject_code         TEXT NOT NULL UNIQUE,   -- e.g. CMSC
    subject_name         TEXT NOT NULL           -- e.g. Computer Science
);

CREATE TABLE IF NOT EXISTS courses (
    course_id            INTEGER PRIMARY KEY AUTOINCREMENT,
    subject_id           INTEGER NOT NULL,
    course_number        TEXT NOT NULL,          -- e.g. 201
    course_title         TEXT NOT NULL,          -- e.g. Computer Science I
    UNIQUE(subject_id, course_number),
    FOREIGN KEY (subject_id) REFERENCES subjects(subject_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS tutor_courses (
    tutor_id             INTEGER NOT NULL,
    course_id            INTEGER NOT NULL,
    PRIMARY KEY (tutor_id, course_id),
    FOREIGN KEY (tutor_id) REFERENCES tutors(tutor_id) ON DELETE CASCADE,
    FOREIGN KEY (course_id) REFERENCES courses(course_id) ON DELETE CASCADE
);

-- --------------------------------------------------
-- 4) RECURRING / PERMANENT SCHEDULE
-- Only supervisors/admins should manage these
-- --------------------------------------------------
CREATE TABLE IF NOT EXISTS recurring_schedules (
    recurring_schedule_id INTEGER PRIMARY KEY AUTOINCREMENT,
    tutor_id              INTEGER NOT NULL,
    weekday               INTEGER NOT NULL CHECK (weekday BETWEEN 0 AND 6), -- 0=Sun
    start_time            TIME NOT NULL,
    end_time              TIME NOT NULL,
    location              TEXT DEFAULT 'ASC',
    effective_start_date  DATE NOT NULL,
    effective_end_date    DATE,
    is_active             INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1)),
    created_by_user_id    INTEGER NOT NULL,
    created_at            DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at            DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (start_time < end_time),
    FOREIGN KEY (tutor_id) REFERENCES tutors(tutor_id) ON DELETE CASCADE,
    FOREIGN KEY (created_by_user_id) REFERENCES users(user_id)
);

-- --------------------------------------------------
-- 5) DAILY SHIFT INSTANCES
-- Current-day and weekly views can be built from these
-- --------------------------------------------------
CREATE TABLE IF NOT EXISTS shifts (
    shift_id              INTEGER PRIMARY KEY AUTOINCREMENT,
    tutor_id              INTEGER NOT NULL,
    recurring_schedule_id INTEGER,
    shift_date            DATE NOT NULL,
    scheduled_start       DATETIME NOT NULL,
    scheduled_end         DATETIME NOT NULL,
    location              TEXT DEFAULT 'ASC',
    status                TEXT NOT NULL DEFAULT 'not_clocked_in'
                           CHECK (status IN ('not_clocked_in', 'present', 'late', 'cancelled')),
    status_updated_at     DATETIME,
    checked_in_at         DATETIME,
    cancelled_at          DATETIME,
    late_marked_at        DATETIME,
    updated_by_user_id    INTEGER,
    notes                 TEXT,
    UNIQUE (tutor_id, shift_date, scheduled_start),
    CHECK (scheduled_start < scheduled_end),
    FOREIGN KEY (tutor_id) REFERENCES tutors(tutor_id) ON DELETE CASCADE,
    FOREIGN KEY (recurring_schedule_id) REFERENCES recurring_schedules(recurring_schedule_id) ON DELETE SET NULL,
    FOREIGN KEY (updated_by_user_id) REFERENCES users(user_id)
);

-- --------------------------------------------------
-- 6) STATUS HISTORY / AUDIT LOG
-- Requirement says timestamp and preserve history
-- --------------------------------------------------
CREATE TABLE IF NOT EXISTS shift_status_history (
    history_id            INTEGER PRIMARY KEY AUTOINCREMENT,
    shift_id              INTEGER NOT NULL,
    old_status            TEXT CHECK (old_status IN ('not_clocked_in', 'present', 'late', 'cancelled')),
    new_status            TEXT NOT NULL CHECK (new_status IN ('not_clocked_in', 'present', 'late', 'cancelled')),
    changed_by_user_id    INTEGER NOT NULL,
    changed_at            DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    reason                TEXT,
    FOREIGN KEY (shift_id) REFERENCES shifts(shift_id) ON DELETE CASCADE,
    FOREIGN KEY (changed_by_user_id) REFERENCES users(user_id)
);

-- --------------------------------------------------
-- 7) OPTIONAL: SYSTEM LOGINS / SESSIONS
-- --------------------------------------------------
CREATE TABLE IF NOT EXISTS login_events (
    login_event_id        INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id               INTEGER NOT NULL,
    login_at              DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    logout_at             DATETIME,
    success_flag          INTEGER NOT NULL CHECK (success_flag IN (0,1)),
    ip_address            TEXT,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- --------------------------------------------------
-- INDEXES
-- --------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_tutors_user_id ON tutors(user_id);
CREATE INDEX IF NOT EXISTS idx_tutor_courses_tutor ON tutor_courses(tutor_id);
CREATE INDEX IF NOT EXISTS idx_tutor_courses_course ON tutor_courses(course_id);
CREATE INDEX IF NOT EXISTS idx_recurring_schedules_tutor_weekday ON recurring_schedules(tutor_id, weekday);
CREATE INDEX IF NOT EXISTS idx_shifts_date_status ON shifts(shift_date, status);
CREATE INDEX IF NOT EXISTS idx_shifts_tutor_date ON shifts(tutor_id, shift_date);
CREATE INDEX IF NOT EXISTS idx_shift_history_shift ON shift_status_history(shift_id, changed_at);