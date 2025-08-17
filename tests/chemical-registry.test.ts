import { describe, it, expect, beforeEach } from "vitest"

describe("Chemical Registry Contract", () => {
  let contractState
  
  beforeEach(() => {
    // Mock contract state
    contractState = {
      chemicals: new Map(),
      hazardClassifications: new Map([
        [1, { classification: "Low Hazard", description: "Minimal risk under normal conditions" }],
        [2, { classification: "Moderate Hazard", description: "Some risk requiring precautions" }],
        [3, { classification: "High Hazard", description: "Significant risk requiring strict controls" }],
        [4, { classification: "Very High Hazard", description: "Severe risk requiring maximum precautions" }],
        [5, { classification: "Extreme Hazard", description: "Extreme risk requiring specialized handling" }],
      ]),
      regulatoryStatus: new Map(),
      totalChemicals: 0,
      contractOwner: "ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM",
    }
  })
  
  describe("Chemical Registration", () => {
    it("should register a new chemical successfully", () => {
      const chemicalId = "CHEM001"
      const chemicalData = {
        name: "Benzene",
        description: "Highly flammable liquid and vapor",
        hazardLevel: 4,
        unNumber: "UN1114",
        casNumber: "71-43-2",
        molecularFormula: "C6H6",
        isRegulated: true,
      }
      
      // Simulate contract call
      const result = registerChemical(contractState, chemicalId, chemicalData)
      
      expect(result.success).toBe(true)
      expect(result.value).toBe(chemicalId)
      expect(contractState.chemicals.has(chemicalId)).toBe(true)
      expect(contractState.totalChemicals).toBe(1)
      
      const storedChemical = contractState.chemicals.get(chemicalId)
      expect(storedChemical.name).toBe("Benzene")
      expect(storedChemical.hazardLevel).toBe(4)
      expect(storedChemical.isActive).toBe(true)
    })
    
    it("should reject duplicate chemical registration", () => {
      const chemicalId = "CHEM001"
      const chemicalData = {
        name: "Benzene",
        description: "Test chemical",
        hazardLevel: 3,
        unNumber: "UN1114",
        casNumber: "71-43-2",
        molecularFormula: "C6H6",
        isRegulated: true,
      }
      
      // Register first time
      registerChemical(contractState, chemicalId, chemicalData)
      
      // Try to register again
      const result = registerChemical(contractState, chemicalId, chemicalData)
      
      expect(result.success).toBe(false)
      expect(result.error).toBe("ERR-CHEMICAL-EXISTS")
    })
    
    it("should reject invalid hazard level", () => {
      const chemicalId = "CHEM002"
      const chemicalData = {
        name: "Test Chemical",
        description: "Test description",
        hazardLevel: 6, // Invalid - should be 1-5
        unNumber: "UN1234",
        casNumber: "123-45-6",
        molecularFormula: "H2O",
        isRegulated: false,
      }
      
      const result = registerChemical(contractState, chemicalId, chemicalData)
      
      expect(result.success).toBe(false)
      expect(result.error).toBe("ERR-INVALID-HAZARD-LEVEL")
    })
    
    it("should reject empty chemical ID", () => {
      const result = registerChemical(contractState, "", {
        name: "Test Chemical",
        description: "Test description",
        hazardLevel: 2,
        unNumber: "UN1234",
        casNumber: "123-45-6",
        molecularFormula: "H2O",
        isRegulated: false,
      })
      
      expect(result.success).toBe(false)
      expect(result.error).toBe("ERR-INVALID-INPUT")
    })
  })
  
  describe("Chemical Updates", () => {
    beforeEach(() => {
      // Pre-register a chemical for update tests
      registerChemical(contractState, "CHEM001", {
        name: "Original Name",
        description: "Original description",
        hazardLevel: 2,
        unNumber: "UN1234",
        casNumber: "123-45-6",
        molecularFormula: "H2O",
        isRegulated: false,
      })
    })
    
    it("should update chemical information successfully", () => {
      const updatedData = {
        name: "Updated Name",
        description: "Updated description",
        hazardLevel: 3,
        unNumber: "UN5678",
        casNumber: "789-01-2",
        molecularFormula: "C2H6",
        isRegulated: true,
      }
      
      const result = updateChemical(contractState, "CHEM001", updatedData)
      
      expect(result.success).toBe(true)
      
      const chemical = contractState.chemicals.get("CHEM001")
      expect(chemical.name).toBe("Updated Name")
      expect(chemical.hazardLevel).toBe(3)
      expect(chemical.isRegulated).toBe(true)
    })
    
    it("should reject update for non-existent chemical", () => {
      const result = updateChemical(contractState, "NONEXISTENT", {
        name: "Test",
        description: "Test",
        hazardLevel: 2,
        unNumber: "UN1234",
        casNumber: "123-45-6",
        molecularFormula: "H2O",
        isRegulated: false,
      })
      
      expect(result.success).toBe(false)
      expect(result.error).toBe("ERR-CHEMICAL-NOT-FOUND")
    })
  })
  
  describe("Regulatory Status", () => {
    beforeEach(() => {
      registerChemical(contractState, "CHEM001", {
        name: "Test Chemical",
        description: "Test description",
        hazardLevel: 3,
        unNumber: "UN1234",
        casNumber: "123-45-6",
        molecularFormula: "H2O",
        isRegulated: true,
      })
    })
    
    it("should update regulatory status successfully", () => {
      const result = updateRegulatoryStatus(contractState, "CHEM001", "US", {
        status: "approved",
        approvalDate: 1000,
        expiryDate: 2000,
        restrictions: "Limited use only",
      })
      
      expect(result.success).toBe(true)
      
      const status = contractState.regulatoryStatus.get("CHEM001-US")
      expect(status.status).toBe("approved")
      expect(status.restrictions).toBe("Limited use only")
    })
  })
  
  describe("Read-only Functions", () => {
    beforeEach(() => {
      registerChemical(contractState, "CHEM001", {
        name: "Test Chemical",
        description: "Test description",
        hazardLevel: 3,
        unNumber: "UN1234",
        casNumber: "123-45-6",
        molecularFormula: "H2O",
        isRegulated: true,
      })
    })
    
    it("should get chemical details", () => {
      const chemical = getChemical(contractState, "CHEM001")
      
      expect(chemical).toBeDefined()
      expect(chemical.name).toBe("Test Chemical")
      expect(chemical.hazardLevel).toBe(3)
    })
    
    it("should return null for non-existent chemical", () => {
      const chemical = getChemical(contractState, "NONEXISTENT")
      expect(chemical).toBeNull()
    })
    
    it("should get hazard classification", () => {
      const classification = getHazardClassification(contractState, 3)
      
      expect(classification).toBeDefined()
      expect(classification.classification).toBe("High Hazard")
    })
    
    it("should check if chemical is active", () => {
      const isActive = isChemicalActive(contractState, "CHEM001")
      expect(isActive).toBe(true)
    })
    
    it("should get total chemicals count", () => {
      const total = getTotalChemicals(contractState)
      expect(total).toBe(1)
    })
  })
})

// Mock contract functions
function registerChemical(state, chemicalId, data) {
  if (!chemicalId || chemicalId.length === 0) {
    return { success: false, error: "ERR-INVALID-INPUT" }
  }
  
  if (!data.name || data.name.length === 0) {
    return { success: false, error: "ERR-INVALID-INPUT" }
  }
  
  if (data.hazardLevel < 1 || data.hazardLevel > 5) {
    return { success: false, error: "ERR-INVALID-HAZARD-LEVEL" }
  }
  
  if (state.chemicals.has(chemicalId)) {
    return { success: false, error: "ERR-CHEMICAL-EXISTS" }
  }
  
  state.chemicals.set(chemicalId, {
    ...data,
    registrationDate: Date.now(),
    registeredBy: "test-principal",
    lastUpdated: Date.now(),
    updatedBy: "test-principal",
    isActive: true,
  })
  
  state.totalChemicals++
  
  return { success: true, value: chemicalId }
}

function updateChemical(state, chemicalId, data) {
  if (!state.chemicals.has(chemicalId)) {
    return { success: false, error: "ERR-CHEMICAL-NOT-FOUND" }
  }
  
  if (!data.name || data.name.length === 0) {
    return { success: false, error: "ERR-INVALID-INPUT" }
  }
  
  if (data.hazardLevel < 1 || data.hazardLevel > 5) {
    return { success: false, error: "ERR-INVALID-HAZARD-LEVEL" }
  }
  
  const existing = state.chemicals.get(chemicalId)
  state.chemicals.set(chemicalId, {
    ...existing,
    ...data,
    lastUpdated: Date.now(),
    updatedBy: "test-principal",
  })
  
  return { success: true, value: chemicalId }
}

function updateRegulatoryStatus(state, chemicalId, jurisdiction, statusData) {
  if (!state.chemicals.has(chemicalId)) {
    return { success: false, error: "ERR-CHEMICAL-NOT-FOUND" }
  }
  
  const key = `${chemicalId}-${jurisdiction}`
  state.regulatoryStatus.set(key, {
    ...statusData,
    lastReviewed: Date.now(),
  })
  
  return { success: true, value: true }
}

function getChemical(state, chemicalId) {
  return state.chemicals.get(chemicalId) || null
}

function getHazardClassification(state, hazardLevel) {
  return state.hazardClassifications.get(hazardLevel) || null
}

function isChemicalActive(state, chemicalId) {
  const chemical = state.chemicals.get(chemicalId)
  return chemical ? chemical.isActive : false
}

function getTotalChemicals(state) {
  return state.totalChemicals
}
