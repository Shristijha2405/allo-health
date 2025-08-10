-- Temporarily disable RLS for testing purposes and allow public access
-- In production, you should implement proper authentication

-- Update doctors table policies
DROP POLICY IF EXISTS "Authenticated users can manage doctors" ON public.doctors;
DROP POLICY IF EXISTS "Authenticated users can view doctors" ON public.doctors;

CREATE POLICY "Anyone can view doctors" 
ON public.doctors 
FOR SELECT 
USING (true);

CREATE POLICY "Anyone can manage doctors" 
ON public.doctors 
FOR ALL 
USING (true);

-- Update patients table policies  
DROP POLICY IF EXISTS "Authenticated users can manage patients" ON public.patients;
DROP POLICY IF EXISTS "Authenticated users can view patients" ON public.patients;

CREATE POLICY "Anyone can view patients" 
ON public.patients 
FOR SELECT 
USING (true);

CREATE POLICY "Anyone can manage patients" 
ON public.patients 
FOR ALL 
USING (true);

-- Update appointments table policies
DROP POLICY IF EXISTS "Authenticated users can manage appointments" ON public.appointments;
DROP POLICY IF EXISTS "Authenticated users can view appointments" ON public.appointments;

CREATE POLICY "Anyone can view appointments" 
ON public.appointments 
FOR SELECT 
USING (true);

CREATE POLICY "Anyone can manage appointments" 
ON public.appointments 
FOR ALL 
USING (true);

-- Update queue table policies
DROP POLICY IF EXISTS "Authenticated users can manage queue" ON public.queue;
DROP POLICY IF EXISTS "Authenticated users can view queue" ON public.queue;

CREATE POLICY "Anyone can view queue" 
ON public.queue 
FOR SELECT 
USING (true);

CREATE POLICY "Anyone can manage queue" 
ON public.queue 
FOR ALL 
USING (true);