import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/lib/theme";
import { SidebarProvider } from "@/lib/sidebar-context";
import { OnboardingModal } from "@/components/onboarding-modal";
import CyberSidebar, { FullSidebar, FloatingDeployButton } from "@/components/cyber-sidebar";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import SharePage from "@/pages/share";
import Dashboard from "@/pages/dashboard";
import TemplatesPage from "@/pages/templates";
import SettingsPage from "@/pages/settings";
import WizardPage from "@/pages/wizard";
import MediaPage from "@/pages/media";
import HistoryPage from "@/pages/history";
import AgentPage from "@/pages/agent";
import ProjectsPage from "@/pages/projects";
import WorkspacePage from "@/pages/workspace";

const queryClient = new QueryClient();

function Router() {
  const [location] = useLocation();
  const isIDE = location.startsWith("/workspace/");

  return (
    <>
      {/* Full sidebar — desktop only, hidden in IDE */}
      {!isIDE && <FullSidebar />}

      {/* Mobile drawer */}
      {!isIDE && <CyberSidebar />}

      {/* Onboarding */}
      {!isIDE && <OnboardingModal />}

      {/* Floating deploy button */}
      {!isIDE && <FloatingDeployButton />}

      {/* Content — offset by sidebar width on desktop */}
      <div className={!isIDE ? "md:pl-[220px]" : ""}>
        <Switch>
          <Route path="/" component={Home} />
          <Route path="/s/:id" component={SharePage} />
          <Route path="/dashboard" component={Dashboard} />
          <Route path="/templates" component={TemplatesPage} />
          <Route path="/settings" component={SettingsPage} />
          <Route path="/wizard" component={WizardPage} />
          <Route path="/media" component={MediaPage} />
          <Route path="/history" component={HistoryPage} />
          <Route path="/agent" component={AgentPage} />
          <Route path="/projects" component={ProjectsPage} />
          <Route path="/workspace/:id" component={WorkspacePage} />
          <Route component={NotFound} />
        </Switch>
      </div>
    </>
  );
}

function App() {
  return (
    <ThemeProvider>
      <SidebarProvider>
        <QueryClientProvider client={queryClient}>
          <TooltipProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
              <Router />
            </WouterRouter>
            <Toaster />
          </TooltipProvider>
        </QueryClientProvider>
      </SidebarProvider>
    </ThemeProvider>
  );
}

export default App;
