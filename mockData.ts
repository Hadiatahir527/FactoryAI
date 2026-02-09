import { Machine, InventoryItem, SafetyEvent, Vendor, Technician } from "./types";

export const generateMachines = (count: number): Machine[] => {
  const types = ["CNC", "Robotic Arm", "Conveyor", "Hydraulic Press"];
  return Array.from({ length: count }, (_, i) => ({
    id: `M-${100 + i}`,
    name: `Cell ${Math.floor(i / 10) + 1} - Unit ${i % 10}`,
    type: types[i % 4] as any,
    status: Math.random() > 0.85 ? (Math.random() > 0.5 ? "warning" : "critical") : "operational",
    temperature: 65 + Math.random() * 20,
    vibration: 0.2 + Math.random() * 0.5,
    pressure: 1000 + Math.random() * 200,
    efficiency: 85 + Math.random() * 14,
    lastMaintenance: "2023-10-15",
    model: `Model-${String.fromCharCode(65 + (i % 3))}-202${i % 4}`,
    healthScore: Math.floor(60 + Math.random() * 40),
    installDate: `202${i % 5}-01-15`,
    location: { x: Math.floor(i / 5), y: i % 5 }
  }));
};

export const generateVendors = (): Vendor[] => [
    { id: "V-FAST", name: "TurboParts Inc.", rating: 4.8, reliabilityScore: 98, averageLeadTime: 24, priceMultiplier: 1.5 },
    { id: "V-CHEAP", name: "Budget Supply Co.", rating: 3.5, reliabilityScore: 82, averageLeadTime: 72, priceMultiplier: 0.8 },
    { id: "V-OEM", name: "Official OEM Direct", rating: 4.9, reliabilityScore: 99, averageLeadTime: 48, priceMultiplier: 1.2 },
    { id: "V-LOCAL", name: "Local Industrial", rating: 4.2, reliabilityScore: 90, averageLeadTime: 12, priceMultiplier: 1.1 },
];

export const generateTechnicians = (): Technician[] => [
    { id: "T-01", name: "Sarah Connor", status: "available", specialties: ["Robotics", "Electronics"], location: "Zone A", currentLoad: 20 },
    { id: "T-02", name: "Geordi La Forge", status: "busy", specialties: ["Hydraulics", "Engines"], location: "Zone C", currentLoad: 85 },
    { id: "T-03", name: "Kaylee Frye", status: "available", specialties: ["Mechanical", "Conveyors"], location: "Zone B", currentLoad: 10 },
];

export const generateInventory = (): InventoryItem[] => [
  { id: "P-3208", name: "Ceramic Bearing", category: "Mechanical", currentStock: 12, minLevel: 5, predictedUsageNext30Days: 4, status: "ok", cost: 245, leadTimeDays: 4 },
  { id: "P-V450", name: "Drive Belt V-450", category: "Consumable", currentStock: 3, minLevel: 5, predictedUsageNext30Days: 8, status: "critical", cost: 45, leadTimeDays: 2 },
  { id: "P-HYD99", name: "Hydraulic Valve", category: "Hydraulic", currentStock: 2, minLevel: 2, predictedUsageNext30Days: 1, status: "low", cost: 450, leadTimeDays: 7 },
  { id: "P-MCU2", name: "Control Unit PCB", category: "Electronics", currentStock: 5, minLevel: 1, predictedUsageNext30Days: 0, status: "ok", cost: 1200, leadTimeDays: 14 },
  { id: "P-LUB5", name: "Synthetic Lube (5L)", category: "Consumable", currentStock: 15, minLevel: 10, predictedUsageNext30Days: 12, status: "reordered", cost: 80, leadTimeDays: 3, lastOrdered: "2023-10-26", onOrder: 20 },
];

export const generateSafetyEvents = (): SafetyEvent[] => [
  {
    id: "EVT-8921",
    machineId: "M-142",
    timestamp: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
    severity: "critical",
    type: "shutdown",
    description: "Thermal Runaway detected. Pattern matches motor overheating signature.",
    aiConfidence: 0.98,
    status: "pending_review",
    riskAnalysis: "Immediate fire risk. Cooling system failure likely.",
    anomalyType: "thermal_runaway"
  },
  {
    id: "EVT-8922",
    machineId: "M-112",
    timestamp: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
    severity: "medium",
    type: "procurement",
    description: "Auto-ordered Drive Belt V-450. Predicted failure in 72h.",
    aiConfidence: 0.92,
    status: "autonomous_executed",
    riskAnalysis: "Stock critical. Lead time < Failure time.",
    anomalyType: "belt_wear",
    procurementDecision: {
        vendorId: "V-FAST",
        reasoning: "Urgency High: Failure predicted < 72h. Selected V-FAST (24h lead) despite 1.5x cost.",
        cost: 67.50,
        eta: "Tomorrow, 10:00 AM"
    }
  },
];

export const getAnomalySignature = (type: string | undefined, steps = 20) => {
    return Array.from({ length: steps }, (_, i) => {
        const time = `${i}:00`;
        const base = 50;
        let val = base;
        
        switch (type) {
            case 'thermal_runaway': // Exponential
                val = base + Math.pow(i, 2.5) * 0.5;
                break;
            case 'belt_wear': // Drift with noise
                val = base + (i * 2) + (Math.random() * 10 - 5);
                break;
            case 'cavitation': // High frequency noise/spikes
                val = base + (Math.random() > 0.7 ? 40 : 0) + (Math.random() * 20 - 10);
                break;
            case 'bearing': // Sine wave growing
                val = base + (i * 1.5) * Math.sin(i);
                break;
            default: // Normal
                val = base + Math.sin(i * 0.5) * 5 + (Math.random() * 2);
        }
        return { time, value: val, threshold: 80 };
    });
};