import React, { useState, useEffect, useRef } from 'react';
import ForceGraph2D from 'react-force-graph-2d';
import { useTheme } from '../context/ThemeContext.tsx';
import { Download, Filter, Network, Loader2 } from 'lucide-react';

interface GraphNode {
  id: string;
  type: 'scammer_number' | 'mule_account' | 'victim_report' | 'device_fingerprint';
  label: string;
  cluster_id: string;
  risk_score: number;
  // force-graph fields added dynamically
  x?: number;
  y?: number;
}

interface GraphEdge {
  source: string | { id: string };
  target: string | { id: string };
  relationship: string;
}

const STATIC_FALLBACK_NODES: any[] = [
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

const STATIC_FALLBACK_LINKS: any[] = [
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

const NetworkGraph: React.FC = () => {
  const { theme } = useTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const [data, setData] = useState<{ nodes: GraphNode[]; links: GraphEdge[] }>({ nodes: [], links: [] });
  const [filteredData, setFilteredData] = useState<{ nodes: GraphNode[]; links: GraphEdge[] }>({ nodes: [], links: [] });
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [selectedCluster, setSelectedCluster] = useState<string>('all');
  const [dimensions, setDimensions] = useState({ width: 800, height: 500 });
  const [loading, setLoading] = useState(true);

  // Measure size of parent div to make canvas fully responsive
  useEffect(() => {
    const handleResize = () => {
      if (containerRef.current) {
        setDimensions({
          width: containerRef.current.clientWidth,
          height: Math.max(500, window.innerHeight - 300)
        });
      }
    };

    window.addEventListener('resize', handleResize);
    // Trigger initial size measurement after a tiny timeout to let layout settle
    const timer = setTimeout(handleResize, 100);

    return () => {
      window.removeEventListener('resize', handleResize);
      clearTimeout(timer);
    };
  }, []);

  // Fetch nodes and edges
  useEffect(() => {
    const fetchGraph = async () => {
      try {
        const res = await fetch('./api/network-graph');
        if (res.ok) {
          const raw = await res.json();
          // Map edges to links for react-force-graph-2d
          const links = raw.edges.map((e: any) => ({
            source: e.source,
            target: e.target,
            relationship: e.relationship
          }));
          setData({ nodes: raw.nodes, links });
          setFilteredData({ nodes: raw.nodes, links });
        } else {
          throw new Error('API request failed');
        }
      } catch (err) {
        console.warn('Failed to fetch network graph, loading static fallback:', err);
        const nodes = STATIC_FALLBACK_NODES as GraphNode[];
        const links = STATIC_FALLBACK_LINKS as GraphEdge[];
        setData({ nodes, links });
        setFilteredData({ nodes, links });
      } finally {
        setLoading(false);
      }
    };
    fetchGraph();
  }, []);

  // Handle filtering
  useEffect(() => {
    if (selectedCluster === 'all') {
      setFilteredData(data);
    } else {
      const nodes = data.nodes.filter(n => n.cluster_id === selectedCluster);
      const nodeIds = new Set(nodes.map(n => n.id));
      const links = data.links.filter(
        l => {
          const sId = typeof l.source === 'object' ? (l.source as any).id : l.source;
          const tId = typeof l.target === 'object' ? (l.target as any).id : l.target;
          return nodeIds.has(sId) && nodeIds.has(tId);
        }
      );
      setFilteredData({ nodes, links });
    }
  }, [selectedCluster, data]);

  // Export Case Intelligence File
  const handleExportIntel = () => {
    if (!selectedNode) return;
    
    // Gather all linked connections
    const links = data.links.filter(l => {
      const sId = typeof l.source === 'object' ? (l.source as any).id : l.source;
      const tId = typeof l.target === 'object' ? (l.target as any).id : l.target;
      return sId === selectedNode.id || tId === selectedNode.id;
    });

    const intelPackage = {
      caseFileHeader: {
        investigationId: `INTEL-${selectedNode.id.toUpperCase()}-${Date.now().toString().slice(-4)}`,
        classification: 'RESTRICTED // LAW ENFORCEMENT INTERNAL USE ONLY',
        compiledAt: new Date().toISOString(),
        verifiedPlatform: 'ShieldWire Cybercrime Cell'
      },
      targetProfile: {
        nodeId: selectedNode.id,
        nodeType: selectedNode.type,
        identifierLabel: selectedNode.label,
        assignedCluster: selectedNode.cluster_id,
        calculatedRiskScore: `${selectedNode.risk_score}/100`,
        threatClassification: selectedNode.risk_score >= 80 ? 'CRITICAL RISK TARGET' : 'MEDIUM INCIDENT NODE'
      },
      linkedNetworkAdjacency: links.map(l => {
        const sId = typeof l.source === 'object' ? (l.source as any).id : l.source;
        const tId = typeof l.target === 'object' ? (l.target as any).id : l.target;
        const targetNodeId = sId === selectedNode.id ? tId : sId;
        const targetNode = data.nodes.find(n => n.id === targetNodeId);
        return {
          connectedNode: targetNode?.label || targetNodeId,
          nodeType: targetNode?.type || 'unknown',
          relationshipDirection: sId === selectedNode.id ? 'OUTGOING' : 'INCOMING',
          relationshipType: l.relationship
        };
      })
    };

    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(intelPackage, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `ShieldWire_Intelligence_${selectedNode.id}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const getNodeColor = (type: string) => {
    switch (type) {
      case 'scammer_number':
        return '#EF4444'; // Red
      case 'mule_account':
        return '#F59E0B'; // Orange/Amber
      case 'device_fingerprint':
        return '#8B5CF6'; // Violet
      case 'victim_report':
        return '#3B82F6'; // Blue
      default:
        return '#94A3B8';
    }
  };

  const getNodeTypeLabel = (type: string) => {
    return type.toUpperCase().replace('_', ' ');
  };

  const clusters = ['all', 'Cluster A', 'Cluster B', 'Cluster C'];

  // Check linked nodes for details panel
  const getLinkedNodes = (nodeId: string) => {
    return data.links.filter(l => {
      const sId = typeof l.source === 'object' ? (l.source as any).id : l.source;
      const tId = typeof l.target === 'object' ? (l.target as any).id : l.target;
      return sId === nodeId || tId === nodeId;
    }).map(l => {
      const sId = typeof l.source === 'object' ? (l.source as any).id : l.source;
      const tId = typeof l.target === 'object' ? (l.target as any).id : l.target;
      const otherId = sId === nodeId ? tId : sId;
      const otherNode = data.nodes.find(n => n.id === otherId);
      return {
        id: otherId,
        label: otherNode?.label || otherId,
        type: otherNode?.type || 'unknown',
        relationship: l.relationship
      };
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h2 className="font-sans text-3xl font-bold tracking-tight text-brand-navy dark:text-white">
            Fraud Network Graph Intelligence
          </h2>
          <p className="mt-2 text-slate-600 dark:text-slate-400">
            Investigate relational data linkages mapping scam calls, active mule accounts, hardware IDs, and citizen complaint entries.
          </p>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-3 bg-white dark:bg-slate-800 p-2 rounded-xl border border-slate-200 dark:border-slate-700 w-full sm:w-auto">
          <Filter className="h-4 w-4 text-slate-400" />
          <span className="text-xs font-semibold text-slate-500 font-mono uppercase">Filter Ring:</span>
          <select
            value={selectedCluster}
            onChange={(e) => setSelectedCluster(e.target.value)}
            className="rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-2 py-1 text-xs text-slate-800 dark:text-slate-200 focus:outline-none"
          >
            {clusters.map(c => (
              <option key={c} value={c}>
                {c === 'all' ? 'All Suspected Rings' : c}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Graph Canvas Panel (Left 3 cols) */}
        <div className="lg:col-span-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm relative" ref={containerRef}>
          {/* Legend Overlay */}
          <div className="absolute top-4 left-4 z-20 bg-white/90 dark:bg-slate-950/90 p-4 rounded-xl border border-slate-200 dark:border-slate-800 text-xs shadow-sm space-y-2 backdrop-blur-sm">
            <span className="block font-mono font-bold text-[10px] text-slate-400 uppercase tracking-wider mb-2">Node Typology</span>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-[#EF4444] inline-block"></span>
              <span className="text-slate-700 dark:text-slate-350">Scammer Phone No.</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-[#F59E0B] inline-block"></span>
              <span className="text-slate-700 dark:text-slate-350">Mule Bank Account</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-[#8B5CF6] inline-block"></span>
              <span className="text-slate-700 dark:text-slate-350">Hardware IMEI/Fingerprint</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-[#3B82F6] inline-block"></span>
              <span className="text-slate-700 dark:text-slate-350">Victim Report</span>
            </div>
          </div>

          {loading ? (
            <div className="h-[500px] flex flex-col items-center justify-center text-slate-400 dark:text-slate-500">
              <Loader2 className="h-8 w-8 animate-spin text-brand-teal mb-2" />
              <p className="text-sm font-mono">Assembling node networks...</p>
            </div>
          ) : (
            <div className="w-full h-full min-h-[500px]">
              <ForceGraph2D
                graphData={filteredData}
                width={dimensions.width}
                height={dimensions.height}
                backgroundColor={theme === 'dark' ? '#0B1120' : '#FFFFFF'}
                nodeColor={node => getNodeColor(node.type)}
                nodeVal={node => Math.max(3, (node.risk_score / 15))}
                nodeLabel={node => `${node.label} (${getNodeTypeLabel(node.type)})`}
                linkLabel={link => link.relationship}
                linkWidth={1.5}
                linkColor={() => theme === 'dark' ? '#334155' : '#E2E8F0'}
                linkDirectionalArrowLength={4}
                linkDirectionalArrowRelPos={1}
                onNodeClick={(node) => setSelectedNode(node as GraphNode)}
                nodeCanvasObject={(node: any, ctx, globalScale) => {
                  const label = node.label;
                  const fontSize = 12 / globalScale;
                  ctx.font = `${fontSize}px Fira Code, monospace`;
                  const textWidth = ctx.measureText(label).width;
                  const bckgDimensions = [textWidth, fontSize].map(v => v + fontSize * 0.4);

                  // Draw Node circle
                  ctx.beginPath();
                  ctx.arc(node.x, node.y, Math.max(3, node.risk_score / 15), 0, 2 * Math.PI, false);
                  ctx.fillStyle = getNodeColor(node.type);
                  ctx.fill();

                  // Draw Ring around selected
                  if (selectedNode && selectedNode.id === node.id) {
                    ctx.beginPath();
                    ctx.arc(node.x, node.y, Math.max(3, node.risk_score / 15) + 3, 0, 2 * Math.PI, false);
                    ctx.strokeStyle = '#0EA5A5';
                    ctx.lineWidth = 1.5;
                    ctx.stroke();
                  }

                  // Only render labels when zoomed in to avoid clutter
                  if (globalScale > 1.2) {
                    ctx.fillStyle = theme === 'dark' ? 'rgba(15, 23, 42, 0.75)' : 'rgba(255, 255, 255, 0.85)';
                    ctx.fillRect(node.x - bckgDimensions[0] / 2, node.y - bckgDimensions[1] / 2 - 12, bckgDimensions[0], bckgDimensions[1]);

                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillStyle = theme === 'dark' ? '#F8FAFC' : '#0F172A';
                    ctx.fillText(label, node.x, node.y - 12);
                  }
                }}
              />
            </div>
          )}
        </div>

        {/* Sidebar Details Drawer (Right 1 col) */}
        <div className="lg:col-span-1">
          {selectedNode ? (
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-6 rounded-2xl shadow-sm h-full flex flex-col justify-between">
              <div className="space-y-5">
                {/* Node Title Header */}
                <div>
                  <span className="text-[10px] font-mono font-bold text-slate-400 dark:text-slate-500 uppercase">
                    Node Metadata Profile
                  </span>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white truncate">
                    {selectedNode.label}
                  </h3>
                  <span className="inline-block mt-1.5 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                    {getNodeTypeLabel(selectedNode.type)}
                  </span>
                </div>

                {/* Score and Cluster info */}
                <div className="grid grid-cols-2 gap-4 border-y border-slate-200 dark:border-slate-700 py-4">
                  <div>
                    <span className="block text-[10px] text-slate-400 dark:text-slate-500 uppercase font-mono font-bold">
                      Calculated Risk
                    </span>
                    <strong className={`text-xl font-mono font-bold ${
                      selectedNode.risk_score >= 80 ? 'text-brand-red' : 'text-amber-500'
                    }`}>
                      {selectedNode.risk_score}%
                    </strong>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-400 dark:text-slate-500 uppercase font-mono font-bold">
                      Scam Ring
                    </span>
                    <strong className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                      {selectedNode.cluster_id}
                    </strong>
                  </div>
                </div>

                {/* Connection Links */}
                <div>
                  <h4 className="text-xs font-mono font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                    Network Adjacency:
                  </h4>
                  <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                    {getLinkedNodes(selectedNode.id).map((link, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-lg text-xs"
                      >
                        <div className="flex justify-between items-center text-[10px] text-slate-400 font-mono font-bold mb-1">
                          <span className="uppercase text-brand-teal">
                            {link.relationship.replace(/_/g, ' ')}
                          </span>
                          <span className="uppercase">
                            {getNodeTypeLabel(link.type)}
                          </span>
                        </div>
                        <div className="text-slate-850 dark:text-slate-200 font-semibold truncate">
                          {link.label}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="pt-4 border-t border-slate-200 dark:border-slate-700 mt-6 space-y-3">
                <button
                  onClick={handleExportIntel}
                  className="w-full py-2 bg-brand-navy dark:bg-brand-teal text-white rounded-lg text-xs font-bold shadow hover:bg-slate-900 dark:hover:bg-teal-600 flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export Intelligence Package</span>
                </button>
                <button
                  onClick={() => setSelectedNode(null)}
                  className="w-full py-2 border border-slate-250 dark:border-slate-650 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
                >
                  Deselect Target Node
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-800/30 border border-slate-200 dark:border-slate-750 p-8 rounded-2xl text-center flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 h-full py-16">
              <Network className="h-10 w-10 text-slate-350 dark:text-slate-600 mb-3 animate-pulse" />
              <h4 className="text-sm font-bold text-slate-600 dark:text-slate-400 mb-1">
                Awaiting Node Selection
              </h4>
              <p className="text-xs max-w-[200px]">
                Click on any node in the force graph to inspect links, threat vectors, and download intelligence files.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default NetworkGraph;
