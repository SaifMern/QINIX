import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import SEO from "@/components/SEO";
import { motion } from "framer-motion";
import { Lock } from "lucide-react";

const Privacy = () => {
  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="Privacy Policy – QINIX"
        description="QINIX's privacy policy: what data we collect for the iGaming compliance review workflow tool, how it's processed, and how to exercise GDPR rights."
        canonical="/privacy"
      />
      <Navbar />
      
      <main className="pt-24 pb-16">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center max-w-3xl mx-auto mb-12"
          >
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-accent/10 border border-accent/20 mb-6">
              <Lock className="w-4 h-4 text-accent" />
              <span className="text-sm font-medium text-accent">Legal</span>
            </span>
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-foreground mb-6">
              Privacy Policy
            </h1>
            <p className="text-lg text-muted-foreground">
              Last updated: February 11, 2026
            </p>
          </motion.div>

          {/* Content */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="max-w-3xl mx-auto prose prose-slate dark:prose-invert"
          >
            <div className="space-y-8">
              <section>
                <h2 className="font-display text-2xl font-semibold text-foreground mb-4">
                  1. Data Controller
                </h2>
                <p className="text-muted-foreground leading-relaxed">
                  QINIX ("we", "us", "our") is the data controller responsible for your personal data. 
                  If you have any questions about this policy or wish to exercise your data rights, contact our 
                  Data Protection Officer at <strong>dpo@qinix.com</strong>.
                </p>
              </section>

              <section>
                <h2 className="font-display text-2xl font-semibold text-foreground mb-4">
                  2. Personal Data We Collect
                </h2>
                <p className="text-muted-foreground leading-relaxed mb-3">
                  We collect the following categories of personal data:
                </p>
                <ul className="list-disc list-inside text-muted-foreground space-y-1">
                  <li><strong>Account data:</strong> Full name, email address, hashed password</li>
                  <li><strong>Organization data:</strong> Company name, role within organization, membership timestamps</li>
                  <li><strong>Usage data:</strong> Ad copy submissions, compliance review comments, training quiz results and scores</li>
                  <li><strong>Technical data:</strong> IP address, browser type, session timestamps (collected automatically)</li>
                  <li><strong>Consent records:</strong> Timestamp of when you agreed to this privacy policy</li>
                </ul>
              </section>

              <section>
                <h2 className="font-display text-2xl font-semibold text-foreground mb-4">
                  3. Lawful Basis for Processing
                </h2>
                <p className="text-muted-foreground leading-relaxed mb-3">
                  We process your personal data under the following legal bases (GDPR Article 6):
                </p>
                <ul className="list-disc list-inside text-muted-foreground space-y-1">
                  <li><strong>Consent (Art. 6(1)(a)):</strong> You give explicit consent during account creation for processing your data as described herein.</li>
                  <li><strong>Contractual necessity (Art. 6(1)(b)):</strong> Processing is necessary to provide our compliance review workflow services.</li>
                  <li><strong>Legitimate interest (Art. 6(1)(f)):</strong> We process technical/usage data for security, fraud prevention, and service improvement.</li>
                  <li><strong>Legal obligation (Art. 6(1)(c)):</strong> We may retain certain records to comply with legal requirements.</li>
                </ul>
              </section>

              <section>
                <h2 className="font-display text-2xl font-semibold text-foreground mb-4">
                  4. How We Use Your Data
                </h2>
                <p className="text-muted-foreground leading-relaxed">
                  We use your personal data to: provide and maintain our compliance review
                  workflow services; route ad copy through the review queue with AI-assisted
                  triage signals to support reviewer decisions; manage your organization
                  memberships and team collaboration; deliver training quizzes and track
                  reviewer activity; send transactional emails (password resets, review
                  notifications); and improve our services and user experience.
                </p>
              </section>

              <section id="data-processors" className="scroll-mt-24">
                <h2 className="font-display text-2xl font-semibold text-foreground mb-4">
                  5. Third-Party Processors
                </h2>
                <p className="text-muted-foreground leading-relaxed mb-3">
                  We share personal data with the following categories of processors, all bound by data processing agreements:
                </p>
                <ul className="list-disc list-inside text-muted-foreground space-y-1">
                  <li><strong>Cloud infrastructure:</strong> Hosting and database services (data stored in the EU/US)</li>
                  <li><strong>AI providers:</strong> Ad copy generation and compliance scoring (no personal data is sent, only ad content)</li>
                  <li><strong>Payment processing:</strong> Stripe (for billing; we do not store card details)</li>
                  <li><strong>Email delivery:</strong> Transactional email services for notifications</li>
                </ul>
              </section>

              <section>
                <h2 className="font-display text-2xl font-semibold text-foreground mb-4">
                  6. International Data Transfers
                </h2>
                <p className="text-muted-foreground leading-relaxed">
                  Your data may be transferred to and processed in countries outside the European Economic Area (EEA). 
                  Where such transfers occur, we ensure appropriate safeguards are in place, including EU Standard 
                  Contractual Clauses (SCCs) or adequacy decisions by the European Commission.
                </p>
              </section>

              <section>
                <h2 className="font-display text-2xl font-semibold text-foreground mb-4">
                  7. Data Retention
                </h2>
                <p className="text-muted-foreground leading-relaxed mb-3">
                  We retain your data for the following periods:
                </p>
                <ul className="list-disc list-inside text-muted-foreground space-y-1">
                  <li><strong>Account data:</strong> Until you delete your account, plus up to 30 days for backup purging</li>
                  <li><strong>Audit logs:</strong> Retained for 30 days to 12 months depending on your organization's plan</li>
                  <li><strong>Ad copy and review data:</strong> Until you delete your account or organization data is purged</li>
                  <li><strong>Technical logs:</strong> Automatically deleted after 90 days</li>
                </ul>
              </section>

              <section>
                <h2 className="font-display text-2xl font-semibold text-foreground mb-4">
                  8. Data Security
                </h2>
                <p className="text-muted-foreground leading-relaxed">
                  We implement appropriate technical and organizational measures to protect your personal data, 
                  including: encryption in transit (TLS 1.2+) and at rest (AES-256); row-level security 
                  policies ensuring data isolation between organizations; optional two-factor authentication 
                  (TOTP); configurable session timeouts; and role-based access control with principle of 
                  least privilege.
                </p>
              </section>

              <section>
                <h2 className="font-display text-2xl font-semibold text-foreground mb-4">
                  9. Your Rights (GDPR Articles 15–22)
                </h2>
                <p className="text-muted-foreground leading-relaxed mb-3">
                  Under EU GDPR, you have the following rights:
                </p>
                <ul className="list-disc list-inside text-muted-foreground space-y-1">
                  <li><strong>Right of access (Art. 15):</strong> Request a copy of your personal data, available via "Export Data" in your Profile.</li>
                  <li><strong>Right to rectification (Art. 16):</strong> Update your personal information at any time in your Profile settings.</li>
                  <li><strong>Right to erasure (Art. 17):</strong> Delete your account and all data, available via "Delete Account" in your Profile.</li>
                  <li><strong>Right to restrict processing (Art. 18):</strong> Contact us to restrict processing of your data.</li>
                  <li><strong>Right to data portability (Art. 20):</strong> Export your data in a machine-readable JSON format from your Profile.</li>
                  <li><strong>Right to object (Art. 21):</strong> Object to processing based on legitimate interests by contacting us.</li>
                  <li><strong>Right to withdraw consent:</strong> Withdraw consent at any time by deleting your account; this does not affect lawfulness of prior processing.</li>
                </ul>
              </section>

              <section>
                <h2 className="font-display text-2xl font-semibold text-foreground mb-4">
                  10. Cookie Policy
                </h2>
                <p className="text-muted-foreground leading-relaxed">
                  We use essential cookies required for authentication and session management only. 
                  We do not use tracking cookies, advertising cookies, or third-party analytics cookies. 
                  Essential cookies cannot be disabled as they are strictly necessary for the service to function.
                </p>
              </section>

              <section>
                <h2 className="font-display text-2xl font-semibold text-foreground mb-4">
                  11. Data Breach Notification
                </h2>
                <p className="text-muted-foreground leading-relaxed">
                  In the event of a personal data breach that poses a risk to your rights and freedoms, 
                  we will notify the relevant supervisory authority within 72 hours of becoming aware 
                  (GDPR Article 33). Where the breach is likely to result in a high risk, we will also 
                  notify affected individuals without undue delay (GDPR Article 34).
                </p>
              </section>

              <section>
                <h2 className="font-display text-2xl font-semibold text-foreground mb-4">
                  12. Supervisory Authority
                </h2>
                <p className="text-muted-foreground leading-relaxed">
                  You have the right to lodge a complaint with a data protection supervisory authority 
                  in the EU Member State of your habitual residence, place of work, or place of the 
                  alleged infringement (GDPR Article 77).
                </p>
              </section>

              <section>
                <h2 className="font-display text-2xl font-semibold text-foreground mb-4">
                  13. Changes to This Policy
                </h2>
                <p className="text-muted-foreground leading-relaxed">
                  We may update this Privacy Policy from time to time. We will notify you of any material 
                  changes via email or a prominent notice within our platform. Your continued use of the 
                  service after changes take effect constitutes acceptance of the updated policy.
                </p>
              </section>

              <section>
                <h2 className="font-display text-2xl font-semibold text-foreground mb-4">
                  14. Contact Us
                </h2>
                <p className="text-muted-foreground leading-relaxed">
                  If you have any questions about this Privacy Policy or wish to exercise your data rights, 
                  please contact us:
                </p>
                <ul className="list-none text-muted-foreground space-y-1 mt-2">
                  <li><strong>Data Protection Officer:</strong> dpo@qinix.com</li>
                  <li><strong>General inquiries:</strong> privacy@qinix.com</li>
                </ul>
              </section>
            </div>
          </motion.div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Privacy;
