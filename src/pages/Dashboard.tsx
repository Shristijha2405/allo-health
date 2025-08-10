import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, UserCheck, Calendar, Clock } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export default function Dashboard() {
  const { data: queueStats } = useQuery({
    queryKey: ['queue-stats'],
    queryFn: async () => {
      const today = new Date().toISOString().split('T')[0];
      
      const [queueCount, waitingCount, todayAppointments] = await Promise.all([
        supabase.from('queue').select('*', { count: 'exact' }).eq('check_in_date', today),
        supabase.from('queue').select('*', { count: 'exact' }).eq('status', 'waiting').eq('check_in_date', today),
        supabase.from('appointments').select('*', { count: 'exact' }).eq('appointment_date', today)
      ]);

      return {
        totalInQueue: queueCount.count || 0,
        waiting: waitingCount.count || 0,
        todayAppointments: todayAppointments.count || 0
      };
    }
  });

  const { data: recentQueue } = useQuery({
    queryKey: ['recent-queue'],
    queryFn: async () => {
      const today = new Date().toISOString().split('T')[0];
      const { data } = await supabase
        .from('queue')
        .select(`
          *,
          patients!inner(name),
          doctors(name)
        `)
        .eq('check_in_date', today)
        .order('queue_number', { ascending: true })
        .limit(10);
      
      return data || [];
    }
  });

  const getStatusBadge = (status: string) => {
    const variants = {
      waiting: 'default',
      with_doctor: 'info',
      completed: 'success'
    } as const;
    
    return <Badge variant={variants[status as keyof typeof variants] || 'default'}>{status.replace('_', ' ')}</Badge>;
  };

  return (
    <div className="space-y-8 animate-slide-up">
      <div className="space-y-2">
        <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-info bg-clip-text text-transparent">
          Medical Dashboard
        </h1>
        <p className="text-muted-foreground text-lg">Overview of clinic operations</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card className="hover:shadow-lg transition-all duration-300 border-0 shadow-md bg-gradient-to-br from-background to-primary/5">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total in Queue</CardTitle>
            <UserCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{queueStats?.totalInQueue || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Waiting</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{queueStats?.waiting || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Today's Appointments</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{queueStats?.todayAppointments || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Patients</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{(queueStats?.totalInQueue || 0) + (queueStats?.todayAppointments || 0)}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Today's Queue</CardTitle>
          <CardDescription>Current patients in queue</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {recentQueue?.map((item) => (
              <div key={item.id} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-sm font-bold">
                    {item.queue_number}
                  </div>
                  <div>
                    <p className="font-medium">{item.patients?.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {item.doctors?.name || 'No doctor assigned'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  {getStatusBadge(item.status)}
                  <span className="text-sm text-muted-foreground">
                    {new Date(item.check_in_time).toLocaleTimeString()}
                  </span>
                </div>
              </div>
            ))}
            {!recentQueue?.length && (
              <p className="text-center text-muted-foreground py-8">No patients in queue today</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}