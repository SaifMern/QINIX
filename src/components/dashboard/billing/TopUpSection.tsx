import { useState } from "react";
import { motion } from "framer-motion";
import { Sparkles, Globe, Loader2, Plus, MessagesSquare } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

const TOPUP_PRODUCTS = [
  {
    id: "AI_100",
    name: "+100 AI Generations",
    price: "€79",
    description: "100 additional AI generations for this billing period",
    icon: Sparkles,
    type: "ai" as const,
  },
  {
    id: "AI_500",
    name: "+500 AI Generations",
    price: "€299",
    description: "500 additional AI generations for this billing period",
    icon: Sparkles,
    type: "ai" as const,
  },
  {
    id: "MON_10K",
    name: "+10,000 Page Scans",
    price: "€99",
    description: "10,000 additional page scans for this billing period",
    icon: Globe,
    type: "monitor" as const,
  },
  {
    id: "MON_50K",
    name: "+50,000 Page Scans",
    price: "€399",
    description: "50,000 additional page scans for this billing period",
    icon: Globe,
    type: "monitor" as const,
  },
  {
    id: "CHAT_100",
    name: "+100 AI Questions",
    price: "€19",
    description: "100 additional Conversational AI compliance questions",
    icon: MessagesSquare,
    type: "chat" as const,
  },
  {
    id: "CHAT_500",
    name: "+500 AI Questions",
    price: "€79",
    description: "500 additional Conversational AI questions, best value",
    icon: MessagesSquare,
    type: "chat" as const,
  },
];

export default function TopUpSection() {
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const handleBuyTopup = async (productId: string) => {
    setLoadingId(productId);
    try {
      const { data, error } = await supabase.functions.invoke("create-topup-checkout", {
        body: { topup_product_id: productId },
      });

      if (error) throw error;
      if (data?.url) {
        window.open(data.url, "_blank");
      }
    } catch (err: any) {
      const msg = err?.message || "Failed to start checkout";
      // Check if it's a config issue
      if (msg.includes("not configured")) {
        toast({
          title: "Not available",
          description: "This add-on is not yet configured. Contact support.",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Error",
          description: msg,
          variant: "destructive",
        });
      }
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <motion.div
      id="addons"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15 }}
      className="mb-8 scroll-mt-24"
    >
      <h2 className="font-display text-xl font-semibold text-foreground mb-4 flex items-center gap-2">
        <Plus className="w-5 h-5" />
        Add-ons
      </h2>
      <p className="text-sm text-muted-foreground mb-4">
        Purchase additional quota for the current billing period. Top-ups do not carry over to the next month.
      </p>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {TOPUP_PRODUCTS.map((product, index) => (
          <motion.div
            key={product.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 + index * 0.05 }}
          >
            <Card className="h-full flex flex-col">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <product.icon className="w-4 h-4 text-accent" />
                  <CardTitle className="text-base">{product.name}</CardTitle>
                </div>
                <CardDescription className="text-xs">{product.description}</CardDescription>
              </CardHeader>
              <CardContent className="mt-auto pt-0 flex items-center justify-between gap-2">
                <Badge variant="secondary" className="text-sm font-semibold">
                  {product.price}
                </Badge>
                <Button
                  size="sm"
                  variant="accent"
                  onClick={() => handleBuyTopup(product.id)}
                  disabled={loadingId === product.id}
                >
                  {loadingId === product.id ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    "Buy"
                  )}
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}
