import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Plus, User, Phone, Mail, Calendar } from "lucide-react";

export default function Patients() {
  const [isAddingPatient, setIsAddingPatient] = useState(false);
  const [newPatient, setNewPatient] = useState({
    name: '', phone: '', email: '', gender: '', date_of_birth: '', address: '', emergency_contact: ''
  });
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: patients } = useQuery({
    queryKey: ['patients'],
    queryFn: async () => {
      const { data } = await supabase
        .from('patients')
        .select('*')
        .order('created_at', { ascending: false });
      return data || [];
    }
  });

  const addPatientMutation = useMutation({
    mutationFn: async (patientData: typeof newPatient) => {
      const { error } = await supabase
        .from('patients')
        .insert(patientData);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patients'] });
      setIsAddingPatient(false);
      setNewPatient({ name: '', phone: '', email: '', gender: '', date_of_birth: '', address: '', emergency_contact: '' });
      toast({ title: "Patient added successfully" });
    },
    onError: (error) => {
      toast({ 
        title: "Error adding patient", 
        description: error.message,
        variant: "destructive"
      });
    }
  });

  return (
    <div className="space-y-8 animate-slide-up">
      <div className="flex justify-between items-center">
        <div className="space-y-2">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-info bg-clip-text text-transparent">
            Patient Registry
          </h1>
          <p className="text-muted-foreground text-lg">Manage patient records and information</p>
        </div>
        
        <Dialog open={isAddingPatient} onOpenChange={setIsAddingPatient}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-to-r from-primary to-info hover:from-primary/90 hover:to-info/90 text-white shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105">
              <Plus className="h-4 w-4 mr-2" />
              Add Patient
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Add New Patient</DialogTitle>
              <DialogDescription>
                Enter patient information to create a new record
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name">Full Name *</Label>
                  <Input
                    id="name"
                    value={newPatient.name}
                    onChange={(e) => setNewPatient({ ...newPatient, name: e.target.value })}
                    placeholder="Enter full name"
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
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={newPatient.email}
                    onChange={(e) => setNewPatient({ ...newPatient, email: e.target.value })}
                    placeholder="Enter email address"
                  />
                </div>
                <div>
                  <Label htmlFor="gender">Gender</Label>
                  <Input
                    id="gender"
                    value={newPatient.gender}
                    onChange={(e) => setNewPatient({ ...newPatient, gender: e.target.value })}
                    placeholder="Enter gender"
                  />
                </div>
              </div>
              
              <div>
                <Label htmlFor="date_of_birth">Date of Birth</Label>
                <Input
                  id="date_of_birth"
                  type="date"
                  value={newPatient.date_of_birth}
                  onChange={(e) => setNewPatient({ ...newPatient, date_of_birth: e.target.value })}
                />
              </div>
              
              <div>
                <Label htmlFor="address">Address</Label>
                <Input
                  id="address"
                  value={newPatient.address}
                  onChange={(e) => setNewPatient({ ...newPatient, address: e.target.value })}
                  placeholder="Enter address"
                />
              </div>
              
              <div>
                <Label htmlFor="emergency_contact">Emergency Contact</Label>
                <Input
                  id="emergency_contact"
                  value={newPatient.emergency_contact}
                  onChange={(e) => setNewPatient({ ...newPatient, emergency_contact: e.target.value })}
                  placeholder="Enter emergency contact"
                />
              </div>
              
              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={() => setIsAddingPatient(false)}>
                  Cancel
                </Button>
                <Button 
                  onClick={() => addPatientMutation.mutate(newPatient)}
                  disabled={!newPatient.name || addPatientMutation.isPending}
                >
                  Add Patient
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {patients?.map((patient) => (
          <Card key={patient.id}>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <User className="h-5 w-5" />
                <span>{patient.name}</span>
              </CardTitle>
              <CardDescription>
                Patient ID: {patient.id.slice(0, 8)}...
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {patient.phone && (
                <div className="flex items-center space-x-2 text-sm">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span>{patient.phone}</span>
                </div>
              )}
              {patient.email && (
                <div className="flex items-center space-x-2 text-sm">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <span>{patient.email}</span>
                </div>
              )}
              {patient.date_of_birth && (
                <div className="flex items-center space-x-2 text-sm">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span>{new Date(patient.date_of_birth).toLocaleDateString()}</span>
                </div>
              )}
              {patient.gender && (
                <div className="text-sm">
                  <span className="text-muted-foreground">Gender: </span>
                  <span>{patient.gender}</span>
                </div>
              )}
              <div className="text-xs text-muted-foreground">
                Registered: {new Date(patient.created_at).toLocaleDateString()}
              </div>
            </CardContent>
          </Card>
        ))}
        
        {!patients?.length && (
          <Card className="md:col-span-2 lg:col-span-3">
            <CardContent className="p-12 text-center">
              <User className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No patients registered</h3>
              <p className="text-muted-foreground">Add your first patient to get started</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}