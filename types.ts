
export interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
}

export interface PricingTier {
  name: string;
  price: string;
  features: string[];
  recommended?: boolean;
}

// DB: assistants table - Updated to match specific schema
export interface DatabaseAssistant {
  id: number; // Matches SERIAL
  user_id: number; // Matches INT REFERENCES users(id)
  name: string; // character varying
  phone_number: string; // character varying
  instance_name: string; // character varying
  status: string; // character varying
  qr_code?: string; // text
  qr_expires_at?: string; // timestamp
  connection_method: string; // character varying
  system_prompt?: string; // text
  temperature?: number; // numeric
  max_tokens?: number; // integer
  rag_enabled?: boolean; // boolean
  vector_table_name?: string; // character varying
  voice_enabled?: boolean; // boolean
  appointment_enabled?: boolean; // boolean
  created_at?: string; // timestamp
  updated_at?: string; // timestamp
}

// DB: users table
export interface DatabaseUser {
  id: number; // Matches SERIAL in SQL
  email: string;
  name?: string;
  subscription_status: 'trial' | 'active' | 'expired';
  subscription_package?: string;
  credits_remaining: number;
  api_key?: string;
  trial_ends_at?: string;
}

// DB: rag_documents table
export interface DatabaseRagDocument {
  id: number;
  assistant_id: number;
  file_name: string;
  file_type: string;
  file_url?: string;
  status: 'processing' | 'ready' | 'failed';
  created_at?: string;
}

// DB: blocked_numbers table
export interface DatabaseBlockedNumber {
  id: number;
  assistant_id: number;
  phone_number: string;
  note?: string;
}
