export interface Tenant {
  id: string
  name: string
  code: string
  region: string
  currency: string
}

export interface UserSession {
  id: string
  email: string
  name: string
  role: string
  tenantId: string
  token: string
  refreshToken?: string
  expiresIn?: number
  tokenType?: string
}

export interface Branch {
  id: string
  company_id: string
  code?: string | null
  name_th: string
  name_en?: string | null
  phone?: string | null
  email?: string | null
  address_th?: string | null
  address_en?: string | null
  is_main: boolean
  is_active: boolean
  created_by?: string | null
  updated_by?: string | null
  created_at?: string
  updated_at?: string
}

export interface CompanyProfile {
  id: string
  name_th: string
  name_en: string
  tax_id: string
  phone: string
  email: string
  address_th: string
  address_en: string
  plan: string
  status: string
  image_url: string
  company_type?: 'lab' | 'standard' | 'store' | 'logistic' | 'logistics' | 'pos' | 'linebot' | 'line_bot' | 'line-bot' | string
  bom_flg?: boolean
  linebot_support_flg?: boolean
  stock_flg?: boolean | null
  tenant_id?: string | null
  credit_card_percent_charge?: number
  credit_card_charge_percent?: number
  website?: string
  created_at: string
  updated_at: string
}

export interface UserProfile {
  id: string
  company_id: string
  branch_id?: string | null
  first_name_th: string
  last_name_th: string
  first_name_en: string
  last_name_en: string
  role: string
  phone: string
  is_active: boolean
  bom_flg?: boolean
  prefix_th: string
  prefix_en: string
  gender: string
  image_url?: string | null
  email: string
  created_at: string
  updated_at: string
  company: CompanyProfile
  branch?: Branch | null
}

export const MOCK_TENANTS: Tenant[] = [
  {
    id: 'tenant-bkk-01',
    name: 'FlowBright Tech (HQ - Bangkok)',
    code: 'FB-BANGKOK-01',
    region: 'Thailand (TH)',
    currency: 'THB'
  },
  {
    id: 'tenant-sg-02',
    name: 'FlowBright International (Singapore)',
    code: 'FB-SINGAPORE-02',
    region: 'Singapore (SG)',
    currency: 'SGD'
  },
  {
    id: 'tenant-cnx-03',
    name: 'FlowBright Logistics (Chiang Mai)',
    code: 'FB-CHIANGMAI-03',
    region: 'Thailand (TH)',
    currency: 'THB'
  },
  {
    id: 'tenant-pos-04',
    name: 'FlowBright POS (Retail Shop)',
    code: 'FB-RETAIL-04',
    region: 'Thailand (TH)',
    currency: 'THB'
  },
  {
    id: 'tenant-bot-05',
    name: 'FlowBright LineBot (Online Commerce)',
    code: 'FB-LINEBOT-05',
    region: 'Thailand (TH)',
    currency: 'THB'
  }
]

