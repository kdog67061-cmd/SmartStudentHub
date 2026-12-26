# 🎓 SmartStudentHub

### 🚀 Smart Tools for Smarter Students

SmartStudentHub is a free, student-focused website designed
to make everyday academic tasks easier.

It provides practical tools to help students calculate,
plan, organize, and improve their productivity.

## 🌐 Live Website

🔗 https://kdog67061-cmd.github.io/SmartStudentHub/

## ✨ Features

SmartStudentHub is designed to offer:

- 📊 Percentage Calculator
- 🎓 CGPA Calculator
- 📅 Attendance Calculator
- ⏳ Study Timer
- ✅ To-Do List
- 💰 Expense Tracker
- 🌙 Dark and Light Modes
- 📱 Responsive Design

## 💻 Technologies Used

- HTML5 - Website structure
- CSS3 - Styling and animations
- JavaScript - Interactive functionality
- GitHub Pages - Website hosting
- Visual Studio Code - Development environment

## 🎯 Project Objectives

1. Provide useful tools for students.
2. Make academic calculations easier.
3. Improve student productivity.
4. Create a simple and accessible user experience.
5. Continue developing new educational features.

## 📂

## Run the backend locally over HTTPS

The Express server serves the existing homepage at `/` from the project root.
The website's design, browser tasks, expenses, and localStorage data are not
changed. SQLite continues to be stored in `backend\data\smartstudenthub.sqlite`.

### Requirements

- Node.js (version 20 or newer) and npm
- [mkcert](https://github.com/FiloSottile/mkcert) to create and trust a local
  development certificate

### Install and trust the local certificate on Windows

1. Open PowerShell. Install mkcert with WinGet if it is not already installed:
   ```powershell
   winget install --id FiloSottile.mkcert --exact
   ```
2. Close and reopen PowerShell, then install mkcert's local development
   certificate authority in the current Windows user's trust store:
   ```powershell
   mkcert -install
   ```
   Approve the Windows trust prompt if one appears. This trusts mkcert's local
   development CA; it does not disable TLS certificate verification.
3. Generate a certificate for localhost and loopback addresses. The certificate
   and private key are saved outside the project under your local app data:
   ```powershell
   $certDirectory = Join-Path $env:LOCALAPPDATA 'SmartStudentHub\certs'
   New-Item -ItemType Directory -Force -Path $certDirectory
   mkcert -cert-file (Join-Path $certDirectory 'localhost.pem') `
     -key-file (Join-Path $certDirectory 'localhost-key.pem') `
     localhost 127.0.0.1 ::1
   ```

The server reads those default certificate paths automatically. If you choose
different paths, set `TLS_CERT_PATH` and `TLS_KEY_PATH` in `backend\.env`.
`backend\certs\` is ignored as an additional safeguard if you intentionally
store local development certificates inside the repository.

### Start the server

1. Open a new PowerShell terminal in the project folder.
2. Create the local environment file only if it does not already exist. This
   avoids replacing any settings in your existing `backend\.env`:
   ```powershell
   if (-not (Test-Path backend\.env)) {
     Copy-Item backend\.env.example backend\.env
   }
   ```
3. If the previous backend is still running in another terminal, stop it there
   with `Ctrl+C` so its HTTP server releases port 3000.
4. Install dependencies if needed, then start the server:
   ```powershell
   Set-Location backend
   npm.cmd install
   npm.cmd start
   ```
5. Open <https://localhost:3443>. The browser should show the site with a
   trusted local certificate.

### Test HTTPS and the HTTP redirect

Test the SQLite-backed health endpoint over HTTPS:

```powershell
Invoke-RestMethod https://localhost:3443/api/health
```

The result should contain `"status":"ok"` and `"database":"connected"`.
Confirm HTTP redirects to HTTPS:

```powershell
curl.exe -I http://localhost:3000/
```

The response should be `308 Permanent Redirect` with a `Location` beginning
with `https://localhost:3443/`. The same redirect applies to
`http://localhost:3000/api/health`.

### Backend files

- `backend\package.json` lists Express, SQLite, dotenv, and the start command.
- `backend\.env.example` shows the HTTP and HTTPS ports and SQLite database path.
- `backend\server.js` serves the homepage and its assets, exposes the health
  endpoint over HTTPS, and redirects HTTP requests to HTTPS.
- `backend\database.js` opens the SQLite database and enables write-ahead
  logging.

No authentication or application secret is used yet. Keep any future
server-side secrets in `backend\.env`; never put secrets in frontend files.
The existing ignore rules exclude that file and generated database data from Git.
