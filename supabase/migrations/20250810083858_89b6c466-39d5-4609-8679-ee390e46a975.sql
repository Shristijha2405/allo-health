-- Create app_role enum for user roles
CREATE TYPE public.app_role AS ENUM ('front_desk', 'admin');

-- Create patient_status enum for queue management
CREATE TYPE public.patient_status AS ENUM ('waiting', 'with_doctor', 'completed', 'cancelled');

-- Create appointment_status enum
CREATE TYPE public.appointment_status AS ENUM ('scheduled', 'completed', 'cancelled', 'rescheduled');

-- Create priority enum for queue
CREATE TYPE public.priority AS ENUM ('normal', 'urgent', 'emergency');

-- Create profiles table for additional user information
CREATE TABLE public.profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  phone TEXT,
  role app_role NOT NULL DEFAULT 'front_desk',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create doctors table
CREATE TABLE public.doctors (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  specialization TEXT NOT NULL,
  gender TEXT CHECK (gender IN ('male', 'female', 'other')),
  location TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  available_from TIME DEFAULT '09:00:00',
  available_to TIME DEFAULT '17:00:00',
  is_available BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create patients table
CREATE TABLE public.patients (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  date_of_birth DATE,
  gender TEXT CHECK (gender IN ('male', 'female', 'other')),
  address TEXT,
  emergency_contact TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create appointments table
CREATE TABLE public.appointments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  doctor_id UUID NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  appointment_date DATE NOT NULL,
  appointment_time TIME NOT NULL,
  status appointment_status NOT NULL DEFAULT 'scheduled',
  notes TEXT,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(doctor_id, appointment_date, appointment_time)
);

-- Create queue table with a date column
CREATE TABLE public.queue (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  queue_number INTEGER NOT NULL,
  status patient_status NOT NULL DEFAULT 'waiting',
  priority priority NOT NULL DEFAULT 'normal',
  check_in_time TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  check_in_date DATE NOT NULL DEFAULT CURRENT_DATE,
  doctor_id UUID REFERENCES public.doctors(id),
  notes TEXT,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(queue_number, check_in_date)
);

-- Enable Row Level Security
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doctors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.queue ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for profiles
CREATE POLICY "Users can view their own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Create RLS policies for doctors (front desk staff can manage)
CREATE POLICY "Authenticated users can view doctors" ON public.doctors
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can manage doctors" ON public.doctors
  FOR ALL TO authenticated USING (true);

-- Create RLS policies for patients (front desk staff can manage)
CREATE POLICY "Authenticated users can view patients" ON public.patients
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can manage patients" ON public.patients
  FOR ALL TO authenticated USING (true);

-- Create RLS policies for appointments (front desk staff can manage)
CREATE POLICY "Authenticated users can view appointments" ON public.appointments
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can manage appointments" ON public.appointments
  FOR ALL TO authenticated USING (true);

-- Create RLS policies for queue (front desk staff can manage)
CREATE POLICY "Authenticated users can view queue" ON public.queue
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can manage queue" ON public.queue
  FOR ALL TO authenticated USING (true);

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create function to set check_in_date
CREATE OR REPLACE FUNCTION public.set_check_in_date()
RETURNS TRIGGER AS $$
BEGIN
  NEW.check_in_date = DATE(NEW.check_in_time);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for automatic timestamp updates
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_doctors_updated_at
  BEFORE UPDATE ON public.doctors
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_patients_updated_at
  BEFORE UPDATE ON public.patients
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_appointments_updated_at
  BEFORE UPDATE ON public.appointments
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_queue_updated_at
  BEFORE UPDATE ON public.queue
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create trigger to set check_in_date
CREATE TRIGGER set_queue_check_in_date
  BEFORE INSERT OR UPDATE ON public.queue
  FOR EACH ROW
  EXECUTE FUNCTION public.set_check_in_date();

-- Create function to handle new user registration
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name, role)
  VALUES (
    NEW.id, 
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', 'User'),
    'front_desk'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for new user registration
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Create function to get next queue number
CREATE OR REPLACE FUNCTION public.get_next_queue_number()
RETURNS INTEGER AS $$
DECLARE
  next_number INTEGER;
BEGIN
  SELECT COALESCE(MAX(queue_number), 0) + 1
  INTO next_number
  FROM public.queue
  WHERE check_in_date = CURRENT_DATE;
  
  RETURN next_number;
END;
$$ LANGUAGE plpgsql;

-- Insert sample doctors data
INSERT INTO public.doctors (name, specialization, gender, location, phone, email) VALUES
  ('Dr. Sarah Johnson', 'General Medicine', 'female', 'Room 101', '+1-555-0101', 'sarah.johnson@allohealth.com'),
  ('Dr. Michael Chen', 'Cardiology', 'male', 'Room 201', '+1-555-0102', 'michael.chen@allohealth.com'),
  ('Dr. Emily Rodriguez', 'Pediatrics', 'female', 'Room 102', '+1-555-0103', 'emily.rodriguez@allohealth.com'),
  ('Dr. James Wilson', 'Orthopedics', 'male', 'Room 301', '+1-555-0104', 'james.wilson@allohealth.com'),
  ('Dr. Lisa Park', 'Dermatology', 'female', 'Room 103', '+1-555-0105', 'lisa.park@allohealth.com'),
  ('Dr. Robert Taylor', 'Neurology', 'male', 'Room 401', '+1-555-0106', 'robert.taylor@allohealth.com');