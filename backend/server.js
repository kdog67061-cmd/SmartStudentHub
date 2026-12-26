"use strict";

const fs = require("node:fs");
const http = require("node:http");
const https = require("node:https");
const os = require("node:os");
const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const express = require("express");
const database = require("./database");

const app = express();
const httpPort = Number(process.env.HTTP_PORT || process.env.PORT || 3000);
const httpsPort = Number(process.env.HTTPS_PORT || 3443);
const frontendDirectory = path.resolve(__dirname, "..");
const indexPath = path.join(frontendDirectory, "index.html");
const localDataDirectory = process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local");
const certificateDirectory = path.join(localDataDirectory, "SmartStudentHub", "certs");
const certificatePath = process.env.TLS_CERT_PATH || path.join(certificateDirectory, "localhost.pem");
const privateKeyPath = process.env.TLS_KEY_PATH || path.join(certificateDirectory, "localhost-key.pem");

function validatePort(port, name) {
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`${name} must be a whole number between 1 and 65535.`);
  }
}

validatePort(httpPort, "HTTP_PORT");
validatePort(httpsPort, "HTTPS_PORT");
if (httpPort === httpsPort) {
  throw new Error("HTTP_PORT and HTTPS_PORT must be different.");
}
if (!fs.existsSync(indexPath)) {
  throw new Error(`Homepage not found: ${indexPath}`);
}

let tlsOptions;
try {
  tlsOptions = {
    cert: fs.readFileSync(certificatePath),
    key: fs.readFileSync(privateKeyPath)
  };
} catch (error) {
  throw new Error(
    `Could not read the local TLS certificate or private key. Generate them with mkcert; expected "${certificatePath}" and "${privateKeyPath}".`,
    { cause: error }
  );
}

function sendFrontendFile(fileName) {
  return (_request, response, next) => {
    response.sendFile(path.join(frontendDirectory, fileName), (error) => {
      if (error) next(error);
    });
  };
}

app.get("/api/health", (_request, response, next) => {
  try {
    const result = database.prepare("SELECT 1 AS ok").get();
    if (result.ok !== 1) {
      throw new Error("SQLite health check returned an unexpected result.");
    }

    response.json({
      status: "ok",
      database: "connected",
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    next(error);
  }
});

app.get("/", sendFrontendFile("index.html"));
app.get("/index.html", sendFrontendFile("index.html"));
app.get("/script.js", sendFrontendFile("script.js"));
app.get("/style.css", sendFrontendFile("style.css"));

app.use((_request, response) => {
  response.status(404).json({ error: "Not found" });
});

app.use((error, _request, response, _next) => {
  console.error("Request failed:", error);
  response.status(500).json({ error: "The server could not complete the request." });
});

const httpsServer = https.createServer(tlsOptions, app);
const httpServer = http.createServer((request, response) => {
  const requestPath = request.url && request.url.startsWith("/") ? request.url : "/";
  response.writeHead(308, {
    Location: `https://localhost:${httpsPort}${requestPath}`
  });
  response.end();
});

httpsServer.listen(httpsPort, "127.0.0.1", () => {
  console.log(`SmartStudentHub HTTPS server running at https://localhost:${httpsPort}`);
});

httpServer.listen(httpPort, "127.0.0.1", () => {
  console.log(`HTTP requests on port ${httpPort} redirect to HTTPS.`);
});

let shuttingDown = false;
function shutDown() {
  if (shuttingDown) return;
  shuttingDown = true;

  httpsServer.close(() => {
    httpServer.close(() => {
      database.close();
      process.exit(0);
    });
  });
}

process.on("SIGINT", shutDown);
process.on("SIGTERM", shutDown);
