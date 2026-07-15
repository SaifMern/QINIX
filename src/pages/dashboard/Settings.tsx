import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Settings as SettingsIcon, Bell, Shield, Globe, Loader2, ShieldCheck, ShieldOff, Map, Users, CreditCard, ArrowRight } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import AppSidebar from "@/components/dashboard/AppSidebar";
import { useOrganizationSettings } from "@/hooks/useOrganizationSettings";
import { useMFA } from "@/hooks/useMFA";
import { MFAEnrollmentDialog } from "@/components/dashboard/MFAEnrollmentDialog";
import { TerritoryManagementCard } from "@/components/dashboard/settings/TerritoryManagementCard";
import { SettingsTourButton } from "@/components/dashboard/SettingsTour";

const Settings = () => {
  const { settings, setSettings, loading, saving, isAdmin, saveSettings } = useOrganizationSettings();
  const {
    loading: mfaLoading,
    isEnrolled,
    enrollment,
    fetchFactors,
    startEnrollment,
    verifyEnrollment,
    unenroll,
    factors,
    cancelEnrollment,
  } = useMFA();
  const [showMFADialog, setShowMFADialog] = useState(false);

  useEffect(() => {
    fetchFactors();
  }, [fetchFactors]);

  const handleSave = () => {
    saveSettings(settings);
  };

  const handleSetupMFA = async () => {
    const result = await startEnrollment();
    if (result) {
      setShowMFADialog(true);
    }
  };

  const handleVerifyMFA = async (code: string) => {
    if (!enrollment) return false;
    return await verifyEnrollment(enrollment.id, code);
  };

  const handleDisableMFA = async () => {
    const verifiedFactor = factors.find((f) => f.status === "verified");
    if (verifiedFactor) {
      await unenroll(verifiedFactor.id);
    }
  };

  if (loading) {
    return (
      <AppSidebar>
        <div className="flex items-center justify-center h-full">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      </AppSidebar>
    );
  }

  return (
    <AppSidebar>
      <div className="p-6 max-w-4xl mx-auto">
        {/* Header */}
        <motion.div
          data-tour="settings-header"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 flex items-start justify-between gap-4 flex-wrap"
        >
          <div>
            <h1 className="font-display text-2xl font-bold text-foreground flex items-center gap-2">
              <SettingsIcon className="w-6 h-6" />
              Settings
            </h1>
            <p className="text-muted-foreground mt-1">
              Manage your organization's settings and preferences.
            </p>
            {!isAdmin && (
              <p className="text-sm text-warning mt-2">
                You have view-only access. Contact an admin to make changes.
              </p>
            )}
          </div>
          <SettingsTourButton />
        </motion.div>

        {/* Quick links grid */}
        <motion.div
          data-tour="quick-links"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-8"
        >
          {[
            { id: "organization", label: "Organization", icon: Globe, href: "#organization" },
            { id: "notifications", label: "Notifications", icon: Bell, href: "#notifications" },
            { id: "security", label: "Security & 2FA", icon: Shield, href: "#security" },
            { id: "territories", label: "Territories", icon: Map, href: "#territories" },
            { id: "team", label: "Team", icon: Users, href: "/dashboard/team", external: true },
            { id: "billing", label: "Billing", icon: CreditCard, href: "/dashboard/billing", external: true },
          ].map(({ id, label, icon: Icon, href, external }) => {
            const inner = (
              <Card className="group cursor-pointer hover:border-primary/40 hover:shadow-md transition-all h-full">
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4 text-primary" />
                  </div>
                  <span className="text-sm font-medium flex-1">{label}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                </CardContent>
              </Card>
            );
            return external ? (
              <Link key={label} to={href} data-tour={`link-${id}`}>{inner}</Link>
            ) : (
              <a key={label} href={href} data-tour={`link-${id}`}>{inner}</a>
            );
          })}
        </motion.div>

        <div className="space-y-6">
          {/* Organization Settings */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card id="organization" data-tour="card-organization" className="scroll-mt-24">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Globe className="w-5 h-5" />
                  Organization Settings
                </CardTitle>
                <CardDescription>
                  General settings for your organization.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="org-name">Organization Name</Label>
                  <Input
                    id="org-name"
                    placeholder="Your Organization"
                    value={settings.organizationName}
                    onChange={(e) => setSettings({ ...settings, organizationName: e.target.value })}
                    disabled={!isAdmin}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="timezone">Default Timezone</Label>
                  <Select
                    value={settings.timezone}
                    onValueChange={(value) => setSettings({ ...settings, timezone: value })}
                    disabled={!isAdmin}
                  >
                    <SelectTrigger id="timezone">
                      <SelectValue placeholder="Select timezone" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="utc">UTC</SelectItem>
                      <SelectItem value="est">Eastern Time (EST)</SelectItem>
                      <SelectItem value="pst">Pacific Time (PST)</SelectItem>
                      <SelectItem value="gmt">GMT</SelectItem>
                      <SelectItem value="cet">Central European Time (CET)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Notification Settings */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card id="notifications" data-tour="card-notifications" className="scroll-mt-24">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="w-5 h-5" />
                  Notifications
                </CardTitle>
                <CardDescription>
                  Configure how you receive notifications.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Email Notifications</Label>
                    <p className="text-sm text-muted-foreground">
                      Receive email updates for important events.
                    </p>
                  </div>
                  <Switch
                    checked={settings.emailNotifications}
                    onCheckedChange={(checked) => setSettings({ ...settings, emailNotifications: checked })}
                    disabled={!isAdmin}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Review Alerts</Label>
                    <p className="text-sm text-muted-foreground">
                      Get notified when content needs review.
                    </p>
                  </div>
                  <Switch
                    checked={settings.reviewAlerts}
                    onCheckedChange={(checked) => setSettings({ ...settings, reviewAlerts: checked })}
                    disabled={!isAdmin}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Regulatory Updates</Label>
                    <p className="text-sm text-muted-foreground">
                      Alerts for new regulatory changes.
                    </p>
                  </div>
                  <Switch
                    checked={settings.regulatoryUpdates}
                    onCheckedChange={(checked) => setSettings({ ...settings, regulatoryUpdates: checked })}
                    disabled={!isAdmin}
                  />
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Security Settings */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Card id="security" data-tour="card-security" className="scroll-mt-24">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="w-5 h-5" />
                  Security
                </CardTitle>
                <CardDescription>
                  Security and access settings.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Organization 2FA Requirement */}
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Require 2FA for Organization</Label>
                    <p className="text-sm text-muted-foreground">
                      All team members must set up 2FA to access the dashboard.
                    </p>
                  </div>
                  <Switch
                    checked={settings.require2fa}
                    onCheckedChange={(checked) => setSettings({ ...settings, require2fa: checked })}
                    disabled={!isAdmin}
                  />
                </div>

                {/* Personal MFA Setup */}
                <div className="flex items-center justify-between border-t pt-4">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <Label>Your Two-Factor Authentication</Label>
                      {isEnrolled ? (
                        <Badge variant="secondary" className="text-primary border-primary">
                          <ShieldCheck className="w-3 h-3 mr-1" />
                          Enabled
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-muted-foreground">
                          <ShieldOff className="w-3 h-3 mr-1" />
                          Not Set Up
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {isEnrolled
                        ? "Your account is protected with an authenticator app."
                        : "Add an extra layer of security to your account."}
                    </p>
                  </div>
                  {isEnrolled ? (
                    <Button
                      variant="outline"
                      onClick={handleDisableMFA}
                      disabled={mfaLoading}
                    >
                      {mfaLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        "Disable 2FA"
                      )}
                    </Button>
                  ) : (
                    <Button
                      variant="accent"
                      onClick={handleSetupMFA}
                      disabled={mfaLoading}
                    >
                      {mfaLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Setting up...
                        </>
                      ) : (
                        "Set Up 2FA"
                      )}
                    </Button>
                  )}
                </div>

                {/* Session Timeout */}
                <div className="flex items-center justify-between border-t pt-4">
                  <div className="space-y-0.5">
                    <Label>Session Timeout</Label>
                    <p className="text-sm text-muted-foreground">
                      Auto logout after inactivity.
                    </p>
                  </div>
                  <Select
                    value={settings.sessionTimeout}
                    onValueChange={(value) => setSettings({ ...settings, sessionTimeout: value })}
                    disabled={!isAdmin}
                  >
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="15m">15 minutes</SelectItem>
                      <SelectItem value="30m">30 minutes</SelectItem>
                      <SelectItem value="1h">1 hour</SelectItem>
                      <SelectItem value="4h">4 hours</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Territory Management */}
          <motion.div
            id="territories" data-tour="card-territories"
            className="scroll-mt-24"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
          >
            <TerritoryManagementCard
              isAdmin={isAdmin}
              organizationId={settings.organizationId}
            />
          </motion.div>

          {/* Save Button */}
          {isAdmin && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="flex justify-end"
            >
              <Button variant="accent" onClick={handleSave} disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save Changes"
                )}
              </Button>
            </motion.div>
          )}
        </div>
      </div>

      {/* MFA Enrollment Dialog */}
      <MFAEnrollmentDialog
        open={showMFADialog}
        onOpenChange={setShowMFADialog}
        enrollment={enrollment}
        onVerify={handleVerifyMFA}
        onCancel={cancelEnrollment}
        loading={mfaLoading}
      />
    </AppSidebar>
  );
};

export default Settings;
