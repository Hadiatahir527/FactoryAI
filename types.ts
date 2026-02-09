export interface Machine {
  id: string;
  name: string;
  type: "CNC" | "Robotic Arm" | "Conveyor" | "Hydraulic Press";
  status: "operational" | "warning" | "critical" | "maintenance";
  temperature: number;
  vibration: number;
  pressure: number;
  efficiency: number;
  lastMaintenance: string;
  prediction?: string;
  model: string;
  healthScore: number;
  installDate: string;
  location: { x: number, y: number };
}

export interface Vendor {
    id: string;
    name: string;
    rating: number; // 1-5
    reliabilityScore: number; // 0-100
    averageLeadTime: number; // Hours
    priceMultiplier: number; // 1.0 is base
}

export interface Technician {
    id: string;
    name: string;
    status: "available" | "busy" | "off-shift";
    specialties: string[]; // e.g., "Hydraulics", "Electronics"
    location: string;
    currentLoad: number; // 0-100%
}

export interface RepairStep {
    step: number;
    instruction: string;
    toolRequired?: string;
    safetyWarning?: string;
    completed: boolean;
}

export interface InventoryItem {
  id: string;
  name: string;
  category: string;
  currentStock: number;
  minLevel: number;
  predictedUsageNext30Days: number;
  status: "ok" | "low" | "critical" | "reordered";
  cost: number;
  leadTimeDays: number;
  lastOrdered?: string;
  onOrder?: number;
  compatibleVendors?: string[]; // IDs
}

// NEW: Agent System Types
export type AgentRole = 'Sentinel' | 'Strategist' | 'Orchestrator' | 'Auditor';

export interface AgentThought {
    id: string;
    role: AgentRole;
    timestamp: string;
    thinkingLevel: 1 | 2 | 3;
    thoughtSignature: string; // The "Persona" text
    content: string;
    targetId?: string;
    status: 'thinking' | 'acting' | 'verifying' | 'corrected' | 'success';
    verificationArtifact?: {
        type: 'data_match' | 'visual_check' | 'policy_validation';
        passed: boolean;
        proof: string; // e.g., "Stock Level: 0 -> 0 (Failed)"
    };
}

export interface SafetyEvent {
  id: string;
  machineId: string;
  timestamp: string;
  severity: "low" | "medium" | "high" | "critical";
  type: "procurement" | "shutdown" | "dispatch" | "parameter_change" | "anomaly_detected" | "voice_report";
  description: string;
  aiConfidence: number;
  status: "autonomous_executed" | "pending_review" | "rejected" | "approved" | "completed";
  riskAnalysis?: string;
  anomalyType?: "bearing" | "belt_wear" | "cavitation" | "thermal_runaway" | "misalignment";
  assignedTechnicianId?: string;
  repairGuide?: RepairStep[];
  procurementDecision?: {
      vendorId: string;
      reasoning: string;
      cost: number;
      eta: string;
  };
  reviewedBy?: string;
  reviewTimestamp?: string;
  agentChain?: AgentThought[]; // Link thoughts to the event
}

export interface SimulationResult {
  failureProbability: number;
  costImpact: number;
  safetyRisk: "Low" | "Medium" | "High" | "Critical";
  reasoning: string;
  recommendation: string;
}

export interface ChatMessage {
    role: 'user' | 'model' | 'system';
    text: string;
    timestamp: Date;
    machineId?: string;
}

export interface TelemetryPoint {
    time: string;
    timestamp: number;
    vibration: number;
    temperature: number;
    pressure: number;
    efficiency: number;
}

export type SystemStatus = "operational" | "emergency_stop" | "maintenance_mode";

export interface AuditLogEntry {
    id: string;
    timestamp: string;
    action: "approved" | "rejected" | "override" | "emergency_stop" | "system_reset" | "autonomous_action";
    user: string; // "System" or "Admin"
    details: string;
    severity: "info" | "warning" | "critical";
}

declare global {
  interface Window {
    webkitSpeechRecognition: any;
    SpeechRecognition: any;
  }
}