import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.resolve(__dirname, '../shieldwire.db');
const db = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

export function initDb() {
  console.log(`Initializing SQLite database at: ${dbPath}`);

  // Create tables
  db.exec(`
    CREATE TABLE IF NOT EXISTS fraud_checks (
      id TEXT PRIMARY KEY,
      timestamp TEXT NOT NULL,
      input_text TEXT NOT NULL,
      verdict TEXT NOT NULL,
      confidence_score INTEGER NOT NULL,
      red_flags TEXT NOT NULL,
      recommended_actions TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS currency_scans (
      id TEXT PRIMARY KEY,
      timestamp TEXT NOT NULL,
      image_url TEXT NOT NULL,
      authenticity_score INTEGER NOT NULL,
      verdict TEXT NOT NULL,
      feature_checks TEXT NOT NULL,
      explanation TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS crime_events (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      city TEXT NOT NULL,
      severity TEXT NOT NULL,
      timestamp TEXT NOT NULL,
      description TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS network_nodes (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      label TEXT NOT NULL,
      cluster_id TEXT NOT NULL,
      risk_score INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS network_edges (
      source TEXT NOT NULL,
      target TEXT NOT NULL,
      relationship TEXT NOT NULL,
      PRIMARY KEY (source, target, relationship)
    );

    CREATE TABLE IF NOT EXISTS case_reports (
      id TEXT PRIMARY KEY,
      case_id TEXT UNIQUE NOT NULL,
      linked_fraud_check_id TEXT,
      summary TEXT NOT NULL,
      status TEXT NOT NULL,
      submitted_at TEXT NOT NULL,
      FOREIGN KEY(linked_fraud_check_id) REFERENCES fraud_checks(id) ON DELETE SET NULL
    );
  `);

  seedData();
}

function seedData() {
  // Check if seeded already
  const rowCount = db.prepare('SELECT COUNT(*) as count FROM crime_events').get() as { count: number };
  if (rowCount.count > 0) {
    console.log('Database already initialized and seeded.');
    return;
  }

  console.log('Seeding mock data for ShieldWire...');

  // 1. Seed Crime Events (Indian Hotspots)
  const crimeEvents = [
    {
      id: 'evt-1',
      type: 'digital_arrest',
      lat: 19.0760,
      lng: 72.8777,
      city: 'Mumbai',
      severity: 'high',
      timestamp: '2026-07-15T10:30:00Z',
      description: 'Senior citizen defrauded of ₹45 Lakhs by scammers posing as CBI officials threatening immediate arrest over fake drug package.'
    },
    {
      id: 'evt-2',
      type: 'upi_fraud',
      lat: 28.7041,
      lng: 77.1025,
      city: 'Delhi',
      severity: 'medium',
      timestamp: '2026-07-14T14:20:00Z',
      description: 'Phishing scam involving fake electricity bill payment requests via UPI links. Multiple victims reported in Dwarka.'
    },
    {
      id: 'evt-3',
      type: 'counterfeit',
      lat: 12.9716,
      lng: 77.5946,
      city: 'Bengaluru',
      severity: 'high',
      timestamp: '2026-07-15T09:15:00Z',
      description: 'Counterfeit detection squad seized ₹5.2 Lakhs in high-quality fake ₹500 notes from a retail distribution agent near Majestic.'
    },
    {
      id: 'evt-4',
      type: 'digital_arrest',
      lat: 17.3850,
      lng: 78.4867,
      city: 'Hyderabad',
      severity: 'high',
      timestamp: '2026-07-13T17:45:00Z',
      description: 'IT professional forced into a 36-hour "digital arrest" via Skype, coerced into transferring ₹12 Lakhs to dummy accounts.'
    },
    {
      id: 'evt-5',
      type: 'upi_fraud',
      lat: 18.5204,
      lng: 73.8567,
      city: 'Pune',
      severity: 'low',
      timestamp: '2026-07-12T11:00:00Z',
      description: 'Fake OLX buyer QR code scam. Victim lost ₹25,000 trying to receive payment for a listed washing machine.'
    },
    {
      id: 'evt-6',
      type: 'other',
      lat: 26.9124,
      lng: 75.7873,
      city: 'Jaipur',
      severity: 'medium',
      timestamp: '2026-07-14T08:00:00Z',
      description: 'Part-time job telegram scam. Victims promised high returns for liking YouTube videos, then forced into task deposits.'
    },
    {
      id: 'evt-7',
      type: 'counterfeit',
      lat: 22.5726,
      lng: 88.3639,
      city: 'Kolkata',
      severity: 'medium',
      timestamp: '2026-07-11T13:40:00Z',
      description: 'Bank teller flagged three suspicious ₹500 notes with missing micro-print and identical serial numbers.'
    },
    {
      id: 'evt-8',
      type: 'digital_arrest',
      lat: 26.8467,
      lng: 80.9462,
      city: 'Lucknow',
      severity: 'high',
      timestamp: '2026-07-15T15:00:00Z',
      description: 'Retired professor targeted by fake TRAI helpline impersonators claiming his Aadhaar was used for illegal SIM cards.'
    },
    {
      id: 'evt-9',
      type: 'upi_fraud',
      lat: 23.0225,
      lng: 72.5714,
      city: 'Ahmedabad',
      severity: 'medium',
      timestamp: '2026-07-10T16:50:00Z',
      description: 'Scammer sent ₹10 via UPI to establish trust, then sent a fake "money received" screenshot request to reverse ₹15,000.'
    },
    {
      id: 'evt-10',
      type: 'digital_arrest',
      lat: 30.7333,
      lng: 76.7794,
      city: 'Chandigarh',
      severity: 'high',
      timestamp: '2026-07-13T10:10:00Z',
      description: 'Digital arrest attempt targeting a local businesswoman. Scammers posed as Mumbai Police Customs Division.'
    }
  ];

  const insertEvent = db.prepare(`
    INSERT INTO crime_events (id, type, lat, lng, city, severity, timestamp, description)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const event of crimeEvents) {
    insertEvent.run(event.id, event.type, event.lat, event.lng, event.city, event.severity, event.timestamp, event.description);
  }

  // 2. Seed Network Nodes
  // Clusters:
  // Cluster A - Fake CBI Call Ring
  // Cluster B - UPI Mule Network
  // Cluster C - FICN (Counterfeit) Distribution
  const networkNodes = [
    // Cluster A: Fake CBI Ring
    { id: 'node-A1', type: 'scammer_number', label: '+91 98765 12345', cluster_id: 'Cluster A', risk_score: 95 },
    { id: 'node-A2', type: 'scammer_number', label: '+91 99887 76655', cluster_id: 'Cluster A', risk_score: 88 },
    { id: 'node-A3', type: 'mule_account', label: 'SBI AC-2049583920', cluster_id: 'Cluster A', risk_score: 92 },
    { id: 'node-A4', type: 'mule_account', label: 'HDFC AC-9948573620', cluster_id: 'Cluster A', risk_score: 89 },
    { id: 'node-A5', type: 'victim_report', label: 'Report #CBI-492', cluster_id: 'Cluster A', risk_score: 40 },
    { id: 'node-A6', type: 'victim_report', label: 'Report #CBI-839', cluster_id: 'Cluster A', risk_score: 40 },
    { id: 'node-A7', type: 'device_fingerprint', label: 'IMEI: 358294857392810', cluster_id: 'Cluster A', risk_score: 90 },

    // Cluster B: UPI Mule Network
    { id: 'node-B1', type: 'mule_account', label: 'ICICI VPA: pay.scam@okaxis', cluster_id: 'Cluster B', risk_score: 98 },
    { id: 'node-B2', type: 'mule_account', label: 'Paytm VPA: refund.help@paytm', cluster_id: 'Cluster B', risk_score: 94 },
    { id: 'node-B3', type: 'scammer_number', label: '+91 88776 55443', cluster_id: 'Cluster B', risk_score: 85 },
    { id: 'node-B4', type: 'victim_report', label: 'Report #UPI-109', cluster_id: 'Cluster B', risk_score: 30 },
    { id: 'node-B5', type: 'victim_report', label: 'Report #UPI-220', cluster_id: 'Cluster B', risk_score: 30 },
    { id: 'node-B6', type: 'device_fingerprint', label: 'IMEI: 864930294857620', cluster_id: 'Cluster B', risk_score: 82 },

    // Cluster C: FICN Distribution Ring
    { id: 'node-C1', type: 'mule_account', label: 'PNB AC-10394857630', cluster_id: 'Cluster C', risk_score: 87 },
    { id: 'node-C2', type: 'scammer_number', label: '+91 77665 44332', cluster_id: 'Cluster C', risk_score: 91 },
    { id: 'node-C3', type: 'device_fingerprint', label: 'IMEI: 493029485762934', cluster_id: 'Cluster C', risk_score: 93 },
    { id: 'node-C4', type: 'victim_report', label: 'Report #FICN-003', cluster_id: 'Cluster C', risk_score: 50 },
    { id: 'node-C5', type: 'victim_report', label: 'Report #FICN-012', cluster_id: 'Cluster C', risk_score: 50 }
  ];

  const insertNode = db.prepare(`
    INSERT INTO network_nodes (id, type, label, cluster_id, risk_score)
    VALUES (?, ?, ?, ?, ?)
  `);

  for (const node of networkNodes) {
    insertNode.run(node.id, node.type, node.label, node.cluster_id, node.risk_score);
  }

  // 3. Seed Network Edges
  const networkEdges = [
    // Cluster A connections
    { source: 'node-A1', target: 'node-A3', relationship: 'transferred_to' },
    { source: 'node-A2', target: 'node-A3', relationship: 'transferred_to' },
    { source: 'node-A1', target: 'node-A7', relationship: 'used_device' },
    { source: 'node-A2', target: 'node-A7', relationship: 'used_device' },
    { source: 'node-A5', target: 'node-A1', relationship: 'flagged_scammer' },
    { source: 'node-A6', target: 'node-A2', relationship: 'flagged_scammer' },
    { source: 'node-A3', target: 'node-A4', relationship: 'mule_split_transfer' },

    // Cluster B connections
    { source: 'node-B3', target: 'node-B6', relationship: 'used_device' },
    { source: 'node-B1', target: 'node-B6', relationship: 'associated_with' },
    { source: 'node-B2', target: 'node-B6', relationship: 'associated_with' },
    { source: 'node-B4', target: 'node-B1', relationship: 'sent_payment_to' },
    { source: 'node-B5', target: 'node-B2', relationship: 'sent_payment_to' },

    // Cluster C connections
    { source: 'node-C2', target: 'node-C3', relationship: 'used_device' },
    { source: 'node-C1', target: 'node-C3', relationship: 'associated_with' },
    { source: 'node-C4', target: 'node-C2', relationship: 'sourced_counterfeit_from' },
    { source: 'node-C5', target: 'node-C1', relationship: 'deposited_mule_account' }
  ];

  const insertEdge = db.prepare(`
    INSERT INTO network_edges (source, target, relationship)
    VALUES (?, ?, ?)
  `);

  for (const edge of networkEdges) {
    insertEdge.run(edge.source, edge.target, edge.relationship);
  }

  console.log('Seeding completed successfully.');
}

export default db;
