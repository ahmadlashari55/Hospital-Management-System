/* ============================================================
   CarePlus Hospital — Management System
   Vanilla JavaScript + Bootstrap 5. All data lives in
   localStorage under 'hms_db_v1' (demo data, browser only).

   Sections:
     1. Helpers (dates, money, escaping, toasts, confirm)
     2. Storage + seed data
     3. Navigation
     4. Dashboard
     5. Patients (CRUD + detail view)
     6. Doctors (CRUD)
     7. Appointments (book, status, double-booking guard)
     8. Billing (create, items, print, CSV)
     9. Data tools (JSON backup / restore / reset)
    10. Init — wire every button
   ============================================================ */
"use strict";

/* ================= 1. HELPERS ================= */
const STORAGE_KEY = "hms_db_v1";
const TIME_SLOTS = ["09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "12:00",
                    "14:00", "14:30", "15:00", "15:30", "16:00", "16:30", "17:00"];
const SPECIALTIES = ["Cardiology", "Pediatrics", "Orthopedics", "General Medicine", "Surgery", "Dermatology"];
const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Today's date (or offset days) as YYYY-MM-DD, local time. */
function dateStr(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

/** Pretty date, e.g. "Sat, 29 Nov 2026". */
function prettyDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
}

/** Money in Rs, e.g. Rs 2,500 */
function fmtRs(n) {
  return "Rs " + Number(n || 0).toLocaleString("en-US");
}

/** Escape text before putting it into innerHTML (prevents broken layout / XSS). */
function esc(s) {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Loose Pakistani mobile check: 03XX-XXXXXXX (dash optional). */
function validPhone(p) {
  return /^03\d{2}-?\d{7}$/.test(String(p || "").trim());
}

/** Bootstrap toast (green = success, red = error, blue = info). */
function showToast(message, type = "success") {
  const container = document.getElementById("toastContainer");
  const colors = { success: "bg-success", error: "bg-danger", info: "bg-primary" };
  const el = document.createElement("div");
  el.className = `toast align-items-center text-white ${colors[type] || colors.info} border-0`;
  el.setAttribute("role", "alert");
  el.innerHTML = `<div class="d-flex"><div class="toast-body">${esc(message)}</div>` +
    `<button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button></div>`;
  container.appendChild(el);
  new bootstrap.Toast(el, { delay: 3500 }).show();
  el.addEventListener("hidden.bs.toast", () => el.remove());
}

/** Reusable confirm modal. `onYes` runs only if the user clicks Delete. */
let confirmCallback = null;
function showConfirm(text, onYes) {
  document.getElementById("confirmText").textContent = text;
  confirmCallback = onYes;
  new bootstrap.Modal(document.getElementById("confirmModal")).show();
}
function hideModal(id) {
  const el = document.getElementById(id);
  const m = bootstrap.Modal.getInstance(el);
  if (m) m.hide();
}
function openModal(id) {
  new bootstrap.Modal(document.getElementById(id)).show();
}

/** Lookups used across pages. */
function patientById(id) { return db.patients.find(p => p.id === id); }
function doctorById(id) { return db.doctors.find(d => d.id === id); }
function apptById(id) { return db.appointments.find(a => a.id === id); }
function billById(id) { return db.bills.find(b => b.id === id); }

/* ================= 2. STORAGE + SEED DATA ================= */
let db = null;

function nextId(prefix) {
  db.seq = (db.seq || 100) + 1;
  return prefix + db.seq;
}

function saveDb() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

function loadDb() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.patients)) return parsed;
    }
  } catch (e) { /* corrupted storage -> reseed */ }
  return null;
}

/** First-load demo data. Dates are relative to TODAY so the
    dashboard always has "today's appointments". */
function seedDb() {
  const today = dateStr(0);
  return {
    seq: 100,
    patients: [
      { id: "P101", name: "Ahmed Raza", age: 34, gender: "Male", phone: "0301-2345678", blood: "O+", disease: "Diabetes", address: "House 12, Street 4, Gulberg, Lahore", admitDate: dateStr(-12) },
      { id: "P102", name: "Fatima Khan", age: 28, gender: "Female", phone: "0321-9876543", blood: "A+", disease: "Hypertension", address: "Flat 5, Clifton Block 2, Karachi", admitDate: dateStr(-9) },
      { id: "P103", name: "Bilal Hussain", age: 45, gender: "Male", phone: "0333-4567890", blood: "B+", disease: "Fracture", address: "Mohallah Islam Nagar, Rahim Yar Khan", admitDate: dateStr(-6) },
      { id: "P104", name: "Ayesha Siddiqui", age: 22, gender: "Female", phone: "0345-1122334", blood: "AB+", disease: "Flu", address: "House 8, Satellite Town, Rawalpindi", admitDate: dateStr(-4) },
      { id: "P105", name: "Usman Ali", age: 52, gender: "Male", phone: "0300-5566778", blood: "A-", disease: "Hypertension", address: "Street 9, Model Town, Multan", admitDate: dateStr(-3) },
      { id: "P106", name: "Maryam Nawaz", age: 31, gender: "Female", phone: "0312-7788990", blood: "O-", disease: "Asthma", address: "House 21, DHA Phase 5, Lahore", admitDate: dateStr(-2) },
      { id: "P107", name: "Hassan Ahmed", age: 19, gender: "Male", phone: "0332-3344556", blood: "B-", disease: "Typhoid", address: "Chak 44, Sadiqabad, Rahim Yar Khan", admitDate: dateStr(-1) },
      { id: "P108", name: "Zainab Tariq", age: 40, gender: "Female", phone: "0341-6677889", blood: "AB-", disease: "Migraine", address: "House 3, F-10 Markaz, Islamabad", admitDate: today }
    ],
    doctors: [
      { id: "D101", name: "Dr. Ayesha Malik", specialty: "Cardiology", phone: "0301-1112233", fee: 3000, days: ["Mon", "Tue", "Wed", "Thu", "Sat"], status: "Available" },
      { id: "D102", name: "Dr. Imran Sheikh", specialty: "General Medicine", phone: "0322-4455667", fee: 1500, days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], status: "Available" },
      { id: "D103", name: "Dr. Sana Iqbal", specialty: "Pediatrics", phone: "0333-8899001", fee: 2000, days: ["Mon", "Wed", "Fri", "Sat"], status: "Available" },
      { id: "D104", name: "Dr. Kamran Ali", specialty: "Orthopedics", phone: "0345-2233445", fee: 2500, days: ["Tue", "Thu", "Sat"], status: "On Leave" },
      { id: "D105", name: "Dr. Hina Shahid", specialty: "Dermatology", phone: "0312-9900112", fee: 2500, days: ["Mon", "Tue", "Thu", "Fri"], status: "Available" },
      { id: "D106", name: "Dr. Faisal Mehmood", specialty: "Surgery", phone: "0300-7788990", fee: 5000, days: ["Mon", "Wed", "Sat"], status: "Available" }
    ],
    appointments: [
      { id: "A101", patientId: "P101", doctorId: "D101", date: today, time: "09:00", reason: "Diabetes follow-up, sugar levels check", status: "Scheduled" },
      { id: "A102", patientId: "P104", doctorId: "D102", date: today, time: "10:30", reason: "Fever and cough for 3 days", status: "Scheduled" },
      { id: "A103", patientId: "P106", doctorId: "D103", date: today, time: "12:00", reason: "Asthma inhaler review", status: "Scheduled" },
      { id: "A104", patientId: "P102", doctorId: "D101", date: dateStr(-1), time: "11:00", reason: "High blood pressure check", status: "Completed" },
      { id: "A105", patientId: "P103", doctorId: "D104", date: dateStr(-1), time: "15:00", reason: "Fractured arm plaster follow-up", status: "Completed" },
      { id: "A106", patientId: "P105", doctorId: "D102", date: dateStr(1), time: "09:30", reason: "BP medicine refill", status: "Scheduled" },
      { id: "A107", patientId: "P107", doctorId: "D102", date: dateStr(1), time: "11:00", reason: "Typhoid test results discussion", status: "Scheduled" },
      { id: "A108", patientId: "P108", doctorId: "D105", date: dateStr(2), time: "10:00", reason: "Migraine treatment plan", status: "Scheduled" },
      { id: "A109", patientId: "P101", doctorId: "D106", date: dateStr(2), time: "14:00", reason: "Pre-surgery consultation", status: "Scheduled" },
      { id: "A110", patientId: "P104", doctorId: "D103", date: dateStr(-2), time: "09:00", reason: "Child vaccination", status: "Cancelled" }
    ],
    bills: [
      { id: "B101", number: "INV-1001", date: dateStr(-1), patientId: "P102", doctorId: "D101", appointmentId: "A104", items: [{ desc: "Consultation — Cardiology", amount: 3000 }, { desc: "ECG", amount: 1500 }, { desc: "Blood Pressure Monitoring", amount: 500 }], discount: 500, status: "Paid" },
      { id: "B102", number: "INV-1002", date: dateStr(-1), patientId: "P103", doctorId: "D104", appointmentId: "A105", items: [{ desc: "Consultation — Orthopedics", amount: 2500 }, { desc: "Arm X-Ray", amount: 2000 }], discount: 0, status: "Unpaid" },
      { id: "B103", number: "INV-1003", date: dateStr(-3), patientId: "P105", doctorId: "D102", appointmentId: null, items: [{ desc: "Consultation — General Medicine", amount: 1500 }, { desc: "Blood Sugar Test", amount: 800 }, { desc: "Panadol (10 tablets)", amount: 200 }], discount: 0, status: "Paid" },
      { id: "B104", number: "INV-1004", date: dateStr(-4), patientId: "P106", doctorId: "D103", appointmentId: null, items: [{ desc: "Consultation — Pediatrics", amount: 2000 }, { desc: "Nebulizer Session", amount: 1200 }], discount: 200, status: "Unpaid" },
      { id: "B105", number: "INV-1005", date: dateStr(-6), patientId: "P101", doctorId: "D101", appointmentId: null, items: [{ desc: "Consultation — Cardiology", amount: 3000 }, { desc: "Lipid Profile Test", amount: 2500 }], discount: 0, status: "Paid" },
      { id: "B106", number: "INV-1006", date: dateStr(-2), patientId: "P108", doctorId: "D105", appointmentId: null, items: [{ desc: "Consultation — Dermatology", amount: 2500 }, { desc: "Skin Allergy Cream", amount: 950 }], discount: 0, status: "Unpaid" }
    ]
  };
}

function billTotal(bill) {
  const items = (bill.items || []).reduce((s, it) => s + Number(it.amount || 0), 0);
  return Math.max(0, items - Number(bill.discount || 0));
}
function nextBillNumber() {
  return "INV-" + (1001 + db.bills.length);
}

/* ================= 3. NAVIGATION ================= */
function showPage(page) {
  document.querySelectorAll(".page").forEach(sec => sec.classList.add("d-none"));
  const target = document.getElementById("page-" + page);
  if (target) target.classList.remove("d-none");
  document.querySelectorAll(".sidebar-nav .nav-link").forEach(link => {
    link.classList.toggle("active", link.dataset.page === page);
  });
  // Close the mobile offcanvas after tapping a link
  const off = document.getElementById("sidebarMenu");
  const inst = bootstrap.Offcanvas.getInstance(off);
  if (inst) inst.hide();
  // Re-render the page being opened
  if (page === "dashboard") renderDashboard();
  if (page === "patients") renderPatients();
  if (page === "doctors") renderDoctors();
  if (page === "appointments") renderAppointments();
  if (page === "billing") renderBills();
  window.scrollTo({ top: 0 });
}

function refreshCounts() {
  document.getElementById("countPatients").textContent = db.patients.length;
  document.getElementById("countDoctors").textContent = db.doctors.length;
  document.getElementById("countAppointments").textContent = db.appointments.filter(a => a.status === "Scheduled").length;
  document.getElementById("countBills").textContent = db.bills.filter(b => b.status === "Unpaid").length;
}

function renderAll() {
  refreshCounts();
  renderDashboard();
  renderPatients();
  renderDoctors();
  renderAppointments();
  renderBills();
}

/* ================= 4. DASHBOARD ================= */
function statusBadge(status) {
  return `<span class="badge badge-status-${status}">${esc(status)}</span>`;
}

function renderDashboard() {
  const today = dateStr(0);
  document.getElementById("todayLabel").textContent = prettyDate(today);
  document.getElementById("todayBadgeMobile").textContent = prettyDate(today);
  document.getElementById("statPatients").textContent = db.patients.length;
  document.getElementById("statDoctors").textContent = db.doctors.length;
  const todays = db.appointments.filter(a => a.date === today && a.status !== "Cancelled");
  document.getElementById("statTodayAppts").textContent = todays.length;
  const unpaid = db.bills.filter(b => b.status === "Unpaid");
  document.getElementById("statPendingBills").textContent = unpaid.length;
  document.getElementById("statPendingAmount").textContent =
    unpaid.length ? fmtRs(unpaid.reduce((s, b) => s + billTotal(b), 0)) + " pending" : "All clear 🎉";
  const paid = db.bills.filter(b => b.status === "Paid");
  document.getElementById("statRevenue").textContent = fmtRs(paid.reduce((s, b) => s + billTotal(b), 0));
  document.getElementById("statBillsSummary").textContent =
    `${paid.length} paid • ${unpaid.length} unpaid • ${db.bills.length} total bills`;

  // Today's appointments table
  const body = document.getElementById("todayApptsBody");
  if (!todays.length) {
    body.innerHTML = `<tr><td colspan="4" class="text-center text-muted py-3">No appointments today.</td></tr>`;
  } else {
    body.innerHTML = todays
      .slice().sort((a, b) => a.time.localeCompare(b.time))
      .map(a => {
        const p = patientById(a.patientId), d = doctorById(a.doctorId);
        return `<tr><td>${esc(a.time)}</td><td>${esc(p ? p.name : "—")}</td><td>${esc(d ? d.name : "—")}</td><td>${statusBadge(a.status)}</td></tr>`;
      }).join("");
  }

  // Recent patients (latest admit date first, top 5)
  const recent = db.patients.slice().sort((a, b) => b.admitDate.localeCompare(a.admitDate)).slice(0, 5);
  document.getElementById("recentPatientsBody").innerHTML = recent.map(p =>
    `<tr><td>${esc(p.name)}</td><td class="d-none d-md-table-cell">${p.age}</td><td>${esc(p.disease)}</td><td class="d-none d-md-table-cell">${esc(p.phone)}</td><td>${prettyDate(p.admitDate)}</td></tr>`
  ).join("");
}

/* ================= 5. PATIENTS ================= */
function renderPatients() {
  const q = (document.getElementById("patientSearch").value || "").toLowerCase().trim();
  const gender = document.getElementById("patientGenderFilter").value;
  const blood = document.getElementById("patientBloodFilter").value;
  const rows = db.patients.filter(p => {
    const matchQ = !q || p.name.toLowerCase().includes(q) || p.disease.toLowerCase().includes(q);
    const matchG = !gender || p.gender === gender;
    const matchB = !blood || p.blood === blood;
    return matchQ && matchG && matchB;
  });
  const body = document.getElementById("patientsBody");
  if (!rows.length) {
    body.innerHTML = `<tr><td colspan="8" class="text-center text-muted py-4">No patients found. Try a different search or add a new patient.</td></tr>`;
  } else {
    body.innerHTML = rows.map(p => `<tr>
      <td><strong>${esc(p.name)}</strong><br><small class="text-muted d-md-none">${esc(p.gender)} • ${esc(p.blood)} • ${esc(p.phone)}</small></td>
      <td>${p.age}</td>
      <td class="d-none d-md-table-cell">${esc(p.gender)}</td>
      <td class="d-none d-lg-table-cell">${esc(p.phone)}</td>
      <td class="d-none d-md-table-cell"><span class="badge bg-danger-subtle text-danger border">${esc(p.blood)}</span></td>
      <td>${esc(p.disease)}</td>
      <td class="d-none d-lg-table-cell">${prettyDate(p.admitDate)}</td>
      <td class="text-end text-nowrap">
        <button class="btn btn-sm btn-outline-primary" data-action="patient-view" data-id="${p.id}" title="View details"><i class="bi bi-eye"></i></button>
        <button class="btn btn-sm btn-outline-secondary" data-action="patient-edit" data-id="${p.id}" title="Edit"><i class="bi bi-pencil"></i></button>
        <button class="btn btn-sm btn-outline-danger" data-action="patient-delete" data-id="${p.id}" title="Delete"><i class="bi bi-trash"></i></button>
      </td>
    </tr>`).join("");
  }
  document.getElementById("patientsCount").textContent =
    `Showing ${rows.length} of ${db.patients.length} patients`;
}

function openPatientModal(patient) {
  const form = document.getElementById("patientForm");
  form.reset();
  form.classList.remove("was-validated");
  document.getElementById("patientModalTitle").textContent = patient ? "Edit Patient" : "Add Patient";
  document.getElementById("patientId").value = patient ? patient.id : "";
  document.getElementById("patientName").value = patient ? patient.name : "";
  document.getElementById("patientAge").value = patient ? patient.age : "";
  document.getElementById("patientGender").value = patient ? patient.gender : "";
  document.getElementById("patientBlood").value = patient ? patient.blood : "";
  document.getElementById("patientPhone").value = patient ? patient.phone : "";
  document.getElementById("patientDisease").value = patient ? patient.disease : "";
  document.getElementById("patientAdmitDate").value = patient ? patient.admitDate : dateStr(0);
  document.getElementById("patientAddress").value = patient ? (patient.address || "") : "";
  openModal("patientModal");
}

function savePatient(e) {
  e.preventDefault();
  const form = document.getElementById("patientForm");
  const age = Number(document.getElementById("patientAge").value);
  const phone = document.getElementById("patientPhone").value.trim();
  // Extra checks beyond HTML5 required: age range + Pakistani phone
  const ageOk = Number.isInteger(age) && age >= 0 && age <= 120;
  const phoneOk = validPhone(phone);
  document.getElementById("patientAge").classList.toggle("is-invalid", !ageOk);
  document.getElementById("patientPhone").classList.toggle("is-invalid", !phoneOk);
  if (!form.checkValidity() || !ageOk || !phoneOk) {
    form.classList.add("was-validated");
    return;
  }
  const id = document.getElementById("patientId").value;
  const data = {
    name: document.getElementById("patientName").value.trim(),
    age,
    gender: document.getElementById("patientGender").value,
    blood: document.getElementById("patientBlood").value,
    phone,
    disease: document.getElementById("patientDisease").value.trim(),
    admitDate: document.getElementById("patientAdmitDate").value,
    address: document.getElementById("patientAddress").value.trim()
  };
  if (id) {
    Object.assign(patientById(id), data);
    showToast("Patient updated successfully.");
  } else {
    db.patients.push({ id: nextId("P"), ...data });
    showToast("Patient added successfully.");
  }
  saveDb();
  hideModal("patientModal");
  renderAll();
}

function deletePatient(id) {
  const p = patientById(id);
  if (!p) return;
  const linkedAppts = db.appointments.filter(a => a.patientId === id).length;
  const linkedBills = db.bills.filter(b => b.patientId === id).length;
  showConfirm(
    `Delete ${p.name}? This will also remove their ${linkedAppts} appointment(s) and ${linkedBills} bill(s).`,
    () => {
      db.patients = db.patients.filter(x => x.id !== id);
      db.appointments = db.appointments.filter(a => a.patientId !== id);
      db.bills = db.bills.filter(b => b.patientId !== id);
      saveDb();
      renderAll();
      showToast("Patient deleted.", "info");
    }
  );
}

function viewPatient(id) {
  const p = patientById(id);
  if (!p) return;
  const appts = db.appointments.filter(a => a.patientId === id)
    .slice().sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  const bills = db.bills.filter(b => b.patientId === id);
  document.getElementById("patientDetailTitle").textContent = p.name + " — Details";
  document.getElementById("patientDetailBody").innerHTML = `
    <div class="row g-2 mb-3">
      <div class="col-6 col-md-3"><small class="text-muted">Age</small><div><strong>${p.age} yrs</strong></div></div>
      <div class="col-6 col-md-3"><small class="text-muted">Gender</small><div><strong>${esc(p.gender)}</strong></div></div>
      <div class="col-6 col-md-3"><small class="text-muted">Blood Group</small><div><strong>${esc(p.blood)}</strong></div></div>
      <div class="col-6 col-md-3"><small class="text-muted">Phone</small><div><strong>${esc(p.phone)}</strong></div></div>
      <div class="col-6 col-md-6"><small class="text-muted">Disease / Condition</small><div><strong>${esc(p.disease)}</strong></div></div>
      <div class="col-6 col-md-6"><small class="text-muted">Admit Date</small><div><strong>${prettyDate(p.admitDate)}</strong></div></div>
      <div class="col-12"><small class="text-muted">Address</small><div>${esc(p.address || "—")}</div></div>
    </div>
    <h6>Appointments (${appts.length})</h6>
    ${appts.length ? `<ul class="list-group mb-3">${appts.map(a => {
      const d = doctorById(a.doctorId);
      return `<li class="list-group-item d-flex justify-content-between align-items-center flex-wrap gap-1">
        <span>${prettyDate(a.date)} • ${esc(a.time)} — ${esc(d ? d.name : "—")}<br><small class="text-muted">${esc(a.reason)}</small></span>${statusBadge(a.status)}</li>`;
    }).join("")}</ul>` : `<p class="text-muted small">No appointments yet.</p>`}
    <h6>Bills (${bills.length})</h6>
    ${bills.length ? `<ul class="list-group">${bills.map(b =>
      `<li class="list-group-item d-flex justify-content-between align-items-center">
        <span>${esc(b.number)} • ${prettyDate(b.date)}</span>
        <span>${fmtRs(billTotal(b))} ${statusBadge(b.status)}</span></li>`
    ).join("")}</ul>` : `<p class="text-muted small">No bills yet.</p>`}`;
  openModal("patientDetailModal");
}

/* ================= 6. DOCTORS ================= */
function renderDoctors() {
  const q = (document.getElementById("doctorSearch").value || "").toLowerCase().trim();
  const spec = document.getElementById("doctorSpecialtyFilter").value;
  const status = document.getElementById("doctorStatusFilter").value;
  const rows = db.doctors.filter(d => {
    const matchQ = !q || d.name.toLowerCase().includes(q);
    const matchS = !spec || d.specialty === spec;
    const matchSt = !status || d.status === status;
    return matchQ && matchS && matchSt;
  });
  const grid = document.getElementById("doctorsGrid");
  if (!rows.length) {
    grid.innerHTML = `<div class="col-12"><div class="alert alert-light text-center text-muted">No doctors found. Try a different search or add a new doctor.</div></div>`;
    return;
  }
  grid.innerHTML = rows.map(d => {
    const initials = d.name.replace(/^Dr\.\s*/i, "").split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase();
    const apptCount = db.appointments.filter(a => a.doctorId === d.id && a.status === "Scheduled").length;
    return `<div class="col-12 col-md-6 col-xl-4">
      <div class="card doctor-card h-100">
        <div class="card-body">
          <div class="d-flex gap-3 align-items-start">
            <div class="avatar-circle">${esc(initials)}</div>
            <div class="flex-grow-1">
              <h6 class="mb-0">${esc(d.name)}</h6>
              <span class="badge bg-teal">${esc(d.specialty)}</span>
              <span class="badge ${d.status === "Available" ? "bg-success" : "bg-warning text-dark"} ms-1">${esc(d.status)}</span>
            </div>
          </div>
          <ul class="list-unstyled small mt-3 mb-0">
            <li><i class="bi bi-telephone me-1"></i> ${esc(d.phone)}</li>
            <li><i class="bi bi-cash-coin me-1"></i> Consultation fee: <strong>${fmtRs(d.fee)}</strong></li>
            <li><i class="bi bi-calendar-week me-1"></i> Available: ${esc((d.days || []).join(", ") || "—")}</li>
            <li><i class="bi bi-calendar-check me-1"></i> ${apptCount} upcoming appointment(s)</li>
          </ul>
        </div>
        <div class="card-footer bg-transparent d-flex gap-2">
          <button class="btn btn-sm btn-outline-secondary flex-fill" data-action="doctor-edit" data-id="${d.id}"><i class="bi bi-pencil me-1"></i> Edit</button>
          <button class="btn btn-sm btn-outline-danger flex-fill" data-action="doctor-delete" data-id="${d.id}"><i class="bi bi-trash me-1"></i> Delete</button>
        </div>
      </div>
    </div>`;
  }).join("");
}

function openDoctorModal(doctor) {
  const form = document.getElementById("doctorForm");
  form.reset();
  form.classList.remove("was-validated");
  document.getElementById("doctorDaysError").hidden = true;
  document.getElementById("doctorModalTitle").textContent = doctor ? "Edit Doctor" : "Add Doctor";
  document.getElementById("doctorId").value = doctor ? doctor.id : "";
  document.getElementById("doctorName").value = doctor ? doctor.name : "";
  document.getElementById("doctorSpecialty").value = doctor ? doctor.specialty : "";
  document.getElementById("doctorFee").value = doctor ? doctor.fee : "";
  document.getElementById("doctorPhone").value = doctor ? doctor.phone : "";
  document.getElementById("doctorStatus").value = doctor ? doctor.status : "Available";
  document.querySelectorAll("#doctorDays input[type=checkbox]").forEach(cb => {
    cb.checked = doctor ? (doctor.days || []).includes(cb.value) : ["Mon", "Tue", "Wed", "Thu", "Fri"].includes(cb.value);
  });
  openModal("doctorModal");
}

function saveDoctor(e) {
  e.preventDefault();
  const form = document.getElementById("doctorForm");
  const phone = document.getElementById("doctorPhone").value.trim();
  const phoneOk = validPhone(phone);
  const days = [...document.querySelectorAll("#doctorDays input[type=checkbox]:checked")].map(cb => cb.value);
  document.getElementById("doctorPhone").classList.toggle("is-invalid", !phoneOk);
  document.getElementById("doctorDaysError").hidden = days.length > 0;
  if (!form.checkValidity() || !phoneOk || days.length === 0) {
    form.classList.add("was-validated");
    return;
  }
  const id = document.getElementById("doctorId").value;
  const data = {
    name: document.getElementById("doctorName").value.trim(),
    specialty: document.getElementById("doctorSpecialty").value,
    fee: Number(document.getElementById("doctorFee").value),
    phone,
    status: document.getElementById("doctorStatus").value,
    days
  };
  if (id) {
    Object.assign(doctorById(id), data);
    showToast("Doctor updated successfully.");
  } else {
    db.doctors.push({ id: nextId("D"), ...data });
    showToast("Doctor added successfully.");
  }
  saveDb();
  hideModal("doctorModal");
  renderAll();
}

function deleteDoctor(id) {
  const d = doctorById(id);
  if (!d) return;
  const linked = db.appointments.filter(a => a.doctorId === id && a.status === "Scheduled").length;
  showConfirm(
    `Delete ${d.name}? ${linked ? `They still have ${linked} scheduled appointment(s), which will also be removed.` : "They have no scheduled appointments."}`,
    () => {
      db.doctors = db.doctors.filter(x => x.id !== id);
      db.appointments = db.appointments.filter(a => a.doctorId !== id);
      db.bills = db.bills.filter(b => b.doctorId !== id);
      saveDb();
      renderAll();
      showToast("Doctor deleted.", "info");
    }
  );
}

/* ================= 7. APPOINTMENTS ================= */
function fillSelect(el, items, placeholder) {
  el.innerHTML = `<option value="">${placeholder}</option>` +
    items.map(it => `<option value="${esc(it.value)}">${esc(it.label)}</option>`).join("");
}

function openAppointmentModal() {
  const form = document.getElementById("appointmentForm");
  form.reset();
  form.classList.remove("was-validated");
  document.getElementById("apptDoctorInfo").hidden = true;
  fillSelect(document.getElementById("apptPatient"),
    db.patients.map(p => ({ value: p.id, label: `${p.name} (${p.age} yrs, ${p.disease})` })),
    "Select patient…");
  fillSelect(document.getElementById("apptDoctor"),
    db.doctors.map(d => ({ value: d.id, label: `${d.name} — ${d.specialty} (${fmtRs(d.fee)})` })),
    "Select doctor…");
  const timeSel = document.getElementById("apptTime");
  timeSel.innerHTML = `<option value="">Select time…</option>` +
    TIME_SLOTS.map(t => `<option value="${t}">${t}</option>`).join("");
  document.getElementById("apptDate").value = dateStr(0);
  document.getElementById("apptDate").min = dateStr(0);
  openModal("appointmentModal");
}

function updateDoctorInfo() {
  const d = doctorById(document.getElementById("apptDoctor").value);
  const info = document.getElementById("apptDoctorInfo");
  if (!d) { info.hidden = true; return; }
  info.hidden = false;
  info.className = "alert small mb-0 " + (d.status === "Available" ? "alert-info" : "alert-warning");
  info.innerHTML = `<strong>${esc(d.name)}</strong> — ${esc(d.specialty)} • Fee ${fmtRs(d.fee)} • ` +
    `Available: ${esc(d.days.join(", "))}` +
    (d.status !== "Available" ? ` • <strong>Currently on leave</strong> — you can still book, but please confirm first.` : "");
}

function saveAppointment(e) {
  e.preventDefault();
  const form = document.getElementById("appointmentForm");
  const date = document.getElementById("apptDate").value;
  const dateOk = date && date >= dateStr(0);
  document.getElementById("apptDate").classList.toggle("is-invalid", !dateOk);
  if (!form.checkValidity() || !dateOk) {
    form.classList.add("was-validated");
    return;
  }
  const doctorId = document.getElementById("apptDoctor").value;
  const time = document.getElementById("apptTime").value;
  // Double-booking guard: same doctor, same date + time, still scheduled
  const clash = db.appointments.find(a =>
    a.doctorId === doctorId && a.date === date && a.time === time && a.status === "Scheduled");
  if (clash) {
    const d = doctorById(doctorId);
    showToast(`${d ? d.name : "Doctor"} is already booked at ${time} on ${prettyDate(date)}. Pick another slot.`, "error");
    return;
  }
  db.appointments.push({
    id: nextId("A"),
    patientId: document.getElementById("apptPatient").value,
    doctorId,
    date,
    time,
    reason: document.getElementById("apptReason").value.trim(),
    status: "Scheduled"
  });
  saveDb();
  hideModal("appointmentModal");
  renderAll();
  showToast("Appointment booked successfully.");
}

function renderAppointments() {
  const status = document.getElementById("apptStatusFilter").value;
  const date = document.getElementById("apptDateFilter").value;
  const q = (document.getElementById("apptSearch").value || "").toLowerCase().trim();
  const rows = db.appointments.filter(a => {
    const p = patientById(a.patientId), d = doctorById(a.doctorId);
    const matchS = !status || a.status === status;
    const matchD = !date || a.date === date;
    const matchQ = !q || (p && p.name.toLowerCase().includes(q)) || (d && d.name.toLowerCase().includes(q));
    return matchS && matchD && matchQ;
  }).slice().sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const body = document.getElementById("appointmentsBody");
  if (!rows.length) {
    body.innerHTML = `<tr><td colspan="7" class="text-center text-muted py-4">No appointments found.</td></tr>`;
  } else {
    body.innerHTML = rows.map(a => {
      const p = patientById(a.patientId), d = doctorById(a.doctorId);
      const actions = a.status === "Scheduled"
        ? `<button class="btn btn-sm btn-success" data-action="appt-complete" data-id="${a.id}" title="Mark completed"><i class="bi bi-check-lg"></i></button>
           <button class="btn btn-sm btn-outline-secondary" data-action="appt-cancel" data-id="${a.id}" title="Cancel"><i class="bi bi-x-lg"></i></button>`
        : "";
      const billBtn = a.status === "Completed"
        ? `<button class="btn btn-sm btn-outline-primary" data-action="appt-bill" data-id="${a.id}" title="Create bill"><i class="bi bi-receipt"></i></button>` : "";
      return `<tr>
        <td>${prettyDate(a.date)}</td><td>${esc(a.time)}</td>
        <td>${esc(p ? p.name : "—")}</td><td>${esc(d ? d.name : "—")}</td>
        <td class="d-none d-md-table-cell"><small>${esc(a.reason)}</small></td>
        <td>${statusBadge(a.status)}</td>
        <td class="text-end text-nowrap">${billBtn}${actions}
          <button class="btn btn-sm btn-outline-danger" data-action="appt-delete" data-id="${a.id}" title="Delete"><i class="bi bi-trash"></i></button></td>
      </tr>`;
    }).join("");
  }
  document.getElementById("appointmentsCount").textContent =
    `Showing ${rows.length} of ${db.appointments.length} appointments`;
}

function setAppointmentStatus(id, status) {
  const a = apptById(id);
  if (!a) return;
  a.status = status;
  saveDb();
  renderAll();
  showToast(status === "Completed" ? "Appointment marked as completed." : "Appointment cancelled.", status === "Completed" ? "success" : "info");
}

function deleteAppointment(id) {
  const a = apptById(id);
  if (!a) return;
  const p = patientById(a.patientId);
  showConfirm(`Delete this appointment (${p ? p.name : ""}, ${prettyDate(a.date)} ${a.time})?`, () => {
    db.appointments = db.appointments.filter(x => x.id !== id);
    saveDb();
    renderAll();
    showToast("Appointment deleted.", "info");
  });
}

/* ================= 8. BILLING ================= */
// Draft line items while the bill modal is open.
let billDraftItems = [];

function renderBillItems() {
  const body = document.getElementById("billItemsBody");
  if (!billDraftItems.length) {
    body.innerHTML = `<tr><td colspan="3" class="text-muted small">No items yet — add a consultation fee or a test below.</td></tr>`;
  } else {
    body.innerHTML = billDraftItems.map((it, i) => `<tr>
      <td>${esc(it.desc)}</td><td>${fmtRs(it.amount)}</td>
      <td><button type="button" class="btn btn-sm btn-outline-danger" data-item-index="${i}" title="Remove item"><i class="bi bi-x-lg"></i></button></td>
    </tr>`).join("");
  }
  updateBillTotal();
}

function updateBillTotal() {
  const subtotal = billDraftItems.reduce((s, it) => s + Number(it.amount || 0), 0);
  const discount = Math.max(0, Number(document.getElementById("billDiscount").value || 0));
  document.getElementById("billTotalLabel").textContent = fmtRs(Math.max(0, subtotal - discount));
}

function openBillModal(fromApptId) {
  const form = document.getElementById("billForm");
  form.reset();
  form.classList.remove("was-validated");
  document.getElementById("billDiscount").value = 0;
  document.getElementById("billDate").value = dateStr(0);
  billDraftItems = [];
  fillSelect(document.getElementById("billPatient"),
    db.patients.map(p => ({ value: p.id, label: `${p.name} (${p.disease})` })), "Select patient…");
  fillSelect(document.getElementById("billDoctor"),
    db.doctors.map(d => ({ value: d.id, label: `${d.name} — ${d.specialty}` })), "Select doctor…");
  const completed = db.appointments.filter(a => a.status === "Completed");
  fillSelect(document.getElementById("billAppt"),
    completed.map(a => {
      const p = patientById(a.patientId), d = doctorById(a.doctorId);
      return { value: a.id, label: `${prettyDate(a.date)} — ${p ? p.name : "?"} with ${d ? d.name : "?"}` };
    }), "— Standalone bill —");
  if (fromApptId) {
    document.getElementById("billAppt").value = fromApptId;
    applyBillAppointment();
  }
  renderBillItems();
  openModal("billModal");
}

function applyBillAppointment() {
  const a = apptById(document.getElementById("billAppt").value);
  if (!a) return;
  const d = doctorById(a.doctorId);
  document.getElementById("billPatient").value = a.patientId;
  document.getElementById("billDoctor").value = a.doctorId;
  document.getElementById("billDate").value = dateStr(0);
  billDraftItems = d
    ? [{ desc: `Consultation — ${d.specialty}`, amount: d.fee }]
    : [];
  renderBillItems();
  showToast("Consultation fee auto-filled from the doctor.", "info");
}

function saveBill(e) {
  e.preventDefault();
  const form = document.getElementById("billForm");
  if (!form.checkValidity() || billDraftItems.length === 0) {
    form.classList.add("was-validated");
    if (billDraftItems.length === 0) showToast("Add at least one line item to the bill.", "error");
    return;
  }
  const discount = Math.max(0, Number(document.getElementById("billDiscount").value || 0));
  const subtotal = billDraftItems.reduce((s, it) => s + Number(it.amount || 0), 0);
  if (discount > subtotal) {
    showToast("Discount cannot be more than the bill total.", "error");
    return;
  }
  db.bills.push({
    id: nextId("B"),
    number: nextBillNumber(),
    date: document.getElementById("billDate").value,
    patientId: document.getElementById("billPatient").value,
    doctorId: document.getElementById("billDoctor").value,
    appointmentId: document.getElementById("billAppt").value || null,
    items: billDraftItems.map(it => ({ desc: it.desc, amount: Number(it.amount) })),
    discount,
    status: document.getElementById("billStatus").value
  });
  saveDb();
  hideModal("billModal");
  renderAll();
  showToast("Bill saved successfully.");
}

function renderBills() {
  const status = document.getElementById("billStatusFilter").value;
  const date = document.getElementById("billDateFilter").value;
  const q = (document.getElementById("billSearch").value || "").toLowerCase().trim();
  const rows = db.bills.filter(b => {
    const p = patientById(b.patientId);
    const matchS = !status || b.status === status;
    const matchD = !date || b.date === date;
    const matchQ = !q || (p && p.name.toLowerCase().includes(q)) || b.number.toLowerCase().includes(q);
    return matchS && matchD && matchQ;
  }).slice().sort((a, b) => b.date.localeCompare(a.date));
  const body = document.getElementById("billsBody");
  if (!rows.length) {
    body.innerHTML = `<tr><td colspan="7" class="text-center text-muted py-4">No bills found.</td></tr>`;
  } else {
    body.innerHTML = rows.map(b => {
      const p = patientById(b.patientId), d = doctorById(b.doctorId);
      return `<tr>
        <td><strong>${esc(b.number)}</strong></td><td>${prettyDate(b.date)}</td>
        <td>${esc(p ? p.name : "—")}</td><td class="d-none d-md-table-cell">${esc(d ? d.name : "—")}</td>
        <td class="text-end"><strong>${fmtRs(billTotal(b))}</strong></td>
        <td>${statusBadge(b.status)}</td>
        <td class="text-end text-nowrap">
          <button class="btn btn-sm btn-outline-primary" data-action="bill-view" data-id="${b.id}" title="View / print"><i class="bi bi-eye"></i></button>
          ${b.status === "Unpaid" ? `<button class="btn btn-sm btn-success" data-action="bill-pay" data-id="${b.id}" title="Mark as paid"><i class="bi bi-check-lg"></i> Paid</button>` : ""}
          <button class="btn btn-sm btn-outline-danger" data-action="bill-delete" data-id="${b.id}" title="Delete"><i class="bi bi-trash"></i></button>
        </td>
      </tr>`;
    }).join("");
  }
  const total = rows.reduce((s, b) => s + billTotal(b), 0);
  document.getElementById("billsCount").textContent =
    `Showing ${rows.length} of ${db.bills.length} bills • Total of shown: ${fmtRs(total)}`;
}

function viewBill(id) {
  const b = billById(id);
  if (!b) return;
  const p = patientById(b.patientId), d = doctorById(b.doctorId);
  const subtotal = b.items.reduce((s, it) => s + Number(it.amount || 0), 0);
  document.getElementById("billViewBody").innerHTML = `
    <div class="text-center mb-3">
      <h5 class="mb-0 text-teal">🏥 CarePlus Hospital</h5>
      <small class="text-muted">Rahim Yar Khan, Pakistan • Phone: 068-1234567</small>
    </div>
    <dl class="row small">
      <dt class="col-4">Bill No.</dt><dd class="col-8">${esc(b.number)}</dd>
      <dt class="col-4">Date</dt><dd class="col-8">${prettyDate(b.date)}</dd>
      <dt class="col-4">Patient</dt><dd class="col-8">${esc(p ? p.name : "—")}</dd>
      <dt class="col-4">Doctor</dt><dd class="col-8">${esc(d ? d.name : "—")}</dd>
      <dt class="col-4">Status</dt><dd class="col-8">${statusBadge(b.status)}</dd>
    </dl>
    <table class="table table-sm">
      <thead><tr><th>Description</th><th class="text-end">Amount</th></tr></thead>
      <tbody>${b.items.map(it => `<tr><td>${esc(it.desc)}</td><td class="text-end">${fmtRs(it.amount)}</td></tr>`).join("")}</tbody>
      <tfoot>
        <tr><td>Subtotal</td><td class="text-end">${fmtRs(subtotal)}</td></tr>
        <tr><td>Discount</td><td class="text-end">− ${fmtRs(b.discount)}</td></tr>
        <tr><th>Total</th><th class="text-end">${fmtRs(billTotal(b))}</th></tr>
      </tfoot>
    </table>`;
  // Remember which bill is open, for the Print button
  document.getElementById("btnPrintBill").dataset.billId = b.id;
  openModal("billViewModal");
}

function printBill(id) {
  const b = billById(id);
  if (!b) return;
  const p = patientById(b.patientId), d = doctorById(b.doctorId);
  const subtotal = b.items.reduce((s, it) => s + Number(it.amount || 0), 0);
  document.getElementById("printArea").innerHTML = `
    <div style="text-align:center; margin-bottom:16px;">
      <h2 style="margin:0;">🏥 CarePlus Hospital</h2>
      <p style="margin:0;">Rahim Yar Khan, Pakistan • Phone: 068-1234567</p>
      <hr>
    </div>
    <p><strong>Bill No:</strong> ${esc(b.number)} &nbsp;|&nbsp; <strong>Date:</strong> ${prettyDate(b.date)} &nbsp;|&nbsp; <strong>Status:</strong> ${esc(b.status)}</p>
    <p><strong>Patient:</strong> ${esc(p ? p.name : "—")} &nbsp;|&nbsp; <strong>Doctor:</strong> ${esc(d ? d.name : "—")}</p>
    <table>
      <thead><tr><th>Description</th><th style="text-align:right;">Amount</th></tr></thead>
      <tbody>${b.items.map(it => `<tr><td>${esc(it.desc)}</td><td style="text-align:right;">${fmtRs(it.amount)}</td></tr>`).join("")}</tbody>
      <tfoot>
        <tr><td>Subtotal</td><td style="text-align:right;">${fmtRs(subtotal)}</td></tr>
        <tr><td>Discount</td><td style="text-align:right;">− ${fmtRs(b.discount)}</td></tr>
        <tr><td><strong>Total</strong></td><td style="text-align:right;"><strong>${fmtRs(billTotal(b))}</strong></td></tr>
      </tfoot>
    </table>
    <p style="margin-top:24px; font-size:12px;">Thank you for visiting CarePlus Hospital. Get well soon!</p>`;
  window.print();
}

function markBillPaid(id) {
  const b = billById(id);
  if (!b) return;
  b.status = "Paid";
  saveDb();
  renderAll();
  showToast(`Bill ${b.number} marked as paid.`);
}

function deleteBill(id) {
  const b = billById(id);
  if (!b) return;
  showConfirm(`Delete bill ${b.number} (${fmtRs(billTotal(b))})?`, () => {
    db.bills = db.bills.filter(x => x.id !== id);
    saveDb();
    renderAll();
    showToast("Bill deleted.", "info");
  });
}

function exportBillsCsv() {
  const header = ["Bill No", "Date", "Patient", "Doctor", "Items", "Discount (Rs)", "Total (Rs)", "Status"];
  const lines = [header.join(",")];
  db.bills.forEach(b => {
    const p = patientById(b.patientId), d = doctorById(b.doctorId);
    const items = b.items.map(it => `${it.desc} (${it.amount})`).join("; ");
    const row = [b.number, b.date, p ? p.name : "", d ? d.name : "", items, b.discount, billTotal(b), b.status];
    lines.push(row.map(v => `"${String(v).replace(/"/g, '""')}"`).join(","));
  });
  downloadFile(lines.join("\n"), "careplus-bills.csv", "text/csv");
  showToast("Bills exported as CSV.");
}

/* ================= 9. DATA TOOLS ================= */
function downloadFile(content, filename, mime) {
  const blob = new Blob([content], { type: mime });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function exportJson() {
  downloadFile(JSON.stringify(db, null, 2), "careplus-backup.json", "application/json");
  showToast("Backup downloaded (JSON).");
}

function importJsonFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      if (!parsed || !Array.isArray(parsed.patients) || !Array.isArray(parsed.doctors) ||
          !Array.isArray(parsed.appointments) || !Array.isArray(parsed.bills)) {
        throw new Error("bad shape");
      }
      db = parsed;
      db.seq = Number(db.seq) || 100;
      saveDb();
      renderAll();
      showToast("Backup restored successfully.");
    } catch (e) {
      showToast("That file is not a valid CarePlus backup.", "error");
    }
  };
  reader.readAsText(file);
}

function resetDemoData() {
  showConfirm("Reset everything back to the original demo data? Your current patients, doctors, appointments and bills will be replaced.", () => {
    localStorage.removeItem(STORAGE_KEY);
    db = seedDb();
    saveDb();
    renderAll();
    showToast("Demo data has been reset.", "info");
  });
}

/* ================= 10. INIT — wire every button ================= */
document.addEventListener("DOMContentLoaded", () => {
  db = loadDb() || seedDb();
  saveDb();

  /* --- Navigation --- */
  document.querySelectorAll(".sidebar-nav .nav-link").forEach(link => {
    link.addEventListener("click", e => {
      e.preventDefault();
      showPage(link.dataset.page);
    });
  });

  /* --- Dashboard --- */
  document.getElementById("btnDashBook").addEventListener("click", () => {
    showPage("appointments");
    openAppointmentModal();
  });

  /* --- Patients --- */
  document.getElementById("btnAddPatient").addEventListener("click", () => openPatientModal(null));
  document.getElementById("patientForm").addEventListener("submit", savePatient);
  ["patientSearch", "patientGenderFilter", "patientBloodFilter"].forEach(id =>
    document.getElementById(id).addEventListener("input", renderPatients));

  /* --- Doctors --- */
  document.getElementById("btnAddDoctor").addEventListener("click", () => openDoctorModal(null));
  document.getElementById("doctorForm").addEventListener("submit", saveDoctor);
  ["doctorSearch", "doctorSpecialtyFilter", "doctorStatusFilter"].forEach(id =>
    document.getElementById(id).addEventListener("input", renderDoctors));

  /* --- Appointments --- */
  document.getElementById("btnAddAppointment").addEventListener("click", openAppointmentModal);
  document.getElementById("appointmentForm").addEventListener("submit", saveAppointment);
  document.getElementById("apptDoctor").addEventListener("change", updateDoctorInfo);
  ["apptStatusFilter", "apptDateFilter", "apptSearch"].forEach(id =>
    document.getElementById(id).addEventListener("input", renderAppointments));

  /* --- Billing --- */
  document.getElementById("btnAddBill").addEventListener("click", () => openBillModal(null));
  document.getElementById("billForm").addEventListener("submit", saveBill);
  document.getElementById("billAppt").addEventListener("change", applyBillAppointment);
  document.getElementById("billDiscount").addEventListener("input", updateBillTotal);
  document.getElementById("btnExportBillsCsv").addEventListener("click", exportBillsCsv);
  ["billStatusFilter", "billDateFilter", "billSearch"].forEach(id =>
    document.getElementById(id).addEventListener("input", renderBills));

  /* --- Bill line items (add / remove) --- */
  document.getElementById("btnAddItem").addEventListener("click", () => {
    const desc = document.getElementById("newItemDesc").value.trim();
    const amount = Number(document.getElementById("newItemAmount").value);
    if (!desc || !amount || amount <= 0) {
      showToast("Enter an item description and an amount above Rs 0.", "error");
      return;
    }
    billDraftItems.push({ desc, amount });
    document.getElementById("newItemDesc").value = "";
    document.getElementById("newItemAmount").value = "";
    renderBillItems();
  });
  document.getElementById("billItemsBody").addEventListener("click", e => {
    const btn = e.target.closest("[data-item-index]");
    if (!btn) return;
    billDraftItems.splice(Number(btn.dataset.itemIndex), 1);
    renderBillItems();
  });

  /* --- Bill view / print --- */
  document.getElementById("btnPrintBill").addEventListener("click", e => {
    printBill(e.currentTarget.dataset.billId);
  });

  /* --- Confirm modal --- */
  document.getElementById("btnConfirmYes").addEventListener("click", () => {
    hideModal("confirmModal");
    if (confirmCallback) { const cb = confirmCallback; confirmCallback = null; cb(); }
  });

  /* --- Data tools --- */
  document.getElementById("btnExportJson").addEventListener("click", exportJson);
  document.getElementById("btnImportJson").addEventListener("click", () => document.getElementById("importFile").click());
  document.getElementById("importFile").addEventListener("change", e => {
    importJsonFile(e.target.files[0]);
    e.target.value = ""; // allow re-importing the same file later
  });
  document.getElementById("btnResetData").addEventListener("click", resetDemoData);

  /* --- One delegated handler for all row action buttons --- */
  document.addEventListener("click", e => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const { action, id } = btn.dataset;
    if (action === "patient-view") viewPatient(id);
    else if (action === "patient-edit") openPatientModal(patientById(id));
    else if (action === "patient-delete") deletePatient(id);
    else if (action === "doctor-edit") openDoctorModal(doctorById(id));
    else if (action === "doctor-delete") deleteDoctor(id);
    else if (action === "appt-complete") setAppointmentStatus(id, "Completed");
    else if (action === "appt-cancel") setAppointmentStatus(id, "Cancelled");
    else if (action === "appt-bill") openBillModal(id);
    else if (action === "appt-delete") deleteAppointment(id);
    else if (action === "bill-view") viewBill(id);
    else if (action === "bill-pay") markBillPaid(id);
    else if (action === "bill-delete") deleteBill(id);
  });

  renderAll();
});
