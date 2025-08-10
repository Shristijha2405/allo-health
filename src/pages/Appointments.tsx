import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Plus, Calendar, Clock, User, Stethoscope } from "lucide-react";

export default function Appointments() {
  const [isAddingAppointment, setIsAddingAppointment] = useState(false);
  const [newAppointment, setNewAppointment] = useState({
    patient_id: '', doctor_id: '', appointment_date: '', appointment_time: '', notes: ''
  });
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: appointments } = useQuery({
    queryKey: ['appointments'],
    queryFn: async () => {
      const { data } = await supabase
        .from('appointments')
        .select(`
          *,
          patients!inner(name, phone),
          doctors!inner(name, specialization)
        `)
        .order('appointment_date', { ascending: true })
        .order('appointment_time', { ascending: true });
      return data || [];
    }
  });

  const { data: patients } = useQuery({
    queryKey: ['patients'],
    queryFn: async () => {
      const { data } = await supabase.from('patients').select('*');
      return data || [];
    }
  });

  const { data: doctors } = useQuery({
    queryKey: ['doctors'],
    queryFn: async () => {
      const { data } = await supabase.from('doctors').select('*');
      return data || [];
    }
  });

  const addAppointmentMutation = useMutation({
    mutationFn: async (appointmentData: typeof newAppointment) => {
      const { error } = await supabase
        .from('appointments')
        .insert(appointmentData);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appointments'] });
      setIsAddingAppointment(false);
      setNewAppointment({ patient_id: '', doctor_id: '', appointment_date: '', appointment_time: '', notes: '' });
      toast({ title: "Appointment scheduled successfully" });
    },
    onError: (error) => {
      toast({ 
        title: "Error scheduling appointment", 
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: 'scheduled' | 'completed' | 'cancelled' | 'rescheduled' }) => {
      const { error } = await supabase
        .from('appointments')
        .update({ status })
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appointments'] });
      toast({ title: "Appointment status updated" });
    }
  });

  const getStatusBadge = (status: string) => {
    const variants = {
      scheduled: 'default',
      completed: 'success',
      cancelled: 'destructive',
      rescheduled: 'warning'
    } as const;
    
    return <Badge variant={variants[status as keyof typeof variants] || 'default'}>{status}</Badge>;
  };

  const isToday = (date: string) => {
    const today = new Date().toISOString().split('T')[0];
    return date === today;
  };

  const isPast = (date: string, time: string) => {
    const appointmentDateTime = new Date(`${date}T${time}`);
    return appointmentDateTime < new Date();
  };

  return (
    <div className="space-y-8 animate-slide-up">
      <div className="flex justify-between items-center">
        <div className="space-y-2">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-info bg-clip-text text-transparent">
            Appointment Scheduler
          </h1>
          <p className="text-muted-foreground text-lg">Schedule and manage patient appointments</p>
        </div>
        
        <Dialog open={isAddingAppointment} onOpenChange={setIsAddingAppointment}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Schedule Appointment
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Schedule New Appointment</DialogTitle>
              <DialogDescription>
                Create a new appointment for a patient
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="patient">Patient *</Label>
                  <Select value={newAppointment.patient_id} onValueChange={(value) => setNewAppointment({ ...newAppointment, patient_id: value })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a patient" />
                    </SelectTrigger>
                    <SelectContent>
                      {patients?.map((patient) => (
                        <SelectItem key={patient.id} value={patient.id}>
                          {patient.name} {patient.phone && `(${patient.phone})`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="doctor">Doctor *</Label>
                  <Select value={newAppointment.doctor_id} onValueChange={(value) => setNewAppointment({ ...newAppointment, doctor_id: value })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a doctor" />
                    </SelectTrigger>
                    <SelectContent>
                      {doctors?.map((doctor) => (
                        <SelectItem key={doctor.id} value={doctor.id}>
                          {doctor.name} - {doctor.specialization}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="appointment_date">Date *</Label>
                  <Input
                    id="appointment_date"
                    type="date"
                    value={newAppointment.appointment_date}
                    onChange={(e) => setNewAppointment({ ...newAppointment, appointment_date: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="appointment_time">Time *</Label>
                  <Input
                    id="appointment_time"
                    type="time"
                    value={newAppointment.appointment_time}
                    onChange={(e) => setNewAppointment({ ...newAppointment, appointment_time: e.target.value })}
                  />
                </div>
              </div>
              
              <div>
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  value={newAppointment.notes}
                  onChange={(e) => setNewAppointment({ ...newAppointment, notes: e.target.value })}
                  placeholder="Enter any notes or special instructions"
                />
              </div>
              
              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={() => setIsAddingAppointment(false)}>
                  Cancel
                </Button>
                <Button 
                  onClick={() => addAppointmentMutation.mutate(newAppointment)}
                  disabled={!newAppointment.patient_id || !newAppointment.doctor_id || !newAppointment.appointment_date || !newAppointment.appointment_time || addAppointmentMutation.isPending}
                >
                  Schedule Appointment
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4">
        {appointments?.map((appointment) => (
          <Card key={appointment.id} className={isToday(appointment.appointment_date) ? 'border-primary' : ''}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="flex flex-col items-center">
                    <Calendar className="h-6 w-6 text-primary mb-1" />
                    <div className="text-center">
                      <div className="text-sm font-medium">
                        {new Date(appointment.appointment_date).toLocaleDateString('en-US', { 
                          month: 'short', 
                          day: 'numeric' 
                        })}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {new Date(appointment.appointment_date).getFullYear()}
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <h3 className="font-semibold text-lg flex items-center space-x-2">
                      <User className="h-4 w-4" />
                      <span>{appointment.patients?.name}</span>
                    </h3>
                    <p className="text-muted-foreground flex items-center space-x-2">
                      <Stethoscope className="h-4 w-4" />
                      <span>{appointment.doctors?.name} - {appointment.doctors?.specialization}</span>
                    </p>
                    {appointment.patients?.phone && (
                      <p className="text-sm text-muted-foreground">{appointment.patients.phone}</p>
                    )}
                    {appointment.notes && (
                      <p className="text-sm text-muted-foreground mt-1">{appointment.notes}</p>
                    )}
                  </div>
                </div>
                
                <div className="flex items-center space-x-4">
                  <div className="text-right">
                    <div className="flex items-center space-x-2">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium">
                        {appointment.appointment_time}
                      </span>
                    </div>
                    {isToday(appointment.appointment_date) && (
                      <Badge variant="info" className="mt-1">Today</Badge>
                    )}
                    {isPast(appointment.appointment_date, appointment.appointment_time) && appointment.status !== 'completed' && (
                      <Badge variant="warning" className="mt-1">Overdue</Badge>
                    )}
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    {getStatusBadge(appointment.status)}
                  </div>
                  
                  <div className="flex space-x-2">
                    {appointment.status === 'scheduled' && (
                      <Button 
                        size="sm"
                        onClick={() => updateStatusMutation.mutate({ id: appointment.id, status: 'completed' })}
                      >
                        Complete
                      </Button>
                    )}
                    {appointment.status !== 'completed' && appointment.status !== 'cancelled' && (
                      <Button 
                        size="sm" 
                        variant="destructive"
                        onClick={() => updateStatusMutation.mutate({ id: appointment.id, status: 'cancelled' })}
                      >
                        Cancel
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
        
        {!appointments?.length && (
          <Card>
            <CardContent className="p-12 text-center">
              <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No appointments scheduled</h3>
              <p className="text-muted-foreground">Schedule your first appointment to get started</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}