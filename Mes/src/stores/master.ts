import { defineStore } from 'pinia'
import { getMaster } from '../api/toolApi'

interface ToolOption {
  ToolID: number
  ToolCode: string
  ToolType: string
  PartName: string
  BrandName: string
  ShoeModel: string
  Spec: string
}

interface LocationOption {
  LocationID: number
  LocationCode: string
  Zone: string
  Description: string
}

interface MasterState {
  toolTypes: string[]
  tools: ToolOption[]
  locations: LocationOption[]
  loaded: boolean
}

export const useMasterStore = defineStore('master', {
  state: (): MasterState => ({
    toolTypes: [],
    tools: [],
    locations: [],
    loaded: false,
  }),

  getters: {
    // ── Dropdown options ──
    toolTypeOptions: (state) => state.toolTypes.map((t) => ({ label: t, value: t })),
    locationOptions: (state) =>
      state.locations.map((l) => ({ label: `${l.LocationCode} (${l.Zone})`, value: l.LocationCode })),

    // ── Brand list (unique) ──
    brandOptions: (state) => {
      const brands = [...new Set(state.tools.map(t => t.BrandName).filter(Boolean))]
      return brands.map(b => ({ label: b, value: b }))
    },

    // ── Shoe models per brand ──
    shoeModelsByBrand: (state) => (brand: string) => {
      const models = [...new Set(
        state.tools
          .filter(t => !brand || t.BrandName === brand)
          .map(t => t.ShoeModel)
          .filter(Boolean)
      )]
      return models.map(m => ({ label: m, value: m }))
    },

    // ── ToolTypes filtered by brand + shoeModel ──
    toolTypesByFilter: (state) => (brand: string, shoeModel: string) => {
      const types = [...new Set(
        state.tools
          .filter(t =>
            (!brand     || t.BrandName === brand) &&
            (!shoeModel || t.ShoeModel  === shoeModel)
          )
          .map(t => t.ToolType)
      )]
      return types.map(tp => ({ label: tp, value: tp }))
    },

    // ── Tools filtered by brand + shoeModel + toolType ──
    toolsByFilter: (state) => (brand: string, shoeModel: string, toolType: string) =>
      state.tools.filter(t =>
        (!brand     || t.BrandName === brand) &&
        (!shoeModel || t.ShoeModel  === shoeModel) &&
        (!toolType  || t.ToolType   === toolType)
      ),

    // Legacy getter kept for MoldScrap compatibility
    toolsByType: (state) => (type: string) =>
      state.tools.filter((t) => t.ToolType === type),
  },

  actions: {
    async fetchMaster() {
      if (this.loaded) return
      try {
        const res = await getMaster()
        const { toolTypes, tools, locations } = res.data.data
        this.toolTypes = toolTypes.map((t: any) => t.TypeName)
        this.tools = tools
        this.locations = locations
        this.loaded = true
      } catch (e) {
        console.error('[MasterStore] fetchMaster failed', e)
      }
    },
    /** Force a reload (e.g. after DB reconnects) */
    reset() { this.loaded = false },
  },
})

// Operator store (session state)
export const useSessionStore = defineStore('session', {
  state: () => ({
    operator: 'Admin',
  }),
  actions: {
    setOperator(name: string) {
      this.operator = name
    },
  },
})
