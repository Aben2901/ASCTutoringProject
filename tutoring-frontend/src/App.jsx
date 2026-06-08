import React, { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Clock3,
  Plus,
  Trash2,
  Upload,
  RefreshCw,
} from "lucide-react";

const API_URL = "http://localhost:5000/api";

const statusText = {
  present: "Present",
  late: "Late",
  cancelled: "Cancelled",
  not_clocked_in: "Not Clocked In",
};

function getStatusStyle(status) {
  if (status === "present") return "text-green-600";
  if (status === "late") return "text-yellow-600";
  if (status === "cancelled") return "line-through text-gray-400";
  return "text-gray-500";
}

function groupTutors(list) {
  const grouped = {};

  list.forEach((tutor) => {
    if (!grouped[tutor.subject]) {
      grouped[tutor.subject] = {};
    }

    if (!grouped[tutor.subject][tutor.course]) {
      grouped[tutor.subject][tutor.course] = [];
    }

    grouped[tutor.subject][tutor.course].push(tutor);
  });

  return grouped;
}

function TutorCard({ tutor, editable, onChange, onRemove }) {
  return (
    <div className="border rounded-xl p-4 bg-white">
      <div className="flex flex-col gap-3 md:flex-row md:justify-between">
        <div>
          <h3 className={`font-semibold ${getStatusStyle(tutor.status)}`}>
            {tutor.name}
          </h3>

          <p className="text-sm text-gray-700">
            {tutor.course}
            {tutor.courseTitle ? ` - ${tutor.courseTitle}` : ""}
          </p>

          <p className="text-sm text-gray-500">{tutor.subject}</p>

          <p className="text-sm flex flex-wrap gap-2 items-center text-gray-600 mt-1">
            <CalendarDays size={14} /> {tutor.day}
            <Clock3 size={14} /> {tutor.time}
          </p>

          <p
            className={`text-sm mt-1 font-medium ${getStatusStyle(
              tutor.status
            )}`}
          >
            {statusText[tutor.status]}
          </p>

          <p className="text-xs text-gray-500 mt-1">Student ID: {tutor.id}</p>
        </div>

        {editable && (
          <div className="flex flex-col gap-2 md:w-52">
            <select
              value={tutor.status}
              onChange={(e) => onChange(tutor.shiftId, e.target.value)}
              className="border p-2 rounded"
            >
              <option value="not_clocked_in">Not clocked in</option>
              <option value="present">Present</option>
              <option value="late">Late</option>
              <option value="cancelled">Cancelled</option>
            </select>

            <button
              onClick={() => onRemove(tutor.shiftId)}
              className="border border-red-300 text-red-600 rounded px-3 py-2 text-sm flex items-center justify-center gap-2"
            >
              <Trash2 size={16} /> Remove
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function StudentView({ tutors }) {
  const grouped = useMemo(() => groupTutors(tutors), [tutors]);
  const subjectEntries = Object.entries(grouped);

  return (
    <div className="space-y-6">
      <div className="bg-white border rounded-xl p-6 text-center">
        <p className="font-semibold">Welcome to the Spring 2026 semester!</p>

        <p className="text-sm text-gray-700 mt-2">
          Tutoring will be available between Monday, February 9th, and Tuesday,
          May 12, 2026. Wishing you a successful semester, and we look forward
          to seeing you!
        </p>

        <div className="mt-4">
          <a
            href="#"
            className="inline-block bg-blue-700 text-white px-4 py-2 rounded"
          >
            Undergraduate Students - Schedule ASC Services Here
          </a>
        </div>
      </div>

      <div className="text-sm text-gray-700 space-y-2 bg-white border rounded-xl p-5">
        <p>
          Drop-in tutoring located in the Library is recommended for students who
          have quick questions. Students who would like more in-depth assistance
          should make a tutoring appointment.
        </p>

        <p>
          Peer support for specific courses depends on resources available each
          semester. Looking for a different course? Please visit the main
          tutoring page to view other support options.
        </p>

        <p>
          If you have any questions about drop-in tutoring, please email
          tutoring@umbc.edu.
        </p>
      </div>

      <div className="bg-white border rounded-xl p-5">
        <h2 className="text-xl font-bold mb-3">Available Courses</h2>

        <div className="flex flex-wrap gap-2">
          {subjectEntries.map(([subject]) => (
            <a
              key={subject}
              href={`#${subject.replace(/\s+/g, "-")}`}
              className="bg-blue-700 text-white px-3 py-2 rounded text-sm"
            >
              {subject}
            </a>
          ))}
        </div>
      </div>

      {subjectEntries.length === 0 && (
        <div className="bg-white border rounded-xl p-5 text-gray-600">
          No tutoring shifts are currently loaded.
        </div>
      )}

      {subjectEntries.map(([subject, courses]) => (
        <div
          key={subject}
          id={subject.replace(/\s+/g, "-")}
          className="space-y-4"
        >
          <h2 className="text-2xl font-bold">{subject} Courses</h2>

          {Object.entries(courses).map(([course, list]) => (
            <details
              key={course}
              className="bg-white border rounded-xl overflow-hidden"
            >
              <summary className="cursor-pointer px-4 py-3 font-semibold bg-gray-50 border-b">
                {course}
              </summary>

              <div className="p-4">
                <p className="font-semibold mb-3">
                  Tutors for {course} are available on the following days and
                  times:
                </p>

                <div className="space-y-3">
                  {list.map((tutor) => (
                    <div
                      key={tutor.shiftId}
                      className="border-b last:border-b-0 pb-3 last:pb-0"
                    >
                      <p className="font-medium">{tutor.day}</p>

                      <p className={`${getStatusStyle(tutor.status)} mt-1`}>
                        {tutor.time} - {tutor.name}{" "}
                        {tutor.status !== "not_clocked_in"
                          ? `(${statusText[tutor.status]})`
                          : ""}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </details>
          ))}
        </div>
      ))}
    </div>
  );
}

function AddTutorForm({ onAdd }) {
  const [form, setForm] = useState({
    display_name: "",
    subject_name: "",
    subject_code: "",
    course_number: "",
    course_title: "",
    weekday: "Monday",
    scheduled_start: "",
    scheduled_end: "",
  });

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function handleSubmit(e) {
    e.preventDefault();

    if (
      !form.display_name ||
      !form.subject_name ||
      !form.subject_code ||
      !form.course_number ||
      !form.course_title ||
      !form.weekday ||
      !form.scheduled_start ||
      !form.scheduled_end
    ) {
      alert("Please fill in all fields.");
      return;
    }

    onAdd(form);

    setForm({
      display_name: "",
      subject_name: "",
      subject_code: "",
      course_number: "",
      course_title: "",
      weekday: "Monday",
      scheduled_start: "",
      scheduled_end: "",
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="grid md:grid-cols-2 gap-3 border rounded-xl p-4 bg-white"
    >
      <input
        name="display_name"
        value={form.display_name}
        onChange={handleChange}
        placeholder="Tutor Name"
        className="border p-2 rounded"
      />

      <input
        name="subject_name"
        value={form.subject_name}
        onChange={handleChange}
        placeholder="Subject Name, example Biology"
        className="border p-2 rounded"
      />

      <input
        name="subject_code"
        value={form.subject_code}
        onChange={handleChange}
        placeholder="Subject Code, example BIOL"
        className="border p-2 rounded"
      />

      <input
        name="course_number"
        value={form.course_number}
        onChange={handleChange}
        placeholder="Course Number, example 101"
        className="border p-2 rounded"
      />

      <input
        name="course_title"
        value={form.course_title}
        onChange={handleChange}
        placeholder="Course Title"
        className="border p-2 rounded"
      />

      <select
        name="weekday"
        value={form.weekday}
        onChange={handleChange}
        className="border p-2 rounded"
      >
        <option value="Monday">Monday</option>
        <option value="Tuesday">Tuesday</option>
        <option value="Wednesday">Wednesday</option>
        <option value="Thursday">Thursday</option>
        <option value="Friday">Friday</option>
      </select>

      <input
        name="scheduled_start"
        type="time"
        value={form.scheduled_start}
        onChange={handleChange}
        className="border p-2 rounded"
      />

      <input
        name="scheduled_end"
        type="time"
        value={form.scheduled_end}
        onChange={handleChange}
        className="border p-2 rounded"
      />

      <div className="md:col-span-2">
        <button
          type="submit"
          className="bg-black text-white px-4 py-2 rounded flex items-center gap-2"
        >
          <Plus size={16} /> Add Tutor
        </button>
      </div>
    </form>
  );
}

function AdminView({ tutors, setTutors, loadShifts }) {
  const [loggedIn, setLoggedIn] = useState(false);
  const [adminEmail, setAdminEmail] = useState("admin@umbc.edu");
  const [password, setPassword] = useState("admin123");
  const [loginError, setLoginError] = useState("");
  const [adminUser, setAdminUser] = useState(null);
  const [uploadMessage, setUploadMessage] = useState("");

  async function handleLogin() {
    try {
      setLoginError("");

      const res = await fetch(`${API_URL}/admin/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: adminEmail,
          password,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setLoginError(data.message || "Login failed.");
        return;
      }

      setAdminUser(data.user);
      setLoggedIn(true);
    } catch (err) {
      setLoginError("Could not connect to backend.");
    }
  }

  async function updateStatus(shiftId, status) {
    try {
      const res = await fetch(`${API_URL}/shifts/${shiftId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          status,
          updatedByUserId: adminUser?.user_id || 1,
        }),
      });

      if (!res.ok) {
        alert("Status update failed.");
        return;
      }

      setTutors((prev) =>
        prev.map((tutor) =>
          tutor.shiftId === shiftId ? { ...tutor, status } : tutor
        )
      );
    } catch (err) {
      alert("Could not update status.");
    }
  }

  async function removeTutorShift(shiftId) {
    try {
      const res = await fetch(`${API_URL}/shifts/${shiftId}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        alert("Remove failed.");
        return;
      }

      setTutors((prev) => prev.filter((tutor) => tutor.shiftId !== shiftId));
    } catch (err) {
      alert("Could not remove tutor shift.");
    }
  }

  async function addTutor(tutor) {
    try {
      const res = await fetch(`${API_URL}/tutors`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(tutor),
      });

      if (!res.ok) {
        const data = await res.json();
        alert(data.message || "Add tutor failed.");
        return;
      }

      await loadShifts();
    } catch (err) {
      alert("Could not add tutor.");
    }
  }

  async function handleCsvUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    try {
      setUploadMessage("");

      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch(`${API_URL}/tutors/csv`, {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        setUploadMessage(data.message || "CSV upload failed.");
        return;
      }

      setUploadMessage(`CSV processed. Added ${data.added} tutor shift(s).`);
      await loadShifts();
      e.target.value = "";
    } catch (err) {
      setUploadMessage("Could not upload CSV.");
    }
  }

  if (!loggedIn) {
    return (
      <div className="max-w-md mx-auto">
        <div className="border p-4 rounded-xl bg-white">
          <h2 className="text-lg font-bold">Admin Login</h2>

          <input
            type="email"
            placeholder="Admin email"
            value={adminEmail}
            onChange={(e) => setAdminEmail(e.target.value)}
            className="w-full mt-3 border p-2 rounded"
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full mt-3 border p-2 rounded"
          />

          {loginError && (
            <p className="text-red-600 text-sm mt-2">{loginError}</p>
          )}

          <button
            onClick={handleLogin}
            className="mt-4 w-full bg-black text-white p-2 rounded"
          >
            Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <h2 className="text-xl font-bold">Admin Panel</h2>

        <button
          onClick={() => {
            setLoggedIn(false);
            setAdminUser(null);
          }}
          className="border px-4 py-2 rounded bg-white"
        >
          Logout
        </button>
      </div>

      <div className="bg-white border rounded-xl p-4">
        <h3 className="font-semibold mb-3">Add multiple tutors by CSV</h3>

        <label className="inline-flex items-center gap-2 border px-4 py-2 rounded cursor-pointer bg-white">
          <Upload size={16} /> Upload CSV
          <input
            type="file"
            accept=".csv"
            onChange={handleCsvUpload}
            className="hidden"
          />
        </label>

        {uploadMessage && (
          <p className="text-sm text-gray-600 mt-2">{uploadMessage}</p>
        )}
      </div>

      <div>
        <h3 className="font-semibold mb-3">Add one tutor</h3>
        <AddTutorForm onAdd={addTutor} />
      </div>

      <div className="flex justify-between items-center">
        <h3 className="font-semibold">Current Tutor Shifts</h3>

        <button
          onClick={loadShifts}
          className="border px-3 py-2 rounded bg-white flex items-center gap-2 text-sm"
        >
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      <div className="space-y-4">
        {tutors.length === 0 && (
          <div className="bg-white border rounded-xl p-4 text-gray-600">
            No tutor shifts loaded yet.
          </div>
        )}

        {tutors.map((tutor) => (
          <TutorCard
            key={tutor.shiftId}
            tutor={tutor}
            editable
            onChange={updateStatus}
            onRemove={removeTutorShift}
          />
        ))}
      </div>
    </div>
  );
}

export default function App() {
  const [tab, setTab] = useState("student");
  const [tutors, setTutors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  async function loadShifts() {
    try {
      setLoading(true);
      setLoadError("");

      const res = await fetch(`${API_URL}/shifts`);
      const data = await res.json();

      if (!res.ok) {
        setLoadError("Could not load tutoring schedule.");
        return;
      }

      setTutors(data);
    } catch (err) {
      setLoadError("Could not connect to backend.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadShifts();
  }, []);

  return (
    <div className="p-6 bg-gray-100 min-h-screen">
      <h1 className="text-2xl font-bold mb-4">Drop-In Tutoring</h1>

      <div className="flex gap-2 mb-4">
        <button
          onClick={() => setTab("student")}
          className={`px-4 py-2 rounded ${
            tab === "student" ? "bg-black text-white" : "border bg-white"
          }`}
        >
          Student View
        </button>

        <button
          onClick={() => setTab("admin")}
          className={`px-4 py-2 rounded ${
            tab === "admin" ? "bg-black text-white" : "border bg-white"
          }`}
        >
          Admin View
        </button>
      </div>

      {loading && (
        <div className="bg-white border rounded-xl p-4 mb-4">
          Loading tutoring schedule...
        </div>
      )}

      {loadError && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 mb-4">
          {loadError}
        </div>
      )}

      {tab === "student" ? (
        <StudentView tutors={tutors} />
      ) : (
        <AdminView
          tutors={tutors}
          setTutors={setTutors}
          loadShifts={loadShifts}
        />
      )}
    </div>
  );
}