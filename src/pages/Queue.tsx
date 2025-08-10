import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Plus, UserCheck, Clock, User } from "lucide-react";

export default function Queue() {
  const [isAddingPatient, setIsAddingPatient] = useState(false);
  const [newPatient, setNewPatient] = useState({ name: '', phone: '', doctorId: '' });
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: queue } = useQuery({
    queryKey: ['queue'],
    queryFn: async () => {
      const today = new Date().toISOString().split('T')[0];
      const { data } = await supabase
        .from('queue')
        .select(`
          *,
          patients!inner(name, phone),
          doctors(name)
        `)
        .eq('check_in_date', today)
        .order('queue_number', { ascending: true });
      
      return data || [];
    }
  });

  const { data: doctors } = useQuery({
    queryKey: ['doctors'],
    queryFn: async () => {
      const { data } = await supabase
        .from('doctors')
        .select('*')
        .eq('is_available', true);
      return data || [];
    }
  });

  const addToQueueMutation = useMutation({
    mutationFn: async (patientData: typeof newPatient) => {
      // First check if patient exists
      let patient;
      const { data: existingPatient } = await supabase
        .from('patients')
        .select('*')
        .eq('phone', patientData.phone)
        .single();

      if (existingPatient) {
        patient = existingPatient;
      } else {
        // Create new patient
        const { data: newPatientRecord, error } = await supabase
          .from('patients')
          .insert({
            name: patientData.name,
            phone: patientData.phone
          })
          .select()
          .single();

        if (error) throw error;
        patient = newPatientRecord;
      }

      // Get next queue number
      const { data: nextNumber } = await supabase.rpc('get_next_queue_number');

      // Add to queue
      const { error: queueError } = await supabase
        .from('queue')
        .insert({
          patient_id: patient.id,
          doctor_id: patientData.doctorId || null,
          queue_number: nextNumber,
          status: 'waiting'
        });

      if (queueError) throw queueError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['queue'] });
      setIsAddingPatient(false);
      setNewPatient({ name: '', phone: '', doctorId: '' });
      toast({ title: "Patient added to queue successfully" });
    },
    onError: (error) => {
      toast({ 
        title: "Error adding patient to queue", 
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: 'waiting' | 'with_doctor' | 'completed' | 'cancelled' }) => {
      const { error } = await supabase
        .from('queue')
        .update({ status })
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['queue'] });
      toast({ title: "Status updated successfully" });
    }
  });

  const getStatusBadge = (status: string) => {
    const variants = {
      waiting: 'default',
      with_doctor: 'warning',
      completed: 'success'
    } as const;
    
    return <Badge variant={variants[status as keyof typeof variants] || 'default'}>{status.replace('_', ' ')}</Badge>;
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'waiting': return <Clock className="h-4 w-4" />;
      case 'with_doctor': return <UserCheck className="h-4 w-4" />;
      case 'completed': return <User className="h-4 w-4" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  return (
    <div className="space-y-8 animate-slide-up">
      <div className="flex justify-between items-center">
        <div className="space-y-2">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-info bg-clip-text text-transparent">
            Queue Management
          </h1>
          <p className="text-muted-foreground text-lg">Manage patient queue and check-ins</p>
        </div>
        
        <Dialog open={isAddingPatient} onOpenChange={setIsAddingPatient}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add to Queue
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Patient to Queue</DialogTitle>
              <DialogDescription>
                Enter patient details to add them to today's queue
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="name">Patient Name</Label>
                <Input
                  id="name"
                  value={newPatient.name}
                  onChange={(e) => setNewPatient({ ...newPatient, name: e.target.value })}
                  placeholder="Enter patient name"
                />
              </div>
              <div>
                <Label htmlFor="phone">Phone Number</Label>
                <Input
                  id="phone"
                  value={newPatient.phone}
                  onChange={(e) => setNewPatient({ ...newPatient, phone: e.target.value })}
                  placeholder="Enter phone number"
                />
              </div>
              <div>
                <Label htmlFor="doctor">Preferred Doctor (Optional)</Label>
                <Select value={newPatient.doctorId} onValueChange={(value) => setNewPatient({ ...newPatient, doctorId: value })}>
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
              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={() => setIsAddingPatient(false)}>
                  Cancel
                </Button>
                <Button 
                  onClick={() => addToQueueMutation.mutate(newPatient)}
                  disabled={!newPatient.name || !newPatient.phone || addToQueueMutation.isPending}
                >
                  Add to Queue
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4">
        {queue?.map((item) => (
          <Card key={item.id}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-lg font-bold">
                    {item.queue_number}
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg">{item.patients?.name}</h3>
                    <p className="text-muted-foreground">{item.patients?.phone}</p>
                    <p className="text-sm text-muted-foreground">
                      Doctor: {item.doctors?.name || 'Not assigned'}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-4">
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground">Check-in time</p>
                    <p className="font-medium">{new Date(item.check_in_time).toLocaleTimeString()}</p>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    {getStatusIcon(item.status)}
                    {getStatusBadge(item.status)}
                  </div>
                  
                  <div className="flex space-x-2">
                    {item.status === 'waiting' && (
                      <Button 
                        size="sm"
                        onClick={() => updateStatusMutation.mutate({ id: item.id, status: 'with_doctor' })}
                      >
                        Call In
                      </Button>
                    )}
                    {item.status === 'with_doctor' && (
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => updateStatusMutation.mutate({ id: item.id, status: 'completed' })}
                      >
                        Complete
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
        
        {!queue?.length && (
          <Card>
            <CardContent className="p-12 text-center">
              <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No patients in queue</h3>
              <p className="text-muted-foreground">Add patients to the queue to get started</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}