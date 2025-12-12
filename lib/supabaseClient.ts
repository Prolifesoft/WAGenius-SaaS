import { createClient } from '@supabase/supabase-js';

// Prompt'ta sağlanan bilgiler
const SUPABASE_URL = 'https://swzbuoczdaxetxaznupb.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN3emJ1b2N6ZGF4ZXR4YXpudXBiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjAzMDAxOTMsImV4cCI6MjA3NTg3NjE5M30.GJMX_TX95szKaOuIic-RZ4KgnGZ2agFV2EcborqR8ak';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);