import { useState, useMemo, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { 
  LayoutDashboard, 
  Sparkles, 
  MessageSquare,
  ListChecks,
  SendHorizontal,
  ClipboardList,
  BookOpen,
  BarChart3,
  Users,
  User,
  ChevronLeft, 
  LogOut,
  GraduationCap,
  Settings,
  CreditCard,
  Database,
  Building2,
  Shield,
  AlertTriangle,
  Menu,
  X,
  Globe,
  Palette,
  Target,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import SuperAdminToggle from "./SuperAdminToggle";
import NotificationBell from "./NotificationBell";
import { SuperAdminOrgSwitcher } from "./SuperAdminOrgSwitcher";
import { useRoleAccess, Feature } from "@/hooks/useRoleAccess";

interface NavItem {
  name: string;
  href: string;
  icon: React.ElementType;
  badge?: number;
  feature: Feature;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

const navigation: NavSection[] = [
  {
    title: "WORKSPACE",
    items: [
      { name: "Overview", href: "/dashboard", icon: LayoutDashboard, feature: "overview" },
      { name: "Ad Generator", href: "/dashboard/ad-generator", icon: Sparkles, feature: "ad-generator" },
      { name: "Ad Destinations", href: "/dashboard/social-media", icon: MessageSquare, feature: "social-media" },
      { name: "My Submissions", href: "/dashboard/my-submissions", icon: SendHorizontal, feature: "my-submissions" },
      { name: "Brand Hub", href: "/dashboard/brand-hub", icon: Palette, feature: "brand-hub" },
    ],
  },
  {
    title: "COMPLIANCE",
    items: [
      { name: "Review Queue", href: "/dashboard/review-queue", icon: ListChecks, badge: 0, feature: "review-queue" },
      { name: "Regulatory Monitor", href: "/dashboard/regulatory", icon: AlertTriangle, feature: "review-queue" },
      { name: "Impact & Remediation", href: "/dashboard/regulatory-impact", icon: Target, feature: "regulatory-impact" },
      { name: "Active Sources", href: "/dashboard/regulatory?tab=sources", icon: Globe, feature: "review-queue" },
      { name: "Ask Regulatory", href: "/dashboard/regulatory-chat", icon: Sparkles, feature: "regulatory-chat" },
      { name: "Training Logs", href: "/dashboard/training-logs", icon: GraduationCap, feature: "training-logs" },
      { name: "Audit Log", href: "/dashboard/audit-log", icon: ClipboardList, feature: "audit-log" },
      { name: "Knowledge Base", href: "/dashboard/knowledge-base", icon: BookOpen, feature: "knowledge-base" },
    ],
  },
  {
    title: "INSIGHTS",
    items: [
      { name: "Analytics Dashboard", href: "/dashboard/compliance-analytics", icon: BarChart3, feature: "compliance-analytics" },
    ],
  },
  {
    title: "ACCOUNT",
    items: [
      { name: "Team", href: "/dashboard/team", icon: Users, feature: "team" },
      { name: "Profile", href: "/dashboard/profile", icon: User, feature: "profile" },
      { name: "Settings", href: "/dashboard/settings", icon: Settings, feature: "settings" },
      { name: "Billing", href: "/dashboard/billing", icon: CreditCard, feature: "billing" },
      { name: "Connections", href: "/dashboard/connections", icon: Database, feature: "connections" },
    ],
  },
  {
    title: "SUPER ADMIN",
    items: [
      { name: "Admin Console", href: "/dashboard/admin-console", icon: Shield, feature: "admin-console" },
      { name: "Enterprise Inquiries", href: "/dashboard/enterprise-inquiries", icon: Building2, feature: "enterprise-inquiries" },
    ],
  },
];

interface AppSidebarProps {
  children: React.ReactNode;
  pendingReviewCount?: number;
}

const AppSidebar = ({ children, pendingReviewCount: propCount }: AppSidebarProps) => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [fetchedReviewCount, setFetchedReviewCount] = useState<number>(0);
  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { hasAccess, currentRoleLabel, currentRole } = useRoleAccess();

  // Use prop count if explicitly provided (non-undefined), otherwise fetch it
  const pendingReviewCount = propCount !== undefined ? propCount : fetchedReviewCount;

  useEffect(() => {
    // Only fetch if no prop was provided
    if (propCount !== undefined) return;

    const fetchPendingCount = async () => {
      try {
        const { data: userData } = await supabase.auth.getUser();
        if (!userData.user) return;

        const { count, error } = await supabase
          .from("review_queue")
          .select("*", { count: "exact", head: true })
          .eq("status", "new");

        if (!error && count !== null) {
          setFetchedReviewCount(count);
        }
      } catch (err) {
        console.error("Error fetching review count:", err);
      }
    };

    fetchPendingCount();
  }, [propCount, location.pathname]);

  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast({
        title: "Error signing out",
        description: error.message,
        variant: "destructive",
      });
    } else {
      navigate("/");
    }
  };

  const handleNavClick = () => {
    setMobileOpen(false);
  };

  // Filter navigation based on role access and update badge counts
  const filteredNavigation = useMemo(() => {
    return navigation
      .map(section => ({
        ...section,
        items: section.items
          .filter(item => hasAccess(item.feature))
          .map(item => ({
            ...item,
            badge: item.name === "Review Queue" ? pendingReviewCount : item.badge,
          })),
      }))
      .filter(section => section.items.length > 0);
  }, [hasAccess, pendingReviewCount]);

  const sidebarContent = (
    <>
      {/* Logo */}
      <div className="flex items-center justify-between px-4 h-14 border-b border-sidebar-border">
        <div className="flex items-center gap-3">
          {collapsed ? (
            <img src="/favicon-64.png" alt="QINIX" className="h-8 w-8 flex-shrink-0" />
          ) : (
            <img src="/brand/qinix-logo-horizontal.png" alt="QINIX" className="h-8 w-auto object-contain " />
          )}
        </div>
        <div className="flex items-center gap-1">
          {!collapsed && <NotificationBell />}
          {/* Mobile close button */}
          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 rounded-lg hover:bg-sidebar-accent transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Super Admin Toggle + Org Switcher */}
      {!collapsed && (
        <div className="px-2 py-2 border-b border-sidebar-border space-y-2">
          <SuperAdminToggle />
          <SuperAdminOrgSwitcher onChange={() => window.location.reload()} />
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-2 py-4 scrollbar-sidebar">
        {filteredNavigation.map((section) => (
          <div key={section.title} className="mb-6">
            {!collapsed && (
              <h3 className="px-3 mb-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                {section.title}
              </h3>
            )}
            <div className="space-y-1">
              {section.items.map((item) => {
                const fullPath = location.pathname + location.search;
                const isActive = fullPath === item.href || 
                  (item.href === "/dashboard/regulatory" && location.pathname === "/dashboard/regulatory" && !location.search) ||
                  (item.href !== "/dashboard" && !item.href.includes("?") && location.pathname.startsWith(item.href) && !location.search);
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    onClick={handleNavClick}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2 rounded-lg transition-colors relative",
                      isActive
                        ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                        : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                    )}
                  >
                    <item.icon className={cn("w-4 h-4 flex-shrink-0")} />
                    {!collapsed && (
                      <>
                        <span className="truncate text-sm">{item.name}</span>
                        {item.badge !== undefined && item.badge > 0 && (
                          <Badge 
                            variant="destructive" 
                            className="ml-auto h-5 min-w-5 px-1.5 text-xs"
                          >
                            {item.badge}
                          </Badge>
                        )}
                      </>
                    )}
                    {collapsed && item.badge !== undefined && item.badge > 0 && (
                      <span className="absolute -top-1 -right-1 w-4 h-4 bg-destructive text-destructive-foreground text-[10px] font-medium rounded-full flex items-center justify-center">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Sign Out */}
      <div className="px-2 py-4 border-t border-sidebar-border">
        <Button
          variant="ghost"
          onClick={handleSignOut}
          className={cn(
            "w-full justify-start gap-3 px-3 py-2 text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground",
            collapsed && "justify-center px-0"
          )}
        >
          <LogOut className="w-4 h-4 flex-shrink-0" />
          {!collapsed && <span className="text-sm">Sign Out</span>}
        </Button>
      </div>

      {/* Collapse Toggle - desktop only */}
      <div className="hidden lg:block px-3 py-3 border-t border-sidebar-border">
        <button
          onClick={() => setCollapsed(!collapsed)}
          className={cn(
            "group flex items-center justify-center gap-2 w-full py-2 rounded-lg",
            "bg-sidebar-accent/50 hover:bg-sidebar-accent",
            "text-sidebar-foreground/60 hover:text-sidebar-foreground",
            "transition-all duration-200 ease-out",
            "border border-sidebar-border/50 hover:border-sidebar-border",
            "hover:shadow-sm"
          )}
        >
          <div className={cn(
            "flex items-center justify-center w-6 h-6 rounded-md",
            "bg-sidebar-accent group-hover:bg-primary/10",
            "transition-all duration-200"
          )}>
            <ChevronLeft className={cn(
              "w-3.5 h-3.5 transition-transform duration-300 ease-out",
              collapsed && "rotate-180"
            )} />
          </div>
          {!collapsed && (
            <span className="text-xs font-medium">Collapse</span>
          )}
        </button>
      </div>
    </>
  );

  return (
    <div className="flex h-screen bg-background">
      {/* Mobile Header */}
      <div className="fixed top-0 left-0 right-0 z-40 lg:hidden flex items-center h-14 px-4 bg-sidebar border-b border-sidebar-border">
        <button
          onClick={() => setMobileOpen(true)}
          className="p-2 rounded-lg text-sidebar-foreground hover:bg-sidebar-accent transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2 ml-3">
          <img src="/brand/qinix-logo-horizontal.png" alt="QINIX" className="h-7 w-auto object-contain " />
        </div>
        <div className="ml-auto">
          <NotificationBell />
        </div>
      </div>

      {/* Mobile Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar - Desktop: static, Mobile: slide-over */}
      <aside
        className={cn(
          "flex flex-col bg-sidebar text-sidebar-foreground border-r border-sidebar-border",
          // Desktop
          "hidden lg:flex transition-all duration-300",
          collapsed ? "lg:w-16" : "lg:w-60",
          // Mobile overlay
          mobileOpen && "!flex fixed inset-y-0 left-0 z-50 w-72 shadow-xl"
        )}
      >
        {sidebarContent}
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto bg-background scrollbar-thin pt-14 lg:pt-0">
        {children}
      </main>
    </div>
  );
};

export default AppSidebar;
