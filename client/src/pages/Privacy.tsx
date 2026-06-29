import { motion } from "framer-motion";
import { Container, PageHeader } from "@/components/system";

export default function Privacy() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
    >
      <PageHeader
        eyebrow="Legal"
        title="Privacy Policy"
        subtitle="Last updated: June 29, 2026"
        width="prose"
      />

      <Container width="prose" className="py-10 md:py-14">
        <p className="mb-6 text-sm text-muted-foreground leading-relaxed">
          This Privacy Policy explains how Artificial Gateway ("we", "us", or "our") collects, uses, discloses, and safeguards your information when you use our API gateway service, website, and related products (collectively, the "Service"). Please read this policy carefully. By using the Service, you consent to the practices described in this policy.
        </p>

        <h2
          id="information-we-collect"
          className="mb-4 mt-10 scroll-mt-20 border-b border-border pb-3 text-lg font-bold tracking-tight"
        >
          Information We Collect
        </h2>

        <h3 className="mb-2 mt-6 text-sm font-bold tracking-tight">Information You Provide</h3>
        <ul className="mb-4 list-disc pl-5 text-sm text-muted-foreground leading-relaxed space-y-1">
          <li><strong className="text-foreground">Account Information:</strong> When you register, we collect your name, email address, and password. If you enable two-factor authentication, we also collect your TOTP secret or WebAuthn credentials.</li>
          <li><strong className="text-foreground">Billing Information:</strong> If you subscribe to a paid plan, we collect payment method details and billing address. Payment processing is handled by our third-party payment processor and we do not store full payment card numbers.</li>
          <li><strong className="text-foreground">API Keys:</strong> You may provide API keys for upstream LLM providers. These are encrypted at rest and used solely to route your requests.</li>
          <li><strong className="text-foreground">Communications:</strong> When you contact our support team, we collect your message and any information you choose to share.</li>
        </ul>

        <h3 className="mb-2 mt-6 text-sm font-bold tracking-tight">Information Collected Automatically</h3>
        <ul className="mb-4 list-disc pl-5 text-sm text-muted-foreground leading-relaxed space-y-1">
          <li><strong className="text-foreground">Usage Data:</strong> We collect metadata about API requests including model selected, token count, response time, timestamp, and status codes. This data is used for billing, analytics, and improving Service reliability.</li>
          <li><strong className="text-foreground">Device and Connection Information:</strong> We collect IP address, browser type, operating system, and referral URLs when you access the web application or API.</li>
          <li><strong className="text-foreground">Cookies and Similar Technologies:</strong> We use essential cookies for authentication and session management. Analytics cookies are used only with your consent. See our Cookie section below for details.</li>
        </ul>

        <h3 className="mb-2 mt-6 text-sm font-bold tracking-tight">Information We Do NOT Collect</h3>
        <ul className="mb-4 list-disc pl-5 text-sm text-muted-foreground leading-relaxed space-y-1">
          <li>We do <strong className="text-foreground">not</strong> store your prompts, model inputs, or generated outputs. All request content is processed in memory and forwarded to the upstream provider. We do not log, persist, or use your prompts or model outputs for training.</li>
          <li>We do <strong className="text-foreground">not</strong> sell your personal information to third parties.</li>
          <li>We do <strong className="text-foreground">not</strong> use your data to train or fine-tune AI models.</li>
        </ul>

        <h2
          id="how-we-use-information"
          className="mb-4 mt-10 scroll-mt-20 border-b border-border pb-3 text-lg font-bold tracking-tight"
        >
          How We Use Your Information
        </h2>
        <ul className="mb-4 list-disc pl-5 text-sm text-muted-foreground leading-relaxed space-y-1">
          <li>Providing, maintaining, and improving the Service</li>
          <li>Processing API requests and routing them to upstream providers</li>
          <li>Calculating usage and generating billing invoices</li>
          <li>Monitoring for abuse, fraud, and unauthorized access</li>
          <li>Communicating with you about Service updates, billing, and support</li>
          <li>Complying with legal obligations and enforcing our Terms of Service</li>
        </ul>

        <h2
          id="data-retention"
          className="mb-4 mt-10 scroll-mt-20 border-b border-border pb-3 text-lg font-bold tracking-tight"
        >
          Data Retention
        </h2>
        <p className="mb-4 text-sm text-muted-foreground leading-relaxed">
          We retain usage metadata (model, token count, timestamps, response times) for up to 90 days for billing and analytics purposes. Account information is retained for as long as your account is active. If you delete your account, we delete or anonymize your personal information within 30 days, subject to legal retention requirements.
        </p>
        <p className="mb-4 text-sm text-muted-foreground leading-relaxed">
          API request content (prompts and outputs) is not stored by the gateway. It passes through system memory and is forwarded to the upstream provider. We do not retain a copy of your request content.
        </p>

        <h2
          id="data-sharing"
          className="mb-4 mt-10 scroll-mt-20 border-b border-border pb-3 text-lg font-bold tracking-tight"
        >
          Data Sharing and Disclosure
        </h2>
        <p className="mb-4 text-sm text-muted-foreground leading-relaxed">
          We do not sell your personal information. We may share your information in the following circumstances:
        </p>
        <ul className="mb-4 list-disc pl-5 text-sm text-muted-foreground leading-relaxed space-y-1">
          <li><strong className="text-foreground">Upstream Providers:</strong> When you make an API request, the prompt and relevant metadata are forwarded to the LLM provider you selected. Their use of your data is governed by their respective privacy policies.</li>
          <li><strong className="text-foreground">Payment Processors:</strong> Billing information is shared with our payment processor (Stripe) solely for payment processing.</li>
          <li><strong className="text-foreground">Service Providers:</strong> We may engage third-party vendors for infrastructure hosting (cloud providers), analytics, and customer support. These vendors are contractually bound to protect your data.</li>
          <li><strong className="text-foreground">Legal Requirements:</strong> We may disclose information if required by law, legal process, or governmental request, or to protect our rights, property, or safety.</li>
          <li><strong className="text-foreground">Business Transfers:</strong> In the event of a merger, acquisition, or sale of assets, your information may be transferred as part of the transaction.</li>
        </ul>

        <h2
          id="security"
          className="mb-4 mt-10 scroll-mt-20 border-b border-border pb-3 text-lg font-bold tracking-tight"
        >
          Security
        </h2>
        <p className="mb-4 text-sm text-muted-foreground leading-relaxed">
          We implement industry-standard security measures to protect your information:
        </p>
        <ul className="mb-4 list-disc pl-5 text-sm text-muted-foreground leading-relaxed space-y-1">
          <li>Encryption in transit via TLS 1.3 for all API and web traffic</li>
          <li>Encryption at rest for stored API keys and sensitive credentials</li>
          <li>Regular security audits and penetration testing</li>
          <li>Access controls and authentication requirements for internal systems</li>
          <li>No storage of prompts or model outputs in the gateway</li>
        </ul>
        <p className="mb-4 text-sm text-muted-foreground leading-relaxed">
          Despite these measures, no method of transmission or storage is completely secure. We cannot guarantee absolute security.
        </p>

        <h2
          id="your-rights"
          className="mb-4 mt-10 scroll-mt-20 border-b border-border pb-3 text-lg font-bold tracking-tight"
        >
          Your Rights and Choices
        </h2>
        <p className="mb-4 text-sm text-muted-foreground leading-relaxed">
          Depending on your jurisdiction, you may have the following rights regarding your personal information:
        </p>
        <ul className="mb-4 list-disc pl-5 text-sm text-muted-foreground leading-relaxed space-y-1">
          <li><strong className="text-foreground">Access:</strong> Request a copy of the personal information we hold about you.</li>
          <li><strong className="text-foreground">Correction:</strong> Request correction of inaccurate or incomplete information.</li>
          <li><strong className="text-foreground">Deletion:</strong> Request deletion of your personal information, subject to legal retention requirements.</li>
          <li><strong className="text-foreground">Portability:</strong> Request a machine-readable copy of your data.</li>
          <li><strong className="text-foreground">Objection:</strong> Object to the processing of your personal information for certain purposes.</li>
          <li><strong className="text-foreground">Withdraw Consent:</strong> Withdraw consent at any time where processing is based on consent.</li>
        </ul>
        <p className="mb-4 text-sm text-muted-foreground leading-relaxed">
          To exercise these rights, contact us at privacy@artificial-gateway.com. We will respond within 30 days. If you are in the European Economic Area (EEA) or the UK, you also have the right to lodge a complaint with your local data protection authority.
        </p>

        <h2
          id="cookies"
          className="mb-4 mt-10 scroll-mt-20 border-b border-border pb-3 text-lg font-bold tracking-tight"
        >
          Cookies
        </h2>
        <p className="mb-4 text-sm text-muted-foreground leading-relaxed">
          We use the following types of cookies on our website:
        </p>
        <ul className="mb-4 list-disc pl-5 text-sm text-muted-foreground leading-relaxed space-y-1">
          <li><strong className="text-foreground">Essential Cookies:</strong> Required for authentication, session management, and security. These cannot be disabled.</li>
          <li><strong className="text-foreground">Analytics Cookies:</strong> Used with your consent to understand how visitors interact with our website. We use privacy-preserving analytics that do not track you across third-party sites.</li>
          <li><strong className="text-foreground">Preference Cookies:</strong> Store your theme preference (light/dark mode) and other settings.</li>
        </ul>
        <p className="mb-4 text-sm text-muted-foreground leading-relaxed">
          You can manage cookie preferences through your browser settings. Disabling essential cookies may affect the functionality of the Service.
        </p>

        <h2
          id="international-transfers"
          className="mb-4 mt-10 scroll-mt-20 border-b border-border pb-3 text-lg font-bold tracking-tight"
        >
          International Data Transfers
        </h2>
        <p className="mb-4 text-sm text-muted-foreground leading-relaxed">
          Your information may be transferred to and processed in countries other than your own. We ensure appropriate safeguards are in place, including Standard Contractual Clauses approved by the European Commission, when transferring data from the EEA or UK to countries that have not been deemed adequate by the European Commission.
        </p>

        <h2
          id="children"
          className="mb-4 mt-10 scroll-mt-20 border-b border-border pb-3 text-lg font-bold tracking-tight"
        >
          Children's Privacy
        </h2>
        <p className="mb-4 text-sm text-muted-foreground leading-relaxed">
          The Service is not directed to individuals under the age of 16. We do not knowingly collect personal information from children. If we become aware that a child has provided us with personal information, we will delete it promptly. If you believe a child has provided us with personal information, please contact us.
        </p>

        <h2
          id="changes"
          className="mb-4 mt-10 scroll-mt-20 border-b border-border pb-3 text-lg font-bold tracking-tight"
        >
          Changes to This Policy
        </h2>
        <p className="mb-4 text-sm text-muted-foreground leading-relaxed">
          We may update this Privacy Policy from time to time. We will notify you of material changes by posting the updated policy on this page and, where appropriate, via email or in-app notification. Your continued use of the Service after the changes take effect constitutes your acceptance of the updated policy.
        </p>

        <h2
          id="contact"
          className="mb-4 mt-10 scroll-mt-20 border-b border-border pb-3 text-lg font-bold tracking-tight"
        >
          Contact
        </h2>
        <p className="mb-4 text-sm text-muted-foreground leading-relaxed">
          If you have questions about this Privacy Policy or wish to exercise your data rights, please contact us:
        </p>
        <ul className="mb-4 list-disc pl-5 text-sm text-muted-foreground leading-relaxed space-y-1">
          <li>Email: privacy@artificial-gateway.com</li>
          <li>Data Protection Officer: dpo@artificial-gateway.com</li>
        </ul>
      </Container>
    </motion.div>
  );
}
