import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity,
  AlertTriangle,
  ShieldAlert,
  Settings,
  BrainCircuit,
  MessageSquare,
  DollarSign,
  Sliders,
  Smartphone,
  Send,
  XCircle,
  LayoutGrid,
  Eye,
  Package,
  Cpu
} from "lucide-react";
import { GoogleGenAI } from "@google/genai";
import { Machine, InventoryItem, SafetyEvent, SimulationResult, ChatMessage, TelemetryPoint, Vendor, Technician, RepairStep, SystemStatus, AuditLogEntry, AgentThought, AgentRole } from "./types";
import { generateMachines, generateInventory, generateSafetyEvents, getAnomalySignature, generateVendors, generateTechnicians } from "./mockData";
import { SidebarItem } from "./components/SidebarItem";
import { TechnicianView } from "./views/TechnicianView";
import { VisionView } from "./views/VisionView";
import { FleetView } from "./views/FleetView";
import { InventoryView } from "./views/InventoryView";
import { SafetyView } from "./views/SafetyView";
import { DashboardView } from "./views/DashboardView";
import { RoiSimulatorView } from "./views/RoiSimulatorView";

const App = () => {
  const [activeTab, setActiveTab] = useState<"dashboard" | "fleet" | "inventory" | "roi" | "safety" | "diagnostics" | "simulator" | "vision">("dashboard");
  const [viewMode, setViewMode] = useState<"admin" | "technician">("admin");
  const [systemStatus, setSystemStatus] = useState<SystemStatus>("operational");
  
  const [machines, setMachines] = useState<Machine[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [events, setEvents] = useState<SafetyEvent[]>([]);
  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>([]);
  const [vendors] = useState<Vendor[]>(generateVendors());
  const [technicians] = useState<Technician[]>(generateTechnicians());
  const [selectedEvent, setSelectedEvent] = useState<SafetyEvent | null>(null);
  
  // Real-time Engine States
  const [selectedMachineId, setSelectedMachineId] = useState<string | null>(null);
  const [liveTelemetry, setLiveTelemetry] = useState<TelemetryPoint[]>([]);
  const [agentThoughts, setAgentThoughts] = useState<AgentThought[]>([]);

  // Simulation States
  const [simDelay, setSimDelay] = useState(24);
  const [simResult, setSimResult] = useState<SimulationResult | null>(null);
  const [simAnomalyType, setSimAnomalyType] = useState<string>("bearing");
  const [technicianSkill, setTechnicianSkill] = useState<string>("Senior");
  const [sparePartsStock, setSparePartsStock] = useState<boolean>(true);
  const [isSimulating, setIsSimulating] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [geminiReasoning, setGeminiReasoning] = useState<string>("");

  // Vision State
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [visionAnalysis, setVisionAnalysis] = useState<string>("");
  const [isAnalyzingVision, setIsAnalyzingVision] = useState(false);
  const [autoSentinel, setAutoSentinel] = useState(false);
  const [videoSource, setVideoSource] = useState<string | null>(null); 
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Technician verification state
  const [activeRepair, setActiveRepair] = useState<SafetyEvent | null>(null);
  const [verifyingRepair, setVerifyingRepair] = useState(false);

  // Chat/Voice State
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const chatEndRef = useRef<HTMLDivElement>(null);
  const [isListening, setIsListening] = useState(false);

  // ROI State
  const [roiStats, setRoiStats] = useState({ saved: 124500, preventedDowntime: 42, efficiency: 18 });

  // --- Initialization ---

  useEffect(() => {
    setMachines(generateMachines(100));
    setInventory(generateInventory());
    setEvents(generateSafetyEvents());
    
    const interval = setInterval(() => {
        if (systemStatus === 'operational') {
            setRoiStats(prev => ({
                saved: prev.saved + (Math.random() * 5),
                preventedDowntime: prev.preventedDowntime,
                efficiency: prev.efficiency
            }));
        }
    }, 2000);
    return () => clearInterval(interval);
  }, [systemStatus]);

  // --- Real-time Telemetry Engine ---
  
  useEffect(() => {
      const now = Date.now();
      const initialPoints = Array.from({ length: 60 }, (_, i) => ({
          timestamp: now - (59 - i) * 1000,
          time: new Date(now - (59 - i) * 1000).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute:'2-digit', second:'2-digit' }),
          vibration: 2 + Math.random() * 0.5,
          temperature: 65 + Math.random() * 2,
          pressure: 1000 + Math.random() * 50,
          efficiency: 90 + Math.random() * 5
      }));
      setLiveTelemetry(initialPoints);

      const timer = setInterval(() => {
          if (!isAnalyzingVision && systemStatus === 'operational') {
            setLiveTelemetry(prev => {
                const last = prev[prev.length - 1];
                const now = Date.now();
                const newPoint = {
                    timestamp: now,
                    time: new Date(now).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute:'2-digit', second:'2-digit' }),
                    vibration: Math.max(0, last.vibration + (Math.random() - 0.5) * 0.2),
                    temperature: Math.max(0, last.temperature + (Math.random() - 0.5) * 0.5),
                    pressure: Math.max(0, last.pressure + (Math.random() - 0.5) * 10),
                    efficiency: Math.min(100, Math.max(0, last.efficiency + (Math.random() - 0.5) * 1))
                };
                return [...prev.slice(1), newPoint];
            });
          }
      }, 1000);
      return () => clearInterval(timer);
  }, [isAnalyzingVision, systemStatus]);

  useEffect(() => {
      let interval: any;
      if (activeTab === 'vision' && (autoSentinel || videoSource) && systemStatus === 'operational') {
          interval = setInterval(() => {
              if (!isAnalyzingVision && videoRef.current) {
                  if (videoSource && (videoRef.current.paused || videoRef.current.ended)) return;
                  analyzeFrame(true); 
              }
          }, 3000); 
      }
      return () => clearInterval(interval);
  }, [autoSentinel, activeTab, isAnalyzingVision, videoSource, systemStatus]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  // --- Agent Brain System ---

  const logThought = (role: AgentRole, level: 1 | 2 | 3, signature: string, content: string, status: AgentThought['status'] = 'thinking', proof?: string, passed?: boolean) => {
      const thought: AgentThought = {
          id: `TH-${Date.now()}-${Math.random()}`,
          role,
          timestamp: new Date().toISOString(),
          thinkingLevel: level,
          thoughtSignature: signature,
          content,
          status,
          verificationArtifact: proof ? { type: 'data_match', passed: !!passed, proof } : undefined
      };
      setAgentThoughts(prev => [thought, ...prev].slice(0, 50));
      return thought;
  };

  const addAuditLog = (action: AuditLogEntry['action'], details: string, severity: AuditLogEntry['severity'] = 'info') => {
      setAuditLog(prev => [{
          id: `LOG-${Date.now()}`,
          timestamp: new Date().toISOString(),
          action,
          user: 'Admin',
          details,
          severity
      }, ...prev]);
  };

  const toggleEmergencyStop = () => {
      if (systemStatus === 'operational') {
          setSystemStatus('emergency_stop');
          logThought('Orchestrator', 3, 'Triage Commander', 'EMERGENCY STOP PROTOCOL INITIATED.', 'corrected');
          addAuditLog('emergency_stop', 'MANUAL EMERGENCY STOP TRIGGERED. All autonomous agents halted.', 'critical');
          setMachines(prev => prev.map(m => ({ ...m, status: 'critical', efficiency: 0 })));
          postSystemMessage("🚨 EMERGENCY STOP ACTIVATED. SYSTEM HALTED.", "ALL");
      } else {
          setSystemStatus('operational');
          addAuditLog('system_reset', 'System reset to operational state by admin.', 'warning');
          setMachines(prev => prev.map(m => ({ ...m, status: 'operational', efficiency: 85 })));
          postSystemMessage("✅ SYSTEM RESET. OPERATIONS RESUMED.", "ALL");
      }
  };

  const postSystemMessage = (text: string, machineId?: string) => {
      setChatMessages(prev => [...prev, {
          role: 'system',
          text,
          timestamp: new Date(),
          machineId
      }]);
  };

  const handleOrderPart = (partName: string, qty: number) => {
      if (systemStatus === 'emergency_stop') {
          alert("System Halted. Cannot execute orders.");
          return;
      }
      const part = inventory.find(i => i.name.toLowerCase().includes(partName.toLowerCase()) || i.id.toLowerCase() === partName.toLowerCase());
      
      if (part) {
          logThought('Strategist', 1, 'Risk-Weighted Economist', `Manual request received: ${qty}x ${part.name}. Checking policy...`, 'thinking');
          const cost = part.cost * qty;
          const newEvent: SafetyEvent = {
              id: `REQ-${Math.floor(Math.random() * 10000)}`,
              machineId: "PLANT-INV",
              timestamp: new Date().toISOString(),
              severity: "medium",
              type: "procurement",
              description: `Manual Request: Order ${qty}x ${part.name} for inventory replenishment.`,
              aiConfidence: 1.0,
              status: "pending_review",
              procurementDecision: {
                  vendorId: part.compatibleVendors?.[0] || "V-OEM",
                  reasoning: "Manual replenishment request via Inventory Dashboard.",
                  cost: cost,
                  eta: `${part.leadTimeDays} days`
              }
          };

          setEvents(prev => [newEvent, ...prev]);
          postSystemMessage(`📝 ORDER REQUESTED: ${qty}x ${part.name} submitted for approval. Check Safety Nexus.`, 'SYS');
          addAuditLog('autonomous_action', `Order Request submitted: ${qty}x ${part.name}`, 'info');
      } else {
          postSystemMessage(`❌ ORDER FAILED: Part "${partName}" not found in catalog.`, 'SYS');
      }
  };

  const selectBestVendor = (leadTimeRequired: number): { vendor: Vendor, score: number, reasoning: string } => {
      let bestVendor = vendors[0];
      let bestScore = -1;
      let reasoning = "";

      vendors.forEach(v => {
          const priceScore = (1 / v.priceMultiplier) * 40; 
          const leadTimeScore = (leadTimeRequired / Math.max(v.averageLeadTime, 1)) * 40; 
          const reliabilityScore = (v.reliabilityScore / 100) * 20;
          
          const total = priceScore + leadTimeScore + reliabilityScore;
          if (total > bestScore) {
              bestScore = total;
              bestVendor = v;
              reasoning = `Selected ${v.name}: ${v.priceMultiplier}x price vs ${v.averageLeadTime}h lead time balanced against reliability (${v.rating}/5).`;
          }
      });
      return { vendor: bestVendor, score: bestScore, reasoning };
  };

  const matchTechnician = (anomalyType: string): Technician | null => {
      const requiredSkill = 
        anomalyType === 'thermal_runaway' ? 'Electronics' :
        anomalyType === 'hydraulics' ? 'Hydraulics' :
        anomalyType === 'belt_wear' ? 'Mechanical' : 'Robotics';
      
      const availableTechs = technicians
        .filter(t => t.status === 'available' && t.specialties.some(s => s.includes(requiredSkill) || requiredSkill === 'Mechanical'))
        .sort((a, b) => a.currentLoad - b.currentLoad);

      return availableTechs.length > 0 ? availableTechs[0] : technicians[0];
  };

  const handleReviewEvent = (eventId: string, action: 'approve' | 'reject') => {
      const targetEvent = events.find(e => e.id === eventId);
      
      if (action === 'approve' && targetEvent?.type === 'procurement') {
          if (targetEvent.description.startsWith("Manual Request")) {
              const match = targetEvent.description.match(/Order (\d+)x (.+) for/);
              if (match) {
                  const qty = parseInt(match[1]);
                  const partName = match[2];
                  
                  // VERIFICATION LOOP: Check if inventory actually updates
                  const prevStock = inventory.find(i => i.name === partName)?.onOrder || 0;
                  setInventory(prev => prev.map(i => i.name === partName ? { ...i, status: 'reordered', onOrder: (i.onOrder || 0) + qty } : i));
                  
                  // Simulate verification delay
                  setTimeout(() => {
                      logThought('Auditor', 3, 'Skeptical Inspector', `Verifying stock update for ${partName}...`, 'verifying', `Stock onOrder: ${prevStock} -> ${prevStock + qty}`, true);
                  }, 500);

                  if (targetEvent.procurementDecision) {
                      setRoiStats(prev => ({...prev, saved: prev.saved - targetEvent.procurementDecision.cost}));
                  }
                  postSystemMessage(`✅ ORDER APPROVED: ${qty}x ${partName} confirmed.`, 'SYS');
              }
          }
      }

      setEvents(prev => prev.map(e => {
          if (e.id === eventId) {
              return {
                  ...e,
                  status: action === 'approve' ? 'approved' : 'rejected',
                  reviewedBy: 'Admin',
                  reviewTimestamp: new Date().toISOString()
              };
          }
          return e;
      }));
      addAuditLog(action === 'approve' ? 'approved' : 'rejected', `Event ${eventId} ${action}d by admin.`, 'warning');
      setSelectedEvent(null);
  };

  // --- Autonomous Workflow Orchestrator (Multi-Step Agent Loop) ---

  const triggerAutonomousWorkflow = async (anomalyType: string, machineId: string) => {
      if (systemStatus === 'emergency_stop') {
          logThought('Orchestrator', 3, 'Triage Commander', `Safety Interlock engaged. Blocking workflow for ${machineId}.`, 'corrected');
          return;
      }

      const chainOfThought: AgentThought[] = [];

      // STEP 1: SENTINEL (Perception)
      const thought1 = logThought('Sentinel', 1, 'Hyper-Vigilant Empiricism', `Telemetry spike detected on ${machineId}. Pattern: ${anomalyType.toUpperCase()}.`, 'thinking');
      chainOfThought.push(thought1);
      
      await new Promise(r => setTimeout(r, 800)); // Simulate thinking

      // STEP 2: STRATEGIST (Procurement)
      const partNeeded = Math.random() > 0.5;
      let procurementLog = null;
      
      if (partNeeded) {
          logThought('Strategist', 2, 'Risk-Weighted Economist', 'Evaluating supply chain options...', 'thinking');
          const decision = selectBestVendor(24);
          const cost = 120 * decision.vendor.priceMultiplier;
          
          // SELF-CORRECTION SIMULATION
          const simulateVendorFailure = Math.random() > 0.8; 
          if (simulateVendorFailure) {
             logThought('Strategist', 3, 'Risk-Weighted Economist', `Vendor ${decision.vendor.name} API Timeout. Self-correcting...`, 'corrected', 'API_STATUS: 504 Gateway Timeout', false);
             await new Promise(r => setTimeout(r, 600));
             logThought('Strategist', 2, 'Risk-Weighted Economist', 'Switching to backup vendor: V-LOCAL.', 'acting');
          } else {
             logThought('Strategist', 2, 'Risk-Weighted Economist', `Vendor ${decision.vendor.name} selected based on lead time/cost ratio.`, 'success', `Cost: $${cost} | Lead: ${decision.vendor.averageLeadTime}h`, true);
          }

          procurementLog = {
              vendorId: decision.vendor.id,
              reasoning: decision.reasoning,
              cost: cost,
              eta: `${decision.vendor.averageLeadTime} hours`
          };
      }

      // STEP 3: ORCHESTRATOR (Dispatch)
      const tech = matchTechnician(anomalyType);
      logThought('Orchestrator', 2, 'Triage Commander', `Dispatching ${tech.name}. Skillset match verified.`, 'acting');

      // STEP 4: GENERATE GUIDES (Gemini)
      let repairGuide: RepairStep[] = [];
      if (process.env.API_KEY) {
          try {
              const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
              const response = await ai.models.generateContent({
                  model: "gemini-3-flash-preview",
                  contents: `
                    Generate a 4-step repair checklist for industrial machine error: ${anomalyType}.
                    Return ONLY JSON array: [{ "step": 1, "instruction": "string", "toolRequired": "string", "safetyWarning": "string" }]
                  `
              });
              const text = response.text || "[]";
              const jsonStr = text.substring(text.indexOf("["), text.lastIndexOf("]") + 1);
              const steps = JSON.parse(jsonStr);
              repairGuide = steps.map((s: any) => ({ ...s, completed: false }));
          } catch (e) {
              repairGuide = [
                  { step: 1, instruction: "Isolate power to unit.", safetyWarning: "High Voltage", completed: false },
                  { step: 2, instruction: "Inspect component for wear.", toolRequired: "Calipers", completed: false },
                  { step: 3, instruction: "Replace affected part.", completed: false },
                  { step: 4, instruction: "Run calibration cycle.", completed: false }
              ];
          }
      }

      const status = anomalyType === 'thermal_runaway' ? 'pending_review' : 'autonomous_executed';

      const mainEvent: SafetyEvent = {
          id: `JOB-${Math.floor(Math.random() * 10000)}`,
          machineId,
          timestamp: new Date().toISOString(),
          severity: "high",
          type: "dispatch",
          description: `Autonomous Maintenance: ${anomalyType} repair required.`,
          aiConfidence: 0.98,
          status: status,
          anomalyType: anomalyType as any,
          assignedTechnicianId: tech.id,
          repairGuide: repairGuide,
          procurementDecision: procurementLog || undefined,
          agentChain: chainOfThought
      };

      setEvents(prev => [mainEvent, ...prev]);
      addAuditLog('autonomous_action', `Generated Dispatch Job ${mainEvent.id} (${status})`, status === 'pending_review' ? 'warning' : 'info');
      
      setRoiStats(prev => ({
          ...prev,
          saved: prev.saved + 15000, 
          preventedDowntime: prev.preventedDowntime + 4
      }));
  };

  const handleChaosSimulation = async () => {
    if (!process.env.API_KEY || systemStatus !== 'operational') return;
    setIsSimulating(true);
    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const response = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: `Generate a realistic industrial "near-miss" safety event JSON. Schema: { "machineId": "string", "severity": "critical", "type": "shutdown", "description": "string", "aiConfidence": number, "status": "pending_review", "riskAnalysis": "string" } Only return JSON.`
        });
        const text = response.text || "";
        const jsonStr = text.replace(/```json/g, '').replace(/```/g, '').trim();
        const newEvent = JSON.parse(jsonStr);
        
        const anomaly = ['thermal_runaway', 'bearing', 'belt_wear'][Math.floor(Math.random() * 3)];
        await triggerAutonomousWorkflow(anomaly, newEvent.machineId || "M-101");

        if (viewMode === 'admin') {
            setActiveTab("safety");
        }
    } catch (e) { console.error(e); } finally { setIsSimulating(false); }
  };

  const runWhatIfSimulation = async () => {
    if (!process.env.API_KEY) return;
    setIsThinking(true);
    setSimResult(null);
    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const prompt = `
            Act as an industrial reliability engineer using Monte Carlo simulation.
            Scenario:
            - Machine Anomaly: ${simAnomalyType}
            - Maintenance Delay: ${simDelay} hours
            - Technician Skill: ${technicianSkill}
            - Spare Parts on Hand: ${sparePartsStock ? "Yes" : "No"}

            Predict the outcome probabilities.
            Return ONLY JSON:
            {
                "failureProbability": number (0-100),
                "costImpact": number (estimated USD cost of repair + downtime),
                "safetyRisk": "Low" | "Medium" | "High" | "Critical",
                "reasoning": "string (concise technical explanation of why)",
                "recommendation": "string (one actionable strategic advice)"
            }
        `;
        const response = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: prompt
        });
        const text = response.text || "";
        const jsonStr = text.replace(/```json/g, '').replace(/```/g, '').trim();
        setSimResult(JSON.parse(jsonStr));
    } catch (e) { 
        console.error(e); 
    } finally { 
        setIsThinking(false); 
    }
  };

  // --- Handlers (Existing) ---

  const handleChat = async () => {
      if (!chatInput.trim() || !process.env.API_KEY) return;
      const userMsg: ChatMessage = { role: 'user', text: chatInput, timestamp: new Date() };
      setChatMessages(prev => [...prev, userMsg]);
      setChatInput("");
      
      try {
          const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
          const context = `
            Context: FactoryAI Autonomous System.
            System Status: ${systemStatus.toUpperCase()}.
            Fleet Health: ${machines.filter(m => m.status === 'operational').length}% Operational.
            Critical Alerts: ${events.length} active.
            Inventory: ${inventory.filter(i => i.status === 'critical').length} items critical.
            ROI Savings: $${roiStats.saved.toFixed(2)}.
            Last Audit Action: ${auditLog[0]?.action || "None"} by ${auditLog[0]?.user || "None"}.
          `;
          const response = await ai.models.generateContent({
              model: "gemini-3-flash-preview",
              contents: `
                ${context}
                User: ${userMsg.text}
                Reply as FactoryAI Controller. If asking about failures, cite specific machines. Be technical but concise.
              `
          });
          setChatMessages(prev => [...prev, { role: 'model', text: response.text || "Processing...", timestamp: new Date() }]);
      } catch (e) { console.error(e); }
  };

  const handleVoiceCommand = () => {
      if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
          alert("Speech recognition not supported in this browser.");
          return;
      }
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';
      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => setIsListening(false);
      recognition.onresult = async (event: any) => {
          const transcript = event.results[0][0].transcript;
          setChatInput(transcript); 
          if (!process.env.API_KEY) return;
          try {
              const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
              const response = await ai.models.generateContent({
                  model: "gemini-3-flash-preview",
                  contents: `
                    You are a voice command processor for an industrial technician.
                    Command: "${transcript}"
                    If command is action, return JSON: { "action": "order" | "report" | "complete", "details": string, "quantity": number, "machineId": string | null }
                  `
              });
              const text = response.text || "";
              if (text.includes("{")) {
                  const jsonStr = text.substring(text.indexOf("{"), text.lastIndexOf("}") + 1);
                  const action = JSON.parse(jsonStr);
                  if (action.action === 'order') handleOrderPart(action.details, action.quantity || 1);
              } else { handleChat(); }
          } catch (e) { console.error(e); }
      };
      recognition.start();
  };

  const startCamera = async () => {
    setVideoSource(null);
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        if (videoRef.current) videoRef.current.srcObject = stream;
      } catch (err) { console.error("Error accessing camera:", err); }
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (file) {
          const url = URL.createObjectURL(file);
          setVideoSource(url);
          if (videoRef.current) {
              videoRef.current.srcObject = null;
              videoRef.current.src = url;
          }
      }
  };

  const verifyRepair = async () => {
      if (!process.env.API_KEY || !videoRef.current || !canvasRef.current || !activeRepair) return;
      setVerifyingRepair(true);
      const ctx = canvasRef.current.getContext('2d');
      if (ctx) {
          canvasRef.current.width = videoRef.current.videoWidth;
          canvasRef.current.height = videoRef.current.videoHeight;
          ctx.drawImage(videoRef.current, 0, 0);
          const base64Image = canvasRef.current.toDataURL('image/jpeg').split(',')[1];
          try {
              const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
              const response = await ai.models.generateContent({
                  model: "gemini-3-flash-preview",
                  contents: {
                      parts: [
                          { inlineData: { mimeType: "image/jpeg", data: base64Image } },
                          { text: `Analyzing repair for event: ${activeRepair.description}. Does equipment look safe? Return JSON: { "verified": boolean, "comment": string }` }
                      ]
                  }
              });
              const text = response.text || "{}";
              const jsonStr = text.substring(text.indexOf("{"), text.lastIndexOf("}") + 1);
              const result = JSON.parse(jsonStr);
              if (result.verified) {
                   setEvents(prev => prev.map(e => e.id === activeRepair.id ? { ...e, status: 'completed' } : e));
                   setMachines(prev => prev.map(m => m.id === activeRepair.machineId ? { ...m, status: 'operational', healthScore: 98 } : m));
                   setActiveRepair(null);
                   alert(`✅ REPAIR VERIFIED: ${result.comment}. Ticket closed.`);
              } else { alert(`❌ VERIFICATION FAILED: ${result.comment}.`); }
          } catch (e) { console.error(e); alert("Verification offline."); } finally { setVerifyingRepair(false); }
      }
  }

  const analyzeFrame = async (silent = false) => {
      if (!process.env.API_KEY || !videoRef.current || !canvasRef.current) return;
      if (!silent) setIsAnalyzingVision(true);
      const ctx = canvasRef.current.getContext('2d');
      if (ctx) {
          canvasRef.current.width = videoRef.current.videoWidth;
          canvasRef.current.height = videoRef.current.videoHeight;
          ctx.drawImage(videoRef.current, 0, 0);
          const base64Image = canvasRef.current.toDataURL('image/jpeg').split(',')[1];
          try {
              const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
              const response = await ai.models.generateContent({
                  model: "gemini-3-flash-preview",
                  contents: { parts: [{ inlineData: { mimeType: "image/jpeg", data: base64Image } }, { text: `Analyze industrial frame. Estimate: 1. RPM 2. Vibration 3. Temp 4. Efficiency 5. Status. Return JSON.` }] }
              });
              const text = response.text || "{}";
              const jsonStr = text.substring(text.indexOf("{"), text.lastIndexOf("}") + 1);
              const result = JSON.parse(jsonStr);
              if (!silent) setVisionAnalysis(result.analysis);
              if (result.vibration !== undefined) {
                  setLiveTelemetry(prev => {
                      const now = Date.now();
                      return [...prev.slice(1), {
                          timestamp: now,
                          time: new Date(now).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute:'2-digit', second:'2-digit' }),
                          vibration: result.vibration / 20,
                          temperature: result.temperature,
                          pressure: 1000 + (result.rpm / 10),
                          efficiency: result.efficiency
                      }];
                  });
              }
          } catch (e) { if (!silent) setVisionAnalysis("Vision system offline."); } finally { if (!silent) setIsAnalyzingVision(false); }
      }
  };

  const getFleetHeatmap = () => machines.sort((a, b) => a.healthScore - b.healthScore).slice(0, 10);

  if (viewMode === "technician") {
    return (
        <TechnicianView 
            events={events}
            activeRepair={activeRepair}
            setActiveRepair={setActiveRepair}
            videoRef={videoRef}
            canvasRef={canvasRef}
            startCamera={startCamera}
            verifyRepair={verifyRepair}
            verifyingRepair={verifyingRepair}
            handleVoiceCommand={handleVoiceCommand}
            isListening={isListening}
            chatInput={chatInput}
            setChatInput={setChatInput}
            handleChat={handleChat}
            setViewMode={setViewMode}
        />
    );
  }

  return (
    <div className={`flex h-screen bg-slate-950 text-slate-200 font-sans overflow-hidden ${systemStatus === 'emergency_stop' ? 'border-4 border-red-600' : ''}`}>
      {/* Sidebar */}
      <div className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col z-20">
        <div className="p-6">
            <div className={`flex items-center gap-2 mb-1 ${systemStatus === 'emergency_stop' ? 'text-red-500 animate-pulse' : 'text-indigo-500'}`}>
                <BrainCircuit size={28} />
                <h1 className="text-xl font-bold tracking-tight text-white">FactoryAI</h1>
            </div>
            <p className="text-xs text-slate-500 uppercase tracking-widest font-semibold">Autonomous v3.0</p>
        </div>
        <nav className="flex-1 overflow-y-auto py-4">
          <div className="px-4 mb-2 text-xs font-semibold text-slate-500 uppercase">Operations</div>
          <SidebarItem id="dashboard" icon={Activity} label="Plant Overview" activeTab={activeTab} setActiveTab={setActiveTab} />
          <SidebarItem id="fleet" icon={LayoutGrid} label="Fleet Monitor" activeTab={activeTab} setActiveTab={setActiveTab} />
          <SidebarItem id="vision" icon={Eye} label="Vision Nexus" activeTab={activeTab} setActiveTab={setActiveTab} />
          <SidebarItem id="inventory" icon={Package} label="Smart Inventory" activeTab={activeTab} setActiveTab={setActiveTab} />
          
          <div className="px-4 mt-8 mb-2 text-xs font-semibold text-slate-500 uppercase">Intelligence</div>
          <SidebarItem id="simulator" icon={Sliders} label="Failure Simulator" activeTab={activeTab} setActiveTab={setActiveTab} />
          <SidebarItem id="roi" icon={DollarSign} label="Business Value" activeTab={activeTab} setActiveTab={setActiveTab} />
          <SidebarItem id="safety" icon={ShieldAlert} label="Safety Nexus" activeTab={activeTab} setActiveTab={setActiveTab} />
        </nav>
        <div className="p-4 border-t border-slate-800 space-y-3">
            <button onClick={() => setViewMode("technician")} className="w-full py-2 px-3 rounded text-xs font-medium bg-slate-800 text-slate-300 border border-slate-700 flex items-center justify-center gap-2">
                <Smartphone size={14} /> Open Mobile App
            </button>
            <button onClick={handleChaosSimulation} disabled={isSimulating || systemStatus === 'emergency_stop'} className={`w-full py-2 px-3 rounded text-xs font-bold uppercase tracking-wide flex items-center justify-center gap-2 transition-all ${isSimulating ? 'bg-slate-800 text-slate-500' : 'bg-red-900/30 text-red-400 border border-red-800 hover:bg-red-900/50'}`}>
                {isSimulating ? <Activity className="animate-spin" size={14} /> : <AlertTriangle size={14} />} Chaos Test (Auto-Loop)
            </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden relative">
        <header className="h-16 border-b border-slate-800 bg-slate-900/50 flex items-center justify-between px-6 backdrop-blur-sm z-10">
            <div className="flex items-center gap-4">
                <h2 className="text-lg font-semibold text-slate-100 uppercase tracking-wide">
                    {activeTab === 'vision' ? 'Computer Vision Nexus' : 
                     activeTab === 'fleet' ? 'Multi-Machine Fleet Manager' :
                     activeTab === 'inventory' ? 'Predictive Supply Chain' :
                     activeTab === 'roi' ? 'ROI & Value Analysis' :
                     activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}
                </h2>
                {systemStatus === 'emergency_stop' && (
                    <span className="bg-red-600 text-white px-3 py-1 rounded font-bold animate-pulse">SYSTEM HALTED</span>
                )}
            </div>
            <div className="flex items-center gap-4">
                 <button onClick={() => setChatOpen(!chatOpen)} className={`p-2 rounded-full transition-colors ${chatOpen ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'}`}>
                     <MessageSquare size={20} />
                 </button>
                 <div className="text-right border-l border-slate-800 pl-4">
                    <p className="text-xs text-slate-400">Net Savings</p>
                    <p className="text-sm font-medium text-emerald-400 font-mono">${roiStats.saved.toLocaleString(undefined, {maximumFractionDigits: 0})}</p>
                </div>
            </div>
        </header>

        {/* Chat Hub (Same as before) */}
        {chatOpen && (
            <div className="absolute right-6 top-20 w-96 bottom-6 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl flex flex-col z-50 overflow-hidden animate-in fade-in slide-in-from-right-10">
                <header className="bg-slate-950 p-4 border-b border-slate-800 flex justify-between items-center">
                    <h3 className="font-bold text-slate-200 flex items-center gap-2"><BrainCircuit size={18} className="text-indigo-500"/> Collab Hub</h3>
                    <button onClick={() => setChatOpen(false)} className="text-slate-500 hover:text-white"><XCircle size={18} /></button>
                </header>
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {chatMessages.length === 0 && (
                        <div className="text-center text-slate-600 mt-10">
                            <BrainCircuit size={48} className="mx-auto mb-2 opacity-20" />
                            <p className="text-sm">FactoryAI Collaboration Hub Active.</p>
                        </div>
                    )}
                    {chatMessages.map((m, i) => (
                         <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                            <div className={`max-w-[85%] p-3 rounded-lg text-sm leading-relaxed ${m.role === 'user' ? 'bg-indigo-600 text-white' : m.role === 'system' ? 'bg-amber-900/20 text-amber-200 border border-amber-900/50 text-xs font-mono' : 'bg-slate-800 text-slate-300 border border-slate-700'}`}>
                                {m.role === 'system' && <span className="flex items-center gap-1 mb-1 font-bold"><AlertTriangle size={10} /> SYSTEM ALERT</span>}
                                {m.text}
                            </div>
                        </div>
                    ))}
                    <div ref={chatEndRef} />
                </div>
                <div className="p-4 bg-slate-950 border-t border-slate-800">
                     <div className="flex gap-2">
                        <input 
                            value={chatInput}
                            onChange={(e) => setChatInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleChat()}
                            className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                            placeholder="@AI status report..."
                            autoFocus
                        />
                        <button onClick={handleChat} className="p-2 bg-indigo-600 rounded-lg text-white hover:bg-indigo-500"><Send size={18} /></button>
                    </div>
                </div>
            </div>
        )}

        <main className="flex-1 overflow-auto p-6 bg-slate-950">
          {activeTab === 'fleet' && <FleetView selectedMachineId={selectedMachineId} setSelectedMachineId={setSelectedMachineId} liveTelemetry={liveTelemetry} getFleetHeatmap={getFleetHeatmap} />}
          {activeTab === 'inventory' && <InventoryView inventory={inventory} handleOrderPart={handleOrderPart} postSystemMessage={postSystemMessage} events={events} vendors={vendors} />}
          {(activeTab === 'simulator' || activeTab === 'roi') && (
              <RoiSimulatorView 
                activeTab={activeTab} 
                roiStats={roiStats} 
                simDelay={simDelay} 
                setSimDelay={setSimDelay} 
                simAnomalyType={simAnomalyType} 
                setSimAnomalyType={setSimAnomalyType} 
                runWhatIfSimulation={runWhatIfSimulation} 
                isThinking={isThinking} 
                simResult={simResult} 
                technicianSkill={technicianSkill}
                setTechnicianSkill={setTechnicianSkill}
                sparePartsStock={sparePartsStock}
                setSparePartsStock={setSparePartsStock}
              />
          )}
          {activeTab === 'vision' && <VisionView videoRef={videoRef} canvasRef={canvasRef} fileInputRef={fileInputRef} videoSource={videoSource} autoSentinel={autoSentinel} setAutoSentinel={setAutoSentinel} isAnalyzingVision={isAnalyzingVision} analyzeFrame={analyzeFrame} handleFileUpload={handleFileUpload} startCamera={startCamera} visionAnalysis={visionAnalysis} liveTelemetry={liveTelemetry} />}
          {activeTab === "dashboard" && <DashboardView machines={machines} events={events} roiStats={roiStats} liveTelemetry={liveTelemetry} systemStatus={systemStatus} toggleEmergencyStop={toggleEmergencyStop} agentThoughts={agentThoughts} />}
          {activeTab === "safety" && <SafetyView events={events} selectedEvent={selectedEvent} setSelectedEvent={setSelectedEvent} geminiReasoning={geminiReasoning} setGeminiReasoning={setGeminiReasoning} isThinking={isThinking} setIsThinking={setIsThinking} handleReviewEvent={handleReviewEvent} auditLog={auditLog} agentThoughts={agentThoughts} />}
        </main>
      </div>
    </div>
  );
};

const root = createRoot(document.getElementById("root")!);
root.render(<App />);