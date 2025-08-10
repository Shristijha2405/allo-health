import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { Toaster } from "@/components/ui/toaster";

interface AppLayoutProps {
  children: React.ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  return (
    <SidebarProvider>
      <div className="min-h-screen w-full flex">
        <AppSidebar />
        <div className="flex-1 flex flex-col">
          <header className="h-16 border-b bg-gradient-to-r from-primary/5 to-info/5 backdrop-blur-md supports-[backdrop-filter]:bg-background/90 sticky top-0 z-50 shadow-sm">
            <div className="container flex items-center h-full px-6">
              <SidebarTrigger className="mr-4 hover:bg-background/80 transition-colors duration-200" />
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-gradient-to-br from-primary to-info rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-sm">CM</span>
                </div>
                <h1 className="text-xl font-bold bg-gradient-to-r from-primary to-info bg-clip-text text-transparent">
                  Clinic Management System
                </h1>
              </div>
            </div>
          </header>
          <main className="flex-1 container py-8 px-6 bg-gradient-to-br from-background via-background to-primary/5 min-h-screen">
            <div className="animate-fade-in">
              {children}
            </div>
          </main>
        </div>
      </div>
      <Toaster />
    </SidebarProvider>
  );
}