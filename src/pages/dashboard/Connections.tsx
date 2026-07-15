import { motion } from "framer-motion";
import { Database, Link2, CheckCircle2, XCircle, Plus, ExternalLink } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import AppSidebar from "@/components/dashboard/AppSidebar";

const connections = [
  {
    name: "Google Ads",
    description: "Sync ad campaigns and compliance data",
    icon: "🔍",
    connected: true,
    lastSync: "2 hours ago",
  },
  {
    name: "Meta Ads",
    description: "Facebook and Instagram ad management",
    icon: "📘",
    connected: true,
    lastSync: "1 hour ago",
  },
  {
    name: "Slack",
    description: "Send notifications to Slack channels",
    icon: "💬",
    connected: false,
    lastSync: null,
  },
  {
    name: "Jira",
    description: "Create tasks for compliance issues",
    icon: "📋",
    connected: false,
    lastSync: null,
  },
  {
    name: "Salesforce",
    description: "Sync customer and campaign data",
    icon: "☁️",
    connected: false,
    lastSync: null,
  },
  {
    name: "HubSpot",
    description: "Marketing automation integration",
    icon: "🧡",
    connected: false,
    lastSync: null,
  },
];

// Note: These are placeholder examples for UI demonstration
// Real API keys are managed server-side and never exposed in client code
const EXAMPLE_API_KEYS = [
  {
    name: "Production API Key",
    key: "••••••••••••••••",
    created: "Jan 15, 2024",
    lastUsed: "Today",
  },
  {
    name: "Development API Key",
    key: "••••••••••••••••",
    created: "Feb 1, 2024",
    lastUsed: "Yesterday",
  },
];

const Connections = () => {
  return (
    <AppSidebar>
      <div className="p-6 max-w-5xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="font-display text-2xl font-bold text-foreground flex items-center gap-2">
            <Database className="w-6 h-6" />
            Connections
          </h1>
          <p className="text-muted-foreground mt-1">
            Manage integrations and API access.
          </p>
        </motion.div>

        {/* Integrations */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-8"
        >
          <h2 className="font-display text-lg font-semibold text-foreground mb-4">
            Integrations
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {connections.map((connection, index) => (
              <motion.div
                key={connection.name}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 + index * 0.05 }}
              >
                <Card className="h-full">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{connection.icon}</span>
                        <div>
                          <h3 className="font-medium text-foreground">{connection.name}</h3>
                          <p className="text-xs text-muted-foreground">{connection.description}</p>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      {connection.connected ? (
                        <Badge variant="outline" className="gap-1 text-success border-success/30">
                          <CheckCircle2 className="w-3 h-3" />
                          Connected
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="gap-1 text-muted-foreground">
                          <XCircle className="w-3 h-3" />
                          Not connected
                        </Badge>
                      )}
                      <Button 
                        variant={connection.connected ? "outline" : "default"} 
                        size="sm"
                      >
                        {connection.connected ? "Manage" : "Connect"}
                      </Button>
                    </div>
                    {connection.lastSync && (
                      <p className="text-xs text-muted-foreground mt-2">
                        Last sync: {connection.lastSync}
                      </p>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* API Keys */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-semibold text-foreground">
              API Keys
            </h2>
            <Button variant="outline" size="sm" className="gap-2">
              <Plus className="w-4 h-4" />
              Create Key
            </Button>
          </div>
          <Card>
            <CardContent className="p-0">
              <div className="divide-y divide-border">
                {EXAMPLE_API_KEYS.map((apiKey) => (
                  <div key={apiKey.name} className="p-4 flex items-center justify-between">
                    <div>
                      <p className="font-medium text-foreground">{apiKey.name}</p>
                      <p className="text-sm text-muted-foreground font-mono">{apiKey.key}</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right text-sm">
                        <p className="text-muted-foreground">Created: {apiKey.created}</p>
                        <p className="text-muted-foreground">Last used: {apiKey.lastUsed}</p>
                      </div>
                      <Button variant="ghost" size="sm">
                        <ExternalLink className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Webhooks */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="mt-8"
        >
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Link2 className="w-5 h-5" />
                    Webhooks
                  </CardTitle>
                  <CardDescription>
                    Receive real-time notifications for events.
                  </CardDescription>
                </div>
                <Button variant="outline" size="sm" className="gap-2">
                  <Plus className="w-4 h-4" />
                  Add Webhook
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8 text-muted-foreground">
                <Link2 className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p>No webhooks configured yet.</p>
                <p className="text-sm">Add a webhook to receive event notifications.</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </AppSidebar>
  );
};

export default Connections;
