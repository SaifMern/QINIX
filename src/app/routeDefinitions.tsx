import { lazy } from "react";
import type { RouteObject } from "react-router-dom";

const Index = lazy(() => import("@/pages/Index"));
const Auth = lazy(() => import("@/pages/Auth"));
const OAuthConsent = lazy(() => import("@/pages/OAuthConsent"));
const Contact = lazy(() => import("@/pages/Contact"));

const Overview = lazy(() => import("@/pages/dashboard/Overview"));
const AdGenerator = lazy(() => import("@/pages/dashboard/AdGenerator"));
const ReviewQueue = lazy(() => import("@/pages/dashboard/ReviewQueue"));
const RegulatoryDashboard = lazy(() => import("@/pages/dashboard/RegulatoryDashboard"));
const AuditLog = lazy(() => import("@/pages/dashboard/AuditLog"));
const KnowledgeBase = lazy(() => import("@/pages/dashboard/KnowledgeBase"));
const BrandHub = lazy(() => import("@/pages/dashboard/BrandHub"));
const RegulatoryChatPage = lazy(() => import("@/pages/dashboard/RegulatoryChatPage"));
const RegulatoryImpact = lazy(() => import("@/pages/dashboard/RegulatoryImpact"));
const ComplianceAnalytics = lazy(() => import("@/pages/dashboard/ComplianceAnalytics"));
const TrainingLogs = lazy(() => import("@/pages/dashboard/TrainingLogs"));
const Team = lazy(() => import("@/pages/dashboard/Team"));
const Profile = lazy(() => import("@/pages/dashboard/Profile"));
const Settings = lazy(() => import("@/pages/dashboard/Settings"));
const Billing = lazy(() => import("@/pages/dashboard/Billing"));
const Connections = lazy(() => import("@/pages/dashboard/Connections"));
const SocialMedia = lazy(() => import("@/pages/dashboard/SocialMedia"));
const EnterpriseInquiries = lazy(() => import("@/pages/dashboard/EnterpriseInquiries"));
const MySubmissions = lazy(() => import("@/pages/dashboard/MySubmissions"));
const AdminConsole = lazy(() => import("@/pages/dashboard/AdminConsole"));

const Integrations = lazy(() => import("@/pages/Integrations"));
const Updates = lazy(() => import("@/pages/Updates"));
const Careers = lazy(() => import("@/pages/Careers"));
const Blog = lazy(() => import("@/pages/Blog"));
const BlogPost = lazy(() => import("@/pages/BlogPost"));
const Press = lazy(() => import("@/pages/Press"));
const Documentation = lazy(() => import("@/pages/Documentation"));
const HelpCenter = lazy(() => import("@/pages/HelpCenter"));
const ApiReference = lazy(() => import("@/pages/ApiReference"));
const Community = lazy(() => import("@/pages/Community"));
const Privacy = lazy(() => import("@/pages/Privacy"));
const Terms = lazy(() => import("@/pages/Terms"));
const Security = lazy(() => import("@/pages/Security"));
const Compliance = lazy(() => import("@/pages/Compliance"));
const Install = lazy(() => import("@/pages/Install"));
const Pricing = lazy(() => import("@/pages/Pricing"));
const ProductOverview = lazy(() => import("@/pages/ProductOverview"));
const ReviewWorkflow = lazy(() => import("@/pages/ReviewWorkflow"));
const AskRegulatory = lazy(() => import("@/pages/AskRegulatory"));
const Reporting = lazy(() => import("@/pages/Reporting"));
const UseCases = lazy(() => import("@/pages/UseCases"));
const About = lazy(() => import("@/pages/About"));
const RegulatoryLibrary = lazy(() => import("@/pages/RegulatoryLibrary"));
const NotFound = lazy(() => import("@/pages/NotFound"));

const publicRoutes: RouteObject[] = [
  { path: "/", element: <Index /> },
  { path: "/contact", element: <Contact /> },
  { path: "/auth", element: <Auth /> },
  { path: "/.lovable/oauth/consent", element: <OAuthConsent /> },
];

const dashboardRoutes: RouteObject[] = [
  { path: "/dashboard", element: <Overview /> },
  { path: "/dashboard/ad-generator", element: <AdGenerator /> },
  { path: "/dashboard/social-media", element: <SocialMedia /> },
  { path: "/dashboard/review-queue", element: <ReviewQueue /> },
  { path: "/dashboard/my-submissions", element: <MySubmissions /> },
  { path: "/dashboard/regulatory", element: <RegulatoryDashboard /> },
  { path: "/dashboard/audit-log", element: <AuditLog /> },
  { path: "/dashboard/knowledge-base", element: <KnowledgeBase /> },
  { path: "/dashboard/brand-hub", element: <BrandHub /> },
  { path: "/dashboard/regulatory-chat", element: <RegulatoryChatPage /> },
  { path: "/dashboard/regulatory-impact", element: <RegulatoryImpact /> },
  { path: "/dashboard/compliance-analytics", element: <ComplianceAnalytics /> },
  { path: "/dashboard/training-logs", element: <TrainingLogs /> },
  { path: "/dashboard/analytics", element: <ComplianceAnalytics /> },
  { path: "/dashboard/team", element: <Team /> },
  { path: "/dashboard/profile", element: <Profile /> },
  { path: "/dashboard/settings", element: <Settings /> },
  { path: "/dashboard/billing", element: <Billing /> },
  { path: "/dashboard/connections", element: <Connections /> },
  { path: "/dashboard/enterprise-inquiries", element: <EnterpriseInquiries /> },
  { path: "/dashboard/admin-console", element: <AdminConsole /> },
];

const marketingRoutes: RouteObject[] = [
  { path: "/integrations", element: <Integrations /> },
  { path: "/updates", element: <Updates /> },
  { path: "/careers", element: <Careers /> },
  { path: "/blog", element: <Blog /> },
  { path: "/blog/:slug", element: <BlogPost /> },
  { path: "/press", element: <Press /> },
  { path: "/docs", element: <Documentation /> },
  { path: "/help", element: <HelpCenter /> },
  { path: "/api", element: <ApiReference /> },
  { path: "/community", element: <Community /> },
  { path: "/privacy", element: <Privacy /> },
  { path: "/terms", element: <Terms /> },
  { path: "/security", element: <Security /> },
  { path: "/compliance", element: <Compliance /> },
  { path: "/product", element: <ProductOverview /> },
  { path: "/product/review-workflow", element: <ReviewWorkflow /> },
  { path: "/product/ask-regulatory", element: <AskRegulatory /> },
  { path: "/product/reporting", element: <Reporting /> },
  { path: "/use-cases", element: <UseCases /> },
  { path: "/use-cases/:slug", element: <UseCases /> },
  { path: "/about", element: <About /> },
  { path: "/regulatory-library", element: <RegulatoryLibrary /> },
  { path: "/install", element: <Install /> },
  { path: "/pricing", element: <Pricing /> },
];

export const routeDefinitions: RouteObject[] = [
  ...publicRoutes,
  ...dashboardRoutes,
  ...marketingRoutes,
  { path: "*", element: <NotFound /> },
];
