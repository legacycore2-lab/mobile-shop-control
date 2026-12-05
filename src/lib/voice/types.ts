/** The answer to asking for a call: a one-use pass, or why not. */
export type VoicePass =
  | { token: string; model: string; error: undefined }
  | { token: undefined; model: undefined; error: string }

/** What the model heard, as text. Nothing here is trusted until the person checks the form. */
export interface HeardDevice {
  brand?: string; model?: string; storage?: string; color?: string; condition?: string
  battery?: number; cost?: number; selling?: number; warranty?: number
}

export interface HeardProduct {
  name?: string; quantity?: number; unit_price?: number; selling_price?: number
}

export interface HeardInvoice {
  /** the tab the person is talking about */
  section?: 'devices' | 'products'
  reply?: string; supplier?: string; date?: string; paid?: number; discount?: number; notes?: string
  devices?: HeardDevice[]; products?: HeardProduct[]
}

export interface VoiceBrand {
  id: string; name: string
  mobile_models: { id: string; name: string; brand_id: string }[]
}

/** The only names the model is given. No customers, balances or past invoices. */
export interface VoiceCatalog {
  suppliers: string[]
  models:    { brand: string; models: string[] }[]
  products:  string[]
}
