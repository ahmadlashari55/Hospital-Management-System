# 🏥 CarePlus Hospital — Management System

**Live demo:** https://ahmadlashari55.github.io/Hospital-Management-System/

> **Note:** The `HospitalManagementSystem/` folder and `.sln` file are the older C# WinForms version, kept for reference. The live product is the web version in this repo (`index.html`, `css/`, `js/`) — a browser-based hospital management system with patients, doctors, appointments and billing, storing data in localStorage with demo data included. Live demo: https://ahmadlashari55.github.io/Hospital-Management-System/

A complete, responsive Hospital Management System built with **HTML, CSS, Bootstrap 5 and vanilla JavaScript** — no frameworks, no build step, no server needed.

This is the modern web rebuild of the old C# WinForms app (which only managed Patients with a hardcoded SQL Server connection on one PC). The web version runs anywhere — desktop, tablet or phone — and can be hosted free on GitHub Pages.

## ✨ Features

- **Dashboard** — total patients, doctors, today's appointments, pending bills + total revenue, today's appointment list, recently added patients.
- **Patients** — full CRUD: name, age (0–120), gender, phone (Pakistani format `03XX-XXXXXXX`), blood group, disease, address, admit date. Search by name/disease, filter by gender and blood group. Detail view shows the patient's appointments and bills.
- **Doctors** — full CRUD: name, specialty (Cardiology, Pediatrics, Orthopedics, General Medicine, Surgery, Dermatology), phone, consultation fee in Rs, availability days, status (Available / On Leave). Search + filters, card layout.
- **Appointments** — book by patient + doctor + date + time slot + reason. Status flow Scheduled → Completed / Cancelled. **Double-booking is blocked** (same doctor, same date + time shows an error). Filter by status, date, or search. Create a bill straight from a completed appointment.
- **Billing** — create a bill from a completed appointment (fee auto-filled) or standalone. Add/remove test & medicine line items, discount, auto total in Rs, Paid/Unpaid status, mark paid, **print bill** (clean print view with hospital header), **export all bills to CSV**.
- **Data tools** — Export all data as a JSON backup, Import a JSON backup, Reset demo data (with confirm).
- **User-friendly throughout** — Bootstrap toasts for every success/error, confirm modal before every delete, inline form validation, responsive tables that never overflow on mobile.

## 📸 Screenshots

![CarePlus Hospital dashboard](screenshots/dashboard.png)

## 📁 Files

| File | What it is |
| --- | --- |
| `index.html` | Single-page app: sidebar + 5 pages + all modals |
| `css/style.css` | Teal hospital theme on top of Bootstrap 5 |
| `js/app.js` | All logic, organised in commented sections |
| `README.md` | This file |

## 🚀 How to Run

No installation needed — just open `index.html` in a browser, or serve the folder:

```bash
cd Hospital-Management-System
python3 -m http.server 8000
```

Then open http://localhost:8000

## 💾 Data

All data is stored in your browser's localStorage (`hms_db_v1`). First load seeds realistic Pakistani demo data: 8 patients, 6 doctors, 10 appointments and 6 bills. Nothing leaves your browser — there is no server and no real patient data.

## 🌐 Live Demo

https://ahmadlashari55.github.io/Hospital-Management-System/ — hosted free on GitHub Pages from this repo.

## 📄 License

MIT — see [LICENSE](LICENSE).
