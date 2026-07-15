import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, CheckCircle, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import { z } from "zod";

import SEO from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

const contactFormSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100, "Name must be less than 100 characters"),
  email: z.string().trim().email("Please enter a valid email address").max(255, "Email must be less than 255 characters"),
  company: z.string().trim().min(1, "Company name is required").max(200, "Company name must be less than 200 characters"),
  message: z.string().trim().max(2000, "Message must be less than 2000 characters").optional(),
});

type ContactFormData = z.infer<typeof contactFormSchema>;
type ContactFormField = keyof ContactFormData;
type ContactFormErrors = Partial<Record<ContactFormField, string>>;

const initialFormData: ContactFormData = {
  name: "",
  email: "",
  company: "",
  message: "",
};

const fieldStyles =
  "h-12 rounded-lg border-white/15 bg-white/[0.045] px-4 text-[15px] text-white placeholder:text-white/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] transition-[border-color,background-color,box-shadow] hover:border-white/25 focus-visible:border-[#FBBF24]/75 focus-visible:bg-white/[0.06] focus-visible:ring-[3px] focus-visible:ring-[#FBBF24]/35 focus-visible:ring-offset-0";

const Contact = () => {
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<ContactFormErrors>({});
  const [formData, setFormData] = useState<ContactFormData>(initialFormData);

  const validateField = (field: ContactFormField, value: string) => {
    const schema = z.object({ [field]: contactFormSchema.shape[field] });
    const result = schema.safeParse({ [field]: value });

    setErrors((currentErrors) => ({
      ...currentErrors,
      [field]: result.success ? undefined : result.error.errors[0]?.message,
    }));
  };

  const handleInputChange = (field: ContactFormField, value: string) => {
    setFormData((currentFormData) => ({ ...currentFormData, [field]: value }));

    if (errors[field]) {
      setErrors((currentErrors) => ({ ...currentErrors, [field]: undefined }));
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrors({});

    const result = contactFormSchema.safeParse(formData);
    if (!result.success) {
      const fieldErrors: ContactFormErrors = {};
      result.error.errors.forEach((error) => {
        const field = error.path[0] as ContactFormField | undefined;
        if (field) fieldErrors[field] = error.message;
      });
      setErrors(fieldErrors);
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.from("enterprise_inquiries").insert({
        name: result.data.name,
        email: result.data.email,
        company: result.data.company,
        message: result.data.message || null,
      });

      if (error) throw error;

      setSubmitted(true);
      toast({
        title: "Request submitted!",
        description: "Our team will contact you within 24 hours.",
      });
    } catch (error) {
      console.error("Contact request submission failed", error);
      toast({
        title: "Submission failed",
        description: "Could not submit your request. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dark relative min-h-screen overflow-hidden bg-[#202020] text-white">
      <SEO
        title="Contact QINIX – Talk to the iGaming Compliance Team"
        description="Get in touch with QINIX. Ask about our iGaming ad compliance platform, jurisdictions, integrations or pricing for operators, affiliates and agencies."
        canonical="/contact"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 55% 44% at 10% 8%, rgba(251,191,36,0.11), transparent 66%), radial-gradient(ellipse 62% 55% at 92% 92%, rgba(5,93,81,0.42), transparent 72%)",
        }}
      />
      <div aria-hidden="true" className="grid-lines-dark pointer-events-none absolute inset-0 opacity-[0.14]" />

      <nav className="relative z-20 border-b border-white/10 bg-[#141414]/88 backdrop-blur-xl">
        <div className="container mx-auto flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" aria-label="QINIX home" className="inline-flex h-11 items-center rounded-lg focus-visible:ring-[3px] focus-visible:ring-[#FBBF24]/45">
            <img
              src="/brand/qinix-logo-horizontal.png"
              alt="QINIX"
              className="h-9 w-[124px] object-contain object-left sm:h-10 sm:w-[138px]"
            />
          </Link>
          <Button
            variant="glass"
            size="default"
            className="h-11 border-white/15 px-3.5 text-white sm:px-4"
            asChild
          >
            <Link to="/">
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Back to Home</span>
              <span className="sm:hidden">Back</span>
            </Link>
          </Button>
        </div>
      </nav>

      <main className="relative z-10 flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-10 sm:px-6 sm:py-14 lg:py-16">
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, ease: [0.2, 0.8, 0.2, 1] }}
          className="qinix-dark-form w-full max-w-[720px] rounded-[24px] border border-white/10 bg-[#141414]/95 p-5 shadow-[0_36px_90px_-36px_rgba(0,0,0,0.85)] backdrop-blur-xl sm:p-8 lg:p-10"
        >
          {submitted ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              className="mx-auto max-w-lg py-8 text-center sm:py-12"
            >
              <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#20946E]/30 bg-[#20946E]/10">
                <CheckCircle className="h-8 w-8 text-[#20946E]" />
              </div>
              <div className="mx-auto mb-6 h-px w-12 rounded-full bg-[#FBBF24]" />
              <h1 className="font-display text-3xl font-semibold tracking-[-0.03em] text-white">
                Thank You!
              </h1>
              <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-white/60">
                Your request has been submitted. Our team will reach out to you within 24 hours.
              </p>
              <Button asChild size="lg" className="mt-8 min-w-44">
                <Link to="/">Back to Home</Link>
              </Button>
            </motion.div>
          ) : (
            <>
              <header className="mb-8 text-center sm:mb-10">
                <div className="mx-auto mb-6 h-px w-12 rounded-full bg-[#FBBF24]" />
                <h1 className="font-display text-[clamp(2rem,5vw,3rem)] font-semibold leading-[1.06] tracking-[-0.035em] text-white">
                  Get Started with <span className="text-[#20946E]">QINIX</span>
                </h1>
                <p className="mx-auto mt-4 max-w-xl text-[15px] leading-relaxed text-white/60 sm:text-base">
                  Tell us about your organisation and we'll get you set up with the right plan.
                </p>
              </header>

              <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="grid gap-2">
                    <Label htmlFor="name" className="text-white/90">Full Name</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(event) => handleInputChange("name", event.target.value)}
                      onBlur={(event) => validateField("name", event.target.value)}
                      placeholder="Jane Smith"
                      className={`${fieldStyles} ${errors.name ? "border-destructive" : ""}`}
                      maxLength={100}
                      autoComplete="name"
                    />
                    {errors.name ? <p className="text-sm text-destructive">{errors.name}</p> : null}
                  </div>

                  <div className="grid gap-2">
                    <Label htmlFor="email" className="text-white/90">Work Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(event) => handleInputChange("email", event.target.value)}
                      onBlur={(event) => validateField("email", event.target.value)}
                      placeholder="jane@company.com"
                      className={`${fieldStyles} ${errors.email ? "border-destructive" : ""}`}
                      maxLength={255}
                      autoComplete="email"
                    />
                    {errors.email ? <p className="text-sm text-destructive">{errors.email}</p> : null}
                  </div>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="company" className="text-white/90">Company</Label>
                  <Input
                    id="company"
                    value={formData.company}
                    onChange={(event) => handleInputChange("company", event.target.value)}
                    onBlur={(event) => validateField("company", event.target.value)}
                    placeholder="Acme Gaming Ltd"
                    className={`${fieldStyles} ${errors.company ? "border-destructive" : ""}`}
                    maxLength={200}
                    autoComplete="organization"
                  />
                  {errors.company ? <p className="text-sm text-destructive">{errors.company}</p> : null}
                </div>

                <div className="grid gap-2">
                  <div className="flex items-center justify-between gap-4">
                    <Label htmlFor="message" className="text-white/90">Message (optional)</Label>
                    <span className="text-xs tabular-nums text-white/35">{formData.message?.length ?? 0}/2000</span>
                  </div>
                  <Textarea
                    id="message"
                    value={formData.message}
                    onChange={(event) => handleInputChange("message", event.target.value)}
                    placeholder="Tell us about your compliance needs, team size, territories you operate in…"
                    rows={5}
                    maxLength={2000}
                    className={`${fieldStyles} min-h-[132px] resize-y py-3`}
                  />
                </div>

                <Button type="submit" className="h-12 w-full text-base" size="lg" disabled={loading}>
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Submitting…
                    </>
                  ) : (
                    "Submit Request"
                  )}
                </Button>

                <p className="text-center text-xs text-white/45">
                  Already have an account?{" "}
                  <Link to="/auth" className="font-medium text-[#20946E] transition-colors hover:text-[#FBBF24] hover:underline">
                    Sign in
                  </Link>
                </p>
              </form>
            </>
          )}
        </motion.section>
      </main>
    </div>
  );
};

export default Contact;
