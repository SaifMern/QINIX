import { useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export interface MFAFactor {
  id: string;
  factorType: "totp";
  friendlyName?: string;
  status: "verified" | "unverified";
}

export interface MFAEnrollment {
  id: string;
  type: "totp";
  totp: {
    qr_code: string;
    secret: string;
    uri: string;
  };
}

export const useMFA = () => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [factors, setFactors] = useState<MFAFactor[]>([]);
  const [enrollment, setEnrollment] = useState<MFAEnrollment | null>(null);
  const [isEnrolled, setIsEnrolled] = useState(false);

  // Fetch current MFA factors
  const fetchFactors = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.mfa.listFactors();

      if (error) throw error;

      const totpFactors: MFAFactor[] = (data?.totp || []).map((f) => ({
        id: f.id,
        factorType: "totp" as const,
        friendlyName: f.friendly_name,
        status: f.status as "verified" | "unverified",
      }));

      setFactors(totpFactors);
      setIsEnrolled(totpFactors.some((f) => f.status === "verified"));

      return totpFactors;
    } catch (error: any) {
      console.error("Error fetching MFA factors:", error);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  // Start MFA enrollment - generates QR code
  const startEnrollment = useCallback(async (friendlyName: string = "Authenticator App") => {
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName,
      });

      if (error) throw error;

      if (data) {
        const enrollmentData: MFAEnrollment = {
          id: data.id,
          type: "totp",
          totp: {
            qr_code: data.totp.qr_code,
            secret: data.totp.secret,
            uri: data.totp.uri,
          },
        };
        setEnrollment(enrollmentData);
        return enrollmentData;
      }

      return null;
    } catch (error: any) {
      console.error("Error starting MFA enrollment:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to start MFA enrollment.",
        variant: "destructive",
      });
      return null;
    } finally {
      setLoading(false);
    }
  }, [toast]);

  // Verify MFA enrollment with TOTP code
  const verifyEnrollment = useCallback(async (factorId: string, code: string) => {
    setLoading(true);
    try {
      const { data: challengeData, error: challengeError } = await supabase.auth.mfa.challenge({
        factorId,
      });

      if (challengeError) throw challengeError;

      const { data: verifyData, error: verifyError } = await supabase.auth.mfa.verify({
        factorId,
        challengeId: challengeData.id,
        code,
      });

      if (verifyError) throw verifyError;

      setEnrollment(null);
      await fetchFactors();

      toast({
        title: "MFA Enabled",
        description: "Two-factor authentication has been set up successfully.",
      });

      return true;
    } catch (error: any) {
      console.error("Error verifying MFA:", error);
      toast({
        title: "Verification Failed",
        description: error.message || "Invalid verification code. Please try again.",
        variant: "destructive",
      });
      return false;
    } finally {
      setLoading(false);
    }
  }, [toast, fetchFactors]);

  // Unenroll/remove MFA factor
  const unenroll = useCallback(async (factorId: string) => {
    setLoading(true);
    try {
      const { error } = await supabase.auth.mfa.unenroll({ factorId });

      if (error) throw error;

      await fetchFactors();

      toast({
        title: "MFA Disabled",
        description: "Two-factor authentication has been removed from your account.",
      });

      return true;
    } catch (error: any) {
      console.error("Error removing MFA:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to remove MFA.",
        variant: "destructive",
      });
      return false;
    } finally {
      setLoading(false);
    }
  }, [toast, fetchFactors]);

  // Verify MFA challenge (for login)
  const verifyChallenge = useCallback(async (factorId: string, code: string) => {
    setLoading(true);
    try {
      const { data: challengeData, error: challengeError } = await supabase.auth.mfa.challenge({
        factorId,
      });

      if (challengeError) throw challengeError;

      const { data, error } = await supabase.auth.mfa.verify({
        factorId,
        challengeId: challengeData.id,
        code,
      });

      if (error) throw error;

      return true;
    } catch (error: any) {
      console.error("Error verifying MFA challenge:", error);
      toast({
        title: "Verification Failed",
        description: error.message || "Invalid code. Please try again.",
        variant: "destructive",
      });
      return false;
    } finally {
      setLoading(false);
    }
  }, [toast]);

  // Get current assurance level
  const getAssuranceLevel = useCallback(async () => {
    try {
      const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

      if (error) throw error;

      return {
        currentLevel: data.currentLevel, // 'aal1' or 'aal2'
        nextLevel: data.nextLevel,
        currentAuthenticationMethods: data.currentAuthenticationMethods,
      };
    } catch (error: any) {
      console.error("Error getting assurance level:", error);
      return null;
    }
  }, []);

  // Cancel enrollment
  const cancelEnrollment = useCallback(() => {
    setEnrollment(null);
  }, []);

  return {
    loading,
    factors,
    enrollment,
    isEnrolled,
    fetchFactors,
    startEnrollment,
    verifyEnrollment,
    unenroll,
    verifyChallenge,
    getAssuranceLevel,
    cancelEnrollment,
  };
};
