import { useEffect, useRef } from "react";
import { driver, type Driver } from "driver.js";
import "driver.js/dist/driver.css";
import { Button } from "@/components/ui/button";
import { Compass } from "lucide-react";

const STORAGE_KEY = "settings_tour_completed_v1";

const steps = [
  {
    element: '[data-tour="settings-header"]',
    popover: {
      title: "Welcome to Settings",
      description:
        "Everything that controls your workspace lives here. Let's take a quick tour of what you can configure.",
    },
  },
  {
    element: '[data-tour="quick-links"]',
    popover: {
      title: "Quick links",
      description:
        "Jump directly to any section, or open Team and Billing in a new page. Use these as your shortcuts.",
    },
  },
  {
    element: '[data-tour="card-organization"]',
    popover: {
      title: "Organization",
      description: "Set your organization name and default timezone — used across reports, audit logs, and exports.",
    },
  },
  {
    element: '[data-tour="card-notifications"]',
    popover: {
      title: "Notifications",
      description:
        "Choose which alerts your team receives by email — review items, regulatory updates, and operational events.",
    },
  },
  {
    element: '[data-tour="card-security"]',
    popover: {
      title: "Security & 2FA",
      description:
        "Enable organization-wide two-factor authentication, set up your personal authenticator, and tighten session timeouts.",
    },
  },
  {
    element: '[data-tour="card-territories"]',
    popover: {
      title: "Territories",
      description:
        "Activate the regulatory jurisdictions you operate in. Knowledge Base policies and regulatory sources are scoped per territory.",
    },
  },
  {
    element: '[data-tour="link-team"]',
    popover: {
      title: "Team",
      description:
        "Invite teammates and assign roles (owner, admin, marketer, compliance, viewer). Roles control who can approve content.",
    },
  },
  {
    element: '[data-tour="link-billing"]',
    popover: {
      title: "Billing",
      description:
        "Manage your plan, usage credits (AI generations and Page Scans), and invoices. Top-ups are available for high-volume months.",
    },
  },
];

export function useSettingsTour() {
  const driverRef = useRef<Driver | null>(null);

  const start = () => {
    if (!driverRef.current) {
      driverRef.current = driver({
        showProgress: true,
        allowClose: true,
        animate: true,
        smoothScroll: true,
        stagePadding: 6,
        stageRadius: 10,
        steps,
        onDestroyStarted: () => {
          localStorage.setItem(STORAGE_KEY, "1");
          driverRef.current?.destroy();
        },
      });
    }
    driverRef.current.drive();
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (localStorage.getItem(STORAGE_KEY)) return;
    // Slight delay so anchors mount and the page settles.
    const t = setTimeout(() => {
      // Only auto-run if anchors exist
      if (document.querySelector('[data-tour="quick-links"]')) start();
    }, 600);
    return () => clearTimeout(t);
     
  }, []);

  return { start };
}

export function SettingsTourButton() {
  const { start } = useSettingsTour();
  return (
    <Button variant="outline" size="sm" onClick={start} className="gap-2">
      <Compass className="w-4 h-4" />
      Take a tour
    </Button>
  );
}
