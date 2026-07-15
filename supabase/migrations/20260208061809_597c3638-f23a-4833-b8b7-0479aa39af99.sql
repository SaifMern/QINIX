-- Create a table for enterprise inquiries
CREATE TABLE public.enterprise_inquiries (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  company TEXT NOT NULL,
  message TEXT,
  organization_id UUID REFERENCES public.organizations(id),
  user_id UUID REFERENCES public.profiles(id),
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.enterprise_inquiries ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to insert their own inquiries
CREATE POLICY "Users can create enterprise inquiries"
ON public.enterprise_inquiries
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Allow users to view their own inquiries
CREATE POLICY "Users can view their own inquiries"
ON public.enterprise_inquiries
FOR SELECT
USING (auth.uid() = user_id);

-- Create trigger for updated_at
CREATE TRIGGER update_enterprise_inquiries_updated_at
BEFORE UPDATE ON public.enterprise_inquiries
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();