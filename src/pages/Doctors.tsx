import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Plus, Stethoscope, Phone, Mail, MapPin, Clock } from "lucide-react";

export default function Doctors() {
  const [isAddingDoctor, setIsAddingDoctor] = useState(false);
  const [newDoctor, setNewDoctor] = useState({
    name: '', specialization: '', location: '', gender: '', phone: '', email: '',
    available_from: '09:00', available_to: '17:00', is_available: true
  });
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: doctors } = useQuery({
    queryKey: ['doctors'],
    queryFn: async () => {
      const { data } = await supabase
        .from('doctors')
        .select('*')
        .order('created_at', { ascending: false });
      return data || [];
    }
  });

  const addDoctorMutation = useMutation({
    mutationFn: async (doctorData: typeof newDoctor) => {
      const { error } = await supabase
        .from('doctors')
        .insert(doctorData);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['doctors'] });
      setIsAddingDoctor(false);
      setNewDoctor({
        name: '', specialization: '', location: '', gender: '', phone: '', email: '',
        available_from: '09:00', available_to: '17:00', is_available: true
      });
      toast({ title: "Doctor added successfully" });
    },
    onError: (error) => {
      toast({ 
        title: "Error adding doctor", 
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const toggleAvailabilityMutation = useMutation({
    mutationFn: async ({ id, is_available }: { id: string; is_available: boolean }) => {
      const { error } = await supabase
        .from('doctors')
        .update({ is_available })
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['doctors'] });
      toast({ title: "Availability updated successfully" });
    }
  });

  return (
    <div className="space-y-8 animate-slide-up">
      <div className="flex justify-between items-center">
        <div className="space-y-2">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-info bg-clip-text text-transparent">
            Medical Staff
          </h1>
          <p className="text-muted-foreground text-lg">Manage doctor profiles and availability</p>
        </div>
        
        <Dialog open={isAddingDoctor} onOpenChange={setIsAddingDoctor}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-to-r from-primary to-info hover:from-primary/90 hover:to-info/90 text-white shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105">
              <Plus className="h-4 w-4 mr-2" />
              Add Doctor
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl border-0 shadow-2xl bg-gradient-to-br from-background to-primary/5">
            <DialogHeader className="space-y-3">
              <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-primary to-info bg-clip-text text-transparent">
                Add New Doctor
              </DialogTitle>
              <DialogDescription className="text-base">
                Enter doctor information to create a new profile
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-6 animate-fade-in">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-sm font-semibold">Full Name *</Label>
                  <Input
                    id="name"
                    value={newDoctor.name}
                    onChange={(e) => setNewDoctor({ ...newDoctor, name: e.target.value })}
                    placeholder="Dr. John Smith"
                    className="border-2 focus:border-primary transition-colors duration-200"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="specialization" className="text-sm font-semibold">Specialization *</Label>
                  <Input
                    id="specialization"
                    value={newDoctor.specialization}
                    onChange={(e) => setNewDoctor({ ...newDoctor, specialization: e.target.value })}
                    placeholder="Cardiology, Pediatrics, etc."
                    className="border-2 focus:border-primary transition-colors duration-200"
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="location">Location *</Label>
                  <Input
                    id="location"
                    value={newDoctor.location}
                    onChange={(e) => setNewDoctor({ ...newDoctor, location: e.target.value })}
                    placeholder="Enter clinic location"
                  />
                </div>
                <div>
                  <Label htmlFor="gender">Gender</Label>
                  <Input
                    id="gender"
                    value={newDoctor.gender}
                    onChange={(e) => setNewDoctor({ ...newDoctor, gender: e.target.value })}
                    placeholder="Enter gender"
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input
                    id="phone"
                    value={newDoctor.phone}
                    onChange={(e) => setNewDoctor({ ...newDoctor, phone: e.target.value })}
                    placeholder="Enter phone number"
                  />
                </div>
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={newDoctor.email}
                    onChange={(e) => setNewDoctor({ ...newDoctor, email: e.target.value })}
                    placeholder="Enter email address"
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="available_from">Available From</Label>
                  <Input
                    id="available_from"
                    type="time"
                    value={newDoctor.available_from}
                    onChange={(e) => setNewDoctor({ ...newDoctor, available_from: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="available_to">Available To</Label>
                  <Input
                    id="available_to"
                    type="time"
                    value={newDoctor.available_to}
                    onChange={(e) => setNewDoctor({ ...newDoctor, available_to: e.target.value })}
                  />
                </div>
              </div>
              
              <div className="flex items-center space-x-2">
                <Switch
                  id="is_available"
                  checked={newDoctor.is_available}
                  onCheckedChange={(checked) => setNewDoctor({ ...newDoctor, is_available: checked })}
                />
                <Label htmlFor="is_available">Currently Available</Label>
              </div>
              
              <div className="flex justify-end space-x-3 pt-4 border-t">
                <Button variant="outline" onClick={() => setIsAddingDoctor(false)} className="transition-all duration-200">
                  Cancel
                </Button>
                <Button
                  onClick={() => addDoctorMutation.mutate(newDoctor)}
                  disabled={!newDoctor.name || !newDoctor.specialization || !newDoctor.location || addDoctorMutation.isPending}
                  className="bg-gradient-to-r from-primary to-info hover:from-primary/90 hover:to-info/90 text-white shadow-lg transition-all duration-300"
                >
                  {addDoctorMutation.isPending ? "Adding..." : "Add Doctor"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {doctors?.map((doctor, index) => (
          <Card key={doctor.id} className="group hover:shadow-xl transition-all duration-300 border-0 shadow-lg bg-gradient-to-br from-background to-primary/5 hover:scale-105 animate-scale-in" style={{ animationDelay: `${index * 0.1}s` }}>
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-primary to-info rounded-full flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                    <Stethoscope className="h-5 w-5 text-white" />
                  </div>
                  <span className="text-lg font-bold">{doctor.name}</span>
                </div>
                <Badge variant={doctor.is_available ? 'success' : 'destructive'} className="shadow-sm">
                  {doctor.is_available ? 'Available' : 'Unavailable'}
                </Badge>
              </CardTitle>
              <CardDescription className="text-base font-medium text-primary">{doctor.specialization}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
              <div className="flex items-center space-x-3 text-sm bg-background/50 p-3 rounded-lg">
                <MapPin className="h-4 w-4 text-primary" />
                <span className="font-medium">{doctor.location}</span>
              </div>
              
              {doctor.phone && (
                <div className="flex items-center space-x-2 text-sm">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span>{doctor.phone}</span>
                </div>
              )}
              
              {doctor.email && (
                <div className="flex items-center space-x-2 text-sm">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <span>{doctor.email}</span>
                </div>
              )}
              
              <div className="flex items-center space-x-2 text-sm">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span>{doctor.available_from} - {doctor.available_to}</span>
              </div>
              
              {doctor.gender && (
                <div className="text-sm">
                  <span className="text-muted-foreground">Gender: </span>
                  <span>{doctor.gender}</span>
                </div>
              )}
              
              <div className="pt-3 border-t">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Availability</span>
                  <Switch
                    checked={doctor.is_available}
                    onCheckedChange={(checked) => 
                      toggleAvailabilityMutation.mutate({ id: doctor.id, is_available: checked })
                    }
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
        
        {!doctors?.length && (
          <Card className="md:col-span-2 lg:col-span-3">
            <CardContent className="p-12 text-center">
              <Stethoscope className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No doctors registered</h3>
              <p className="text-muted-foreground">Add your first doctor to get started</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}