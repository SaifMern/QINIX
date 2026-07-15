import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight, CheckCircle2, Sparkles } from "lucide-react";
import { motion } from "framer-motion";

const HeroSection = () => {
  const benefits = [
    "Streamlined ad approvals",
    "Audit-ready by design",
    "Save 70+ hours per month",
  ];

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden hero-gradient">
      {/* Background Effects */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_hsl(173_58%_39%_/_0.15),_transparent_50%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,_hsl(222_47%_30%_/_0.3),_transparent_50%)]" />
      
      {/* Grid Pattern */}
      <div 
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `linear-gradient(hsl(0 0% 100%) 1px, transparent 1px), linear-gradient(90deg, hsl(0 0% 100%) 1px, transparent 1px)`,
          backgroundSize: '60px 60px'
        }}
      />

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-16 relative z-10">
        <div className="max-w-4xl mx-auto text-center">
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-accent/10 border border-accent/20 mb-8"
          >
            <Sparkles className="w-4 h-4 text-accent" />
            <span className="text-sm font-medium text-accent">
              Built for iGaming Marketing Teams
            </span>
          </motion.div>

          {/* Headline */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-primary-foreground leading-tight mb-4"
          >
            Your Compliance Team Spends{" "}
            <span className="text-accent">70+ Hours/Month</span>{" "}
            Reviewing Ad Copy.
          </motion.h1>

          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
            className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-primary-foreground leading-tight mb-6"
          >
            That's{" "}
            <span className="text-accent">$10,000+</span>{" "}
            You Could Use Elsewhere.
          </motion.h2>

          {/* Subheadline */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.25 }}
            className="text-lg sm:text-xl text-primary-foreground/70 max-w-2xl mx-auto mb-8"
          >
            QINIX is the compliance review workflow optimization tool for iGaming marketing. <span className="text-accent font-semibold">Streamline approvals, stay audit-ready</span>, and give your team back <span className="text-accent font-semibold">70+ hours a month</span>. Your team decides, QINIX documents.
          </motion.p>

          {/* Benefits */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="flex flex-col sm:flex-row flex-wrap justify-center items-center gap-2 sm:gap-4 mb-10"
          >
            {benefits.map((benefit) => (
              <div
                key={benefit}
                className="flex items-center gap-2 text-primary-foreground/80"
              >
                <CheckCircle2 className="w-5 h-5 text-accent" />
                <span className="text-sm font-medium">{benefit}</span>
              </div>
            ))}
          </motion.div>

          {/* CTA Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <Button variant="hero" size="xl" asChild>
              <Link to="/contact">
                Book a 15-Minute Demo
                <ArrowRight className="w-5 h-5" />
              </Link>
            </Button>
          </motion.div>

          {/* Trust Indicators */}
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.6 }}
            className="mt-8 text-sm text-primary-foreground/50"
          >
            <span className="inline-block">Supporting 11 jurisdictions</span>{" "}
              <span className="hidden sm:inline">•</span>{" "}
            <span className="inline-block">Google, Meta & X ad formats</span>
          </motion.p>
        </div>

        {/* Dashboard Preview */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.5 }}
          className="mt-16 max-w-5xl mx-auto"
        >
          <div className="relative rounded-xl overflow-hidden shadow-2xl shadow-accent/20 border border-primary-foreground/10 bg-card">
            {/* Browser Chrome */}
            <div className="flex items-center gap-2 px-4 py-3 bg-muted border-b border-border">
              <div className="flex gap-1.5">
                <div className="w-3 h-3 rounded-full bg-destructive/70" />
                <div className="w-3 h-3 rounded-full bg-warning/70" />
                <div className="w-3 h-3 rounded-full bg-success/70" />
              </div>
              <div className="flex-1 flex justify-center">
                <div className="px-4 py-1 rounded-md bg-background text-xs text-muted-foreground">
                  app.qinix.com/dashboard
                </div>
              </div>
            </div>
            
            {/* Dashboard Content */}
            <div className="flex">
              {/* Sidebar */}
              <div className="w-48 bg-sidebar border-r border-sidebar-border p-3 hidden sm:block">
                <div className="flex items-center gap-2 mb-6">
                  <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center">
                    <Sparkles className="w-4 h-4 text-accent-foreground" />
                  </div>
                  <span className="font-semibold text-sidebar-foreground text-sm">QINIX</span>
                </div>
                <nav className="space-y-1">
                  {["Overview", "Ad Generator", "Review Queue", "Knowledge Base", "Analytics"].map((item, i) => (
                    <div
                      key={item}
                      className={`px-3 py-2 rounded-md text-xs ${
                        i === 0 
                          ? "bg-sidebar-accent text-sidebar-primary font-medium" 
                          : "text-sidebar-foreground/70"
                      }`}
                    >
                      {item}
                    </div>
                  ))}
                </nav>
              </div>
              
              {/* Main Content */}
              <div className="flex-1 p-4 sm:p-6 bg-background">
                <div className="mb-4">
                  <h3 className="text-base font-semibold text-foreground">Welcome back!</h3>
                  <p className="text-xs text-muted-foreground">Here's what's moving through your review workflow today.</p>
                </div>
                
                {/* Stats Grid */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
                  {[
                    { label: "Pending Reviews", value: "12", color: "bg-warning/10 text-warning" },
                    { label: "Approved This Week", value: "47", color: "bg-success/10 text-success" },
                    { label: "Avg. Review Time", value: "2m 14s", color: "bg-accent/10 text-accent" },
                    { label: "Active Territories", value: "8", color: "bg-primary/10 text-primary" },
                  ].map((stat) => (
                    <div key={stat.label} className="p-3 rounded-lg border border-border bg-card">
                      <p className="text-[10px] text-muted-foreground mb-1">{stat.label}</p>
                      <p className={`text-lg font-bold ${stat.color}`}>{stat.value}</p>
                    </div>
                  ))}
                </div>
                
                {/* Activity Feed */}
                <div className="rounded-lg border border-border bg-card p-3">
                  <h4 className="text-xs font-medium text-foreground mb-3">Recent Activity</h4>
                  <div className="space-y-2">
                    {[
                      { text: "Ad copy approved for UK market", time: "2m ago", icon: "✓" },
                      { text: "Regulatory update logged for DE", time: "15m ago", icon: "📋" },
                      { text: "Reviewer comment added by John D.", time: "1h ago", icon: "💬" },
                    ].map((activity, i) => (
                      <div key={i} className="flex items-center gap-2 text-xs">
                        <span className="w-5 h-5 rounded-full bg-muted flex items-center justify-center text-[10px]">
                          {activity.icon}
                        </span>
                        <span className="flex-1 text-foreground/80">{activity.text}</span>
                        <span className="text-muted-foreground text-[10px]">{activity.time}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default HeroSection;
