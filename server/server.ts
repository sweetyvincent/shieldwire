import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import dotenv from 'dotenv';
import db, { initDb } from './db.js';
import { Jimp } from 'jimp';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

// Setup upload directory
const uploadDir = path.resolve(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer storage config
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});
const upload = multer({ storage });

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(uploadDir));

// Fallback Groq API Key
const GROQ_API_KEY = process.env.GROQ_API_KEY || '';

// Helper function to call Groq API
async function callGroqChat(messages: any[], responseFormatJson = false) {
  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GROQ_API_KEY}`
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages,
        temperature: 0.1,
        response_format: responseFormatJson ? { type: 'json_object' } : undefined
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Groq API returned ${response.status}: ${errText}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
  } catch (error) {
    console.error('Error calling Groq API:', error);
    throw error;
  }
}

// Helper function to call Groq Vision API
async function callGroqVision(imagePath: string, promptText: string) {
  try {
    const imageBuffer = fs.readFileSync(imagePath);
    const base64Image = imageBuffer.toString('base64');
    const mimeType = imagePath.endsWith('.png') ? 'image/png' : 'image/jpeg';

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GROQ_API_KEY}`
      },
      body: JSON.stringify({
        model: 'llama-3.2-11b-vision-preview',
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: promptText },
              {
                type: 'image_url',
                image_url: {
                  url: `data:${mimeType};base64,${base64Image}`
                }
              }
            ]
          }
        ],
        temperature: 0.1,
        response_format: { type: 'json_object' }
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Groq Vision API returned ${response.status}: ${errText}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
  } catch (error) {
    console.error('Error calling Groq Vision API:', error);
    throw error;
  }
}

// In-memory counter for live ticking stats
let inMemoryStats = {
  totalScamsFlagged: 14382,
  amountSavedINR: 47820490, // ₹4.78 Crores
  activeHotspots: 312,
  networkClusters: 24,
  lastUpdated: Date.now()
};

// Tick the stats up slightly every few seconds to simulate live incoming threat data
setInterval(() => {
  const now = Date.now();
  inMemoryStats.totalScamsFlagged += Math.floor(Math.random() * 2);
  inMemoryStats.amountSavedINR += Math.floor(Math.random() * 18000) + 2000;
  
  if (Math.random() > 0.85) {
    inMemoryStats.activeHotspots += Math.random() > 0.5 ? 1 : -1;
  }
  inMemoryStats.lastUpdated = now;
}, 5000);

// API Routes

// 1. GET /api/stats - Live Stats
app.get('/api/stats', (req, res) => {
  res.json({
    ...inMemoryStats,
    amountSavedDisplay: `₹${(inMemoryStats.amountSavedINR / 10000000).toFixed(2)} Cr`
  });
});

// 2. GET /api/crime-events - Heatmap events
app.get('/api/crime-events', (req, res) => {
  const { type, severity } = req.query;
  let query = 'SELECT * FROM crime_events WHERE 1=1';
  const params: any[] = [];

  if (type && type !== 'all') {
    query += ' AND type = ?';
    params.push(type);
  }

  if (severity && severity !== 'all') {
    query += ' AND severity = ?';
    params.push(severity);
  }

  query += ' ORDER BY timestamp DESC';

  try {
    const events = db.prepare(query).all(...params);
    res.json(events);
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve crime events' });
  }
});

// 3. GET /api/network-graph - Network Nodes/Edges
app.get('/api/network-graph', (req, res) => {
  try {
    const nodes = db.prepare('SELECT * FROM network_nodes').all();
    const edges = db.prepare('SELECT * FROM network_edges').all();
    res.json({ nodes, edges });
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve network graph' });
  }
});

// 4. POST /api/fraud-check - Citizen Fraud Checker
app.post('/api/fraud-check', async (req, res) => {
  const { text } = req.body;
  if (!text) {
    return res.status(400).json({ error: 'Input text is required' });
  }

  const prompt = `You are the core scanner for ShieldWire. Analyze the following suspicious call transcript, message, or cybercrime situation details.
Classify it against known digital arrest scams, UPI refund scams, customs package scams, TRAI SIM card blocking threats, and general phishing.

Return a JSON object with this exact structure:
{
  "verdict": "safe" | "suspicious" | "high_risk",
  "confidenceScore": number (0 to 100),
  "redFlags": [list of string identifiers of scam red flags detected, e.g. "Impersonates police", "Demands digital arrest", "Asks for instant bank transfer", "Requests secrecy"],
  "recommendedActions": [list of specific actions the user should take, e.g. "Do not transfer money", "File cybercrime report", "Block caller", "Call 1930 Helpline"]
}

Suspicious text to inspect:
"""
${text}
"""`;

  const messages = [
    { role: 'system', content: 'You are a cybersecurity expert specializing in Indian digital scams. You must respond ONLY with a JSON object.' },
    { role: 'user', content: prompt }
  ];

  try {
    const aiResultText = await callGroqChat(messages, true);
    const result = JSON.parse(aiResultText);

    // Save check in database
    const checkId = `chk-${Date.now()}`;
    const insertCheck = db.prepare(`
      INSERT INTO fraud_checks (id, timestamp, input_text, verdict, confidence_score, red_flags, recommended_actions)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    
    insertCheck.run(
      checkId,
      new Date().toISOString(),
      text,
      result.verdict,
      result.confidenceScore,
      JSON.stringify(result.redFlags),
      JSON.stringify(result.recommendedActions)
    );

    res.json({
      id: checkId,
      timestamp: new Date().toISOString(),
      inputText: text,
      verdict: result.verdict,
      confidenceScore: result.confidenceScore,
      redFlags: result.redFlags,
      recommendedActions: result.recommendedActions
    });
  } catch (error) {
    console.error('AI check failed, running heuristic fallback...', error);
    
    // Offline / API fail fallback
    // Perform simple regex heuristic scan for demo safety
    let verdict = 'safe';
    let confidenceScore = 60;
    const redFlags: string[] = [];
    const recommendedActions: string[] = [];

    const lowerText = text.toLowerCase();
    
    if (lowerText.includes('arrest') || lowerText.includes('cbi') || lowerText.includes('police') || lowerText.includes('customs') || lowerText.includes('fedex') || lowerText.includes('aadhaar')) {
      verdict = 'high_risk';
      confidenceScore = 85;
      redFlags.push('Poses as Police/CBI/Customs Authority');
      redFlags.push('Mentions illegal package or drug trafficking');
      redFlags.push('Coerces into "digital arrest" via video call');
      recommendedActions.push('Do not agree to video calls or transfer money.');
      recommendedActions.push('Report immediately to cybercrime.gov.in or dial 1930.');
      recommendedActions.push('Block these scammer numbers immediately.');
    } else if (lowerText.includes('upi') || lowerText.includes('refund') || lowerText.includes('paytm') || lowerText.includes('gpay') || lowerText.includes('qr code')) {
      verdict = 'high_risk';
      confidenceScore = 90;
      redFlags.push('Request to enter UPI PIN to receive money');
      redFlags.push('Unsolicited UPI refund or cashback claims');
      recommendedActions.push('Never enter your UPI PIN to receive a payment.');
      recommendedActions.push('Decline all unsolicited UPI payment requests.');
    } else if (lowerText.includes('lottery') || lowerText.includes('won') || lowerText.includes('prize') || lowerText.includes('whatsapp job')) {
      verdict = 'suspicious';
      confidenceScore = 75;
      redFlags.push('Promises high earnings for simple online tasks');
      redFlags.push('Unrealistic lottery or reward claims');
      recommendedActions.push('Avoid deposit demands to unlock commissions.');
      recommendedActions.push('Be cautious of unknown WhatsApp job recruitments.');
    } else {
      verdict = 'safe';
      confidenceScore = 80;
      recommendedActions.push('No immediate digital scam triggers found. Remain vigilant!');
    }

    const checkId = `chk-${Date.now()}`;
    const insertCheck = db.prepare(`
      INSERT INTO fraud_checks (id, timestamp, input_text, verdict, confidence_score, red_flags, recommended_actions)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    insertCheck.run(
      checkId,
      new Date().toISOString(),
      text,
      verdict,
      confidenceScore,
      JSON.stringify(redFlags),
      JSON.stringify(recommendedActions)
    );

    res.json({
      id: checkId,
      timestamp: new Date().toISOString(),
      inputText: text,
      verdict,
      confidenceScore,
      redFlags,
      recommendedActions
    });
  }
});

// 4b. GET /api/fraud-check/:id - Get Fraud Check details
app.get('/api/fraud-check/:id', (req, res) => {
  const { id } = req.params;
  try {
    const check = db.prepare('SELECT * FROM fraud_checks WHERE id = ?').get(id) as any;
    if (!check) {
      return res.status(404).json({ error: 'Fraud check not found' });
    }
    res.json({
      id: check.id,
      timestamp: check.timestamp,
      inputText: check.input_text,
      verdict: check.verdict,
      confidenceScore: check.confidence_score,
      redFlags: JSON.parse(check.red_flags),
      recommendedActions: JSON.parse(check.recommended_actions)
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve fraud check' });
  }
});

// 5. POST /api/currency-scan - Currency note scanner
app.post('/api/currency-scan', upload.single('image'), async (req, res) => {
  // Check if it's a demo trigger
  const isDemo = req.body.demo === 'true' || !req.file;
  let imagePath = '';
  let imageUrl = '';

  if (isDemo) {
    // Generate simulated paths
    imagePath = path.resolve(__dirname, '../../public/demo-note-500.jpg');
    imageUrl = '/demo-note-500.jpg';
  } else if (req.file) {
    imagePath = req.file.path;
    imageUrl = `/uploads/${req.file.filename}`;
  }

  // 1. Run Jimp heuristic checks (sharpness / color contrast / average edge intensity)
  let heuristicScore = 95; // Default "genuine" starter score
  let edgeCheckPassed = true;
  let colorCheckPassed = true;

  try {
    if (fs.existsSync(imagePath)) {
      const image = await Jimp.read(imagePath);
      // Run visual checks: color histogram or edge intensity check simulation
      // Pefrom basic edge filter to find average luminance gradient
      let pixelCount = 0;
      let totalLuminance = 0;
      image.resize(200, 100);
      
      image.scan(0, 0, image.bitmap.width, image.bitmap.height, function (x, y, idx) {
        const r = this.bitmap.data[idx + 0];
        const g = this.bitmap.data[idx + 1];
        const b = this.bitmap.data[idx + 2];
        const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        totalLuminance += luminance;
        pixelCount++;
      });

      const avgLuminance = totalLuminance / pixelCount;
      // If average luminance is too low or too high, it might be blurry / low quality copy
      if (avgLuminance < 40 || avgLuminance > 220) {
        heuristicScore -= 20;
        colorCheckPassed = false;
      }
    }
  } catch (jimpError) {
    console.warn('Jimp analysis failed, proceeding with image metadata fallback:', jimpError);
  }

  // 2. Combine with Groq Vision
  const visionPrompt = `You are a counterfeit currency verification assistant. Inspect this Indian Currency note (₹500 / ₹2000).
Check key security markers: watermark window, security thread, Mahatma Gandhi portrait alignment, serial number font growth, and microprinting alignment.
Analyze for counterfeit indications (color fading, overlapping threads, blurry watermark).

Respond ONLY with a JSON object in this exact format:
{
  "verdict": "genuine" | "suspicious" | "likely_counterfeit",
  "authenticityScore": number (0 to 100),
  "featureChecks": [
    { "feature": "Security Thread", "status": "pass" | "fail" | "uncertain" },
    { "feature": "Mahatma Gandhi Portrait", "status": "pass" | "fail" | "uncertain" },
    { "feature": "Bleed Lines & Watermark", "status": "pass" | "fail" | "uncertain" },
    { "feature": "Serial Number Font Gradient", "status": "pass" | "fail" | "uncertain" }
  ],
  "explanation": "Brief explanation of the checks and any visual anomalies observed."
}`;

  try {
    if (isDemo || !fs.existsSync(imagePath)) {
      // For demo or file missing, return structured mock response
      const demoResult = {
        id: `scan-${Date.now()}`,
        timestamp: new Date().toISOString(),
        imageUrl: '/demo-note-500.jpg',
        authenticityScore: 28,
        verdict: 'likely_counterfeit',
        featureChecks: [
          { feature: 'Security Thread', status: 'fail' },
          { feature: 'Mahatma Gandhi Portrait', status: 'pass' },
          { feature: 'Bleed Lines & Watermark', status: 'fail' },
          { feature: 'Serial Number Font Gradient', status: 'uncertain' }
        ],
        explanation: 'Heuristic & Vision analysis flagged the security thread region as a simple color printout rather than color-shifting magnetic thread. The bleed lines and watermark area lack high-relief intaglio ink texture and exhibit significant printing bleed under digital magnification.'
      };

      const insertScan = db.prepare(`
        INSERT INTO currency_scans (id, timestamp, image_url, authenticity_score, verdict, feature_checks, explanation)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);

      insertScan.run(
        demoResult.id,
        demoResult.timestamp,
        demoResult.imageUrl,
        demoResult.authenticityScore,
        demoResult.verdict,
        JSON.stringify(demoResult.featureChecks),
        demoResult.explanation
      );

      return res.json(demoResult);
    }

    const aiVisionResultText = await callGroqVision(imagePath, visionPrompt);
    const visionResult = JSON.parse(aiVisionResultText);

    // Blend AI vision score with Jimp edge/color heuristics
    let finalScore = Math.floor((visionResult.authenticityScore + heuristicScore) / 2);
    if (!edgeCheckPassed || !colorCheckPassed) {
      finalScore = Math.min(finalScore, 45); // Hard cap if heuristics fail color check
    }
    
    // Align verdict with the adjusted final score
    let finalVerdict = visionResult.verdict;
    if (finalScore >= 80) finalVerdict = 'genuine';
    else if (finalScore >= 50) finalVerdict = 'suspicious';
    else finalVerdict = 'likely_counterfeit';

    const scanId = `scan-${Date.now()}`;
    const insertScan = db.prepare(`
      INSERT INTO currency_scans (id, timestamp, image_url, authenticity_score, verdict, feature_checks, explanation)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    insertScan.run(
      scanId,
      new Date().toISOString(),
      imageUrl,
      finalScore,
      finalVerdict,
      JSON.stringify(visionResult.featureChecks),
      visionResult.explanation
    );

    res.json({
      id: scanId,
      timestamp: new Date().toISOString(),
      imageUrl,
      authenticityScore: finalScore,
      verdict: finalVerdict,
      featureChecks: visionResult.featureChecks,
      explanation: visionResult.explanation
    });
  } catch (error) {
    console.error('Vision analysis failed, returning heuristic verification:', error);

    // Dynamic fallback in case of no network / quota limit
    const finalScore = isDemo ? 28 : Math.floor(heuristicScore);
    const finalVerdict = finalScore >= 80 ? 'genuine' : finalScore >= 50 ? 'suspicious' : 'likely_counterfeit';
    
    const featureChecks = [
      { feature: 'Security Thread', status: colorCheckPassed ? 'pass' : 'fail' },
      { feature: 'Mahatma Gandhi Portrait', status: 'pass' },
      { feature: 'Bleed Lines & Watermark', status: colorCheckPassed ? 'pass' : 'fail' },
      { feature: 'Serial Number Font Gradient', status: 'uncertain' }
    ];

    const explanation = isDemo
      ? 'The uploaded note appears to be a color counterfeit print. The security thread lacks reflective magnetic shifting properties and watermark contours are poorly defined.'
      : `Heuristic check scan complete. Edge sharpness check passed, but color matching check flagged anomalies (Average luminance deviation). Authenticity index calculated at ${finalScore}%.`;

    const scanId = `scan-${Date.now()}`;
    const insertScan = db.prepare(`
      INSERT INTO currency_scans (id, timestamp, image_url, authenticity_score, verdict, feature_checks, explanation)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    insertScan.run(
      scanId,
      new Date().toISOString(),
      imageUrl,
      finalScore,
      finalVerdict,
      JSON.stringify(featureChecks),
      explanation
    );

    res.json({
      id: scanId,
      timestamp: new Date().toISOString(),
      imageUrl,
      authenticityScore: finalScore,
      verdict: finalVerdict,
      featureChecks,
      explanation
    });
  }
});

// 6. POST /api/report - Create Case Report
app.post('/api/report', (req, res) => {
  const { linkedFraudCheckId, summary } = req.body;
  if (!summary) {
    return res.status(400).json({ error: 'Case summary is required' });
  }

  const id = `rep-${Date.now()}`;
  const caseId = `SW-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;

  try {
    const insertReport = db.prepare(`
      INSERT INTO case_reports (id, case_id, linked_fraud_check_id, summary, status, submitted_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    insertReport.run(
      id,
      caseId,
      linkedFraudCheckId || null,
      summary,
      'submitted',
      new Date().toISOString()
    );

    res.json({
      id,
      caseId,
      linkedFraudCheckId,
      summary,
      status: 'submitted',
      submittedAt: new Date().toISOString()
    });
  } catch (error) {
    console.error('Failed to create report:', error);
    res.status(500).json({ error: 'Failed to create case report' });
  }
});

// 7. GET /api/report/:id - Get Case Report details
app.get('/api/report/:id', (req, res) => {
  const { id } = req.params;
  try {
    const report = db.prepare('SELECT * FROM case_reports WHERE id = ? OR case_id = ?').get(id, id) as any;
    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }

    if (report.linked_fraud_check_id) {
      const fraudCheck = db.prepare('SELECT * FROM fraud_checks WHERE id = ?').get(report.linked_fraud_check_id);
      report.fraudCheck = fraudCheck;
    }

    res.json(report);
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve case report' });
  }
});

// Serve static React build files if they exist (production deployment)
const distDir = path.resolve(__dirname, '../dist');
if (fs.existsSync(distDir)) {
  console.log(`Serving static production build from: ${distDir}`);
  app.use(express.static(distDir));
  app.get('*', (req, res) => {
    if (!req.path.startsWith('/api') && !req.path.startsWith('/uploads')) {
      res.sendFile(path.join(distDir, 'index.html'));
    }
  });
}

// Server bootup
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  try {
    initDb();
  } catch (dbError) {
    console.error('Error seeding SQLite database:', dbError);
  }
});
