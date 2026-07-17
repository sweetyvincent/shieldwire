# Technical Architecture Dossier: ShieldWire

**Project Name:** ShieldWire — Real-Time Cyber Crime & Trust Analytics  
**Version:** 1.2.0  
**Author:** Antigravity Coding Assistant  
**Date:** July 17, 2026  
**Security Classification:** RESTRICTED // LAW ENFORCEMENT & PUBLIC SAFETY CODES  

---

## 1. Executive Summary & Problem Context

ShieldWire is a proactive Digital Public Safety Intelligence Platform designed to counter the industrialized rise of cybercrime, digital arrest scams, UPI refund fraud, and Fake Indian Currency Notes (FICN). 

Historically, public safety agencies acted reactively *after* scams succeeded. ShieldWire shifts this paradigm toward real-time prediction and point-of-contact warning mechanisms by converging:
1. **NLP Impersonation Classification** for citizen call/message logs.
2. **Computer Vision Forensic Audit** for currency banknotes.
3. **Graph AI Stacking** to cluster scam numbers, device IMEIs, and money mule accounts.
4. **Geospatial Intelligence** for live tactical patrol dispatch.

---

## 2. System Architecture

Below is the conceptual architecture mapping data coordinates from point-of-contact to relational intelligence.

```mermaid
graph TD
    A[Citizen Chat Scan Input] -->|POST /api/fraud-check| B[Express Gateway Server]
    C[Field Officer Banknote Photo] -->|POST /api/currency-scan| B
    B -->|Groq API / Jimp Metrics| D[AI Verification Pipeline]
    D -->|Write logs & events| E[(SQLite Database)]
    E -->|Fetch clusters| F[Graph AI Analyzer]
    E -->|Fetch markers| G[Geospatial Heatmap Loader]
    F -->|D3 Force-Directed| H[Network Graph UI]
    G -->|Leaflet Mapping| I[Crime Map UI]
    B -->|Generate docket| J[Case Report Exporter]
```

---

## 3. Database Schema Specifications

The SQLite database (`shieldwire.db`) runs migrations and automatic data seeding on backend server bootup.

### 3.1 Table: `scam_scans`
Holds transcript history scanned by citizens.
* `id` (TEXT, PRIMARY KEY) — Scan UUID.
* `timestamp` (TEXT) — ISO timestamp.
* `input_text` (TEXT) — Raw call/message transcript.
* `verdict` (TEXT) — `safe`, `suspicious`, `high_risk`.
* `confidence_score` (INTEGER) — Risk probability (0-100).
* `red_flags` (TEXT) — JSON string array of warning markers.
* `recommended_actions` (TEXT) — JSON string array of helplines.

### 3.2 Table: `currency_scans`
Holds counterfeit banknote audits.
* `id` (TEXT, PRIMARY KEY) — Scan UUID.
* `timestamp` (TEXT) — ISO timestamp.
* `image_url` (TEXT) — Captured preview file path.
* `authenticity_score` (INTEGER) — Security validation index (0-100).
* `verdict` (TEXT) — `genuine`, `suspicious`, `likely_counterfeit`.
* `feature_checks` (TEXT) — JSON array checking security threads, watermarks, and serial alignments.
* `explanation` (TEXT) — Forensic notes.

### 3.3 Table: `crime_events`
Stores coordinates used in geospatial map plots.
* `id` (TEXT, PRIMARY KEY) — Incident ID.
* `type` (TEXT) — `digital_arrest`, `upi_fraud`, `counterfeit`, `other`.
* `lat` (REAL) — Latitude.
* `lng` (REAL) — Longitude.
* `city` (TEXT) — Municipal region name.
* `severity` (TEXT) — `low`, `medium`, `high`.
* `timestamp` (TEXT) — Incident report time.
* `description` (TEXT) — Incident details.

---

## 4. Unified API Specifications

### 4.1 Post Chat Scan
* **Endpoint:** `POST /api/fraud-check`
* **Request Payload:**
  ```json
  {
    "text": "This is inspector Vinay from CBI. Your Aadhaar is linked to drug smuggling. Transfer ₹4 Lakhs."
  }
  ```
* **Response Payload:**
  ```json
  {
    "id": "chk-1793502845",
    "timestamp": "2026-07-17T12:00:00Z",
    "inputText": "...",
    "verdict": "high_risk",
    "confidenceScore": 85,
    "redFlags": ["Poses as Authority", "Coerces digital arrest"],
    "recommendedActions": ["Do not transfer funds", "Call 1930 Helpline"]
  }
  ```

### 4.2 Post Banknote Scan
* **Endpoint:** `POST /api/currency-scan`
* **Request Payload:** `Multipart/Form-Data` containing `image` (file/blob) and `demo` (string boolean).
* **Response Payload:**
  ```json
  {
    "id": "scan-1793502890",
    "timestamp": "2026-07-17T12:05:00Z",
    "imageUrl": "./demo-note-500.jpg",
    "authenticityScore": 28,
    "verdict": "likely_counterfeit",
    "featureChecks": [
      { "feature": "Security Thread", "status": "fail" },
      { "feature": "Watermark", "status": "fail" }
    ],
    "explanation": "Security thread lacks color shift properties; watermark boundary lacks intaglio print texture."
  }
  ```

---

## 5. UI/UX & Interactive 3D Mathematics

### 5.1 Interactive Elastic Warp
The background canvas (`Canvas3DBackground.tsx`) translates 3D coordinate orbits into 2D projections. It applies an elastic displacement algorithm when the mouse is on screen:

Let \((px, py)\) be the projected screen position of a node, and \((mx, my)\) be the coordinates of the cursor.
The distance \(d\) between the cursor and the node is:
\[d = \sqrt{(px - mx)^2 + (py - my)^2}\]

If \(d < r_{warp}\) (where \(r_{warp} = 130px\)), the displacement force \(f\) is calculated:
\[f = \frac{r_{warp} - d}{r_{warp}}\]

The node coordinates are shifted:
\[px \leftarrow px + \frac{px - mx}{d} \cdot (f \cdot F_{push})\]
\[py \leftarrow py + \frac{py - my}{d} \cdot (f \cdot F_{push})\]
*(Where \(F_{push} = 38px\) determines the warp elasticity limit)*

---

## 6. Client-Side Serverless Fallbacks

To support static web server host limits (such as GitHub Pages), the client routes all API calls inside `try/catch` wrappers. If the Express database endpoints are unreachable:
1. **Chat transcripts** evaluate using local regex scanning rules directly in the browser, compiling equivalent safety dockets.
2. **Banknote scanner** triggers a live camera capture or demo note, generating the 28% authenticity score and inspection checklists via in-browser simulation.
3. **Map and Network charts** load pre-seeded Indian municipal arrays locally to ensure the dashboards remain fully interactive.
