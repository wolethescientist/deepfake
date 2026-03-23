-- Run this script in the Supabase SQL Editor to create the predictions table

CREATE TABLE IF NOT EXISTS public.predictions (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  filename text NOT NULL,
  label text NOT NULL,
  confidence real NOT NULL,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Optional: If you want to allow anonymous inserts from your backend (if you are not using a service role key)
-- but given you are using the service key in the backend, these policies might not be strictly necessary if RLS is disabled.
-- If you want to enable Row Level Security (RLS) and still allow the backend, 
-- you can leave RLS disabled for simplicity, or enable it and use the service_role key.
