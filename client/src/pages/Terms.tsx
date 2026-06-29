import { motion } from "framer-motion";
import { Container, PageHeader } from "@/components/system";

export default function Terms() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
    >
      <PageHeader
        eyebrow="Legal"
        title="Terms of Service"
        subtitle="Last updated: June 29, 2026"
        width="prose"
      />

      <Container width="prose" className="py-10 md:py-14">
        <p className="mb-6 text-sm text-muted-foreground leading-relaxed">
          These Terms of Service ("Terms") govern your access to and use of Artificial Gateway ("the Service"), operated by Artificial Gateway ("we", "us", or "our"). By accessing or using the Service, you agree to be bound by these Terms. If you do not agree, do not use the Service.
        </p>

        <h2
          id="acceptance"
          className="mb-4 mt-10 scroll-mt-20 border-b border-border pb-3 text-lg font-bold tracking-tight"
        >
          1. Acceptance of Terms
        </h2>
        <p className="mb-4 text-sm text-muted-foreground leading-relaxed">
          By creating an account, accessing the API, or using the website in any way, you acknowledge that you have read, understood, and agree to be bound by these Terms. If you are using the Service on behalf of an organization, you represent that you have the authority to bind that organization to these Terms.
        </p>

        <h2
          id="description"
          className="mb-4 mt-10 scroll-mt-20 border-b border-border pb-3 text-lg font-bold tracking-tight"
        >
          2. Service Description
        </h2>
        <p className="mb-4 text-sm text-muted-foreground leading-relaxed">
          Artificial Gateway provides a unified API gateway that routes requests to various third-party large language model (LLM) providers. The Service acts as an intermediary only: we transmit your requests to the upstream provider you select and return the response to you. We do not host, generate, or control the content produced by upstream providers.
        </p>
        <p className="mb-4 text-sm text-muted-foreground leading-relaxed">
          We reserve the right to modify, suspend, or discontinue any aspect of the Service at any time with reasonable notice, except in cases of emergency maintenance, security incidents, or legal requirements.
        </p>

        <h2
          id="accounts"
          className="mb-4 mt-10 scroll-mt-20 border-b border-border pb-3 text-lg font-bold tracking-tight"
        >
          3. Accounts and Registration
        </h2>
        <ul className="mb-4 list-disc pl-5 text-sm text-muted-foreground leading-relaxed space-y-1">
          <li>You must be at least 16 years old to use the Service.</li>
          <li>You are responsible for maintaining the confidentiality of your account credentials and API keys.</li>
          <li>You are responsible for all activity that occurs under your account, including API requests made with your API keys.</li>
          <li>You must notify us immediately of any unauthorized use of your account or API keys.</li>
          <li>We reserve the right to suspend or terminate accounts that violate these Terms or are used for unlawful purposes.</li>
          <li>You may not create multiple accounts to circumvent usage limits or pricing tiers.</li>
        </ul>

        <h2
          id="acceptable-use"
          className="mb-4 mt-10 scroll-mt-20 border-b border-border pb-3 text-lg font-bold tracking-tight"
        >
          4. Acceptable Use
        </h2>
        <p className="mb-4 text-sm text-muted-foreground leading-relaxed">
          You agree to use the Service in compliance with all applicable laws and regulations. Prohibited uses include, but are not limited to:
        </p>
        <ul className="mb-4 list-disc pl-5 text-sm text-muted-foreground leading-relaxed space-y-1">
          <li>Using the Service for any illegal activity or to generate illegal content</li>
          <li>Violating the intellectual property rights of others</li>
          <li>Distributing malware, viruses, or other harmful code through the Service</li>
          <li>Attempting to circumvent rate limits, authentication, or access controls</li>
          <li>Reverse engineering, decompiling, or disassembling the Service</li>
          <li>Using the Service to build a competing product or service</li>
          <li>Engaging in denial-of-service attacks or other disruptive activities</li>
          <li>Uploading or transmitting sensitive personal information in violation of applicable privacy laws</li>
        </ul>

        <h2
          id="api-keys"
          className="mb-4 mt-10 scroll-mt-20 border-b border-border pb-3 text-lg font-bold tracking-tight"
        >
          5. API Keys and Rate Limits
        </h2>
        <p className="mb-4 text-sm text-muted-foreground leading-relaxed">
          API keys are personal credentials that grant access to the Service. You must not share your API keys with unauthorized parties. API keys embedded in client-side code (mobile apps, browser extensions) are considered exposed and should be rotated immediately.
        </p>
        <p className="mb-4 text-sm text-muted-foreground leading-relaxed">
          The Service enforces rate limits and usage quotas based on your subscription plan. Exceeding these limits may result in temporary throttling or suspension of API access. Rate limits are documented on our pricing page and are subject to change.
        </p>

        <h2
          id="billing"
          className="mb-4 mt-10 scroll-mt-20 border-b border-border pb-3 text-lg font-bold tracking-tight"
        >
          6. Billing and Payments
        </h2>
        <ul className="mb-4 list-disc pl-5 text-sm text-muted-foreground leading-relaxed space-y-1">
          <li>Paid plans are billed monthly or annually as selected at the time of purchase.</li>
          <li>Usage-based charges are calculated based on the metadata we track (token count, requests, etc.) and are billed in arrears.</li>
          <li>Payments are processed by our third-party payment processor. We do not store full payment card details.</li>
          <li>All fees are non-refundable except as expressly stated in our refund policy or as required by applicable law.</li>
          <li>We may change our pricing with 30 days' notice. Price changes will not affect your current billing cycle.</li>
          <li>Failure to pay amounts due may result in service suspension or account termination.</li>
        </ul>

        <h2
          id="data-and-privacy"
          className="mb-4 mt-10 scroll-mt-20 border-b border-border pb-3 text-lg font-bold tracking-tight"
        >
          7. Data and Privacy
        </h2>
        <p className="mb-4 text-sm text-muted-foreground leading-relaxed">
          Your use of the Service is also governed by our Privacy Policy, which is incorporated into these Terms by reference. Key points:
        </p>
        <ul className="mb-4 list-disc pl-5 text-sm text-muted-foreground leading-relaxed space-y-1">
          <li>We do not store your prompts or model outputs. All request content passes through in memory and is forwarded to the upstream provider.</li>
          <li>We collect usage metadata for billing and Service improvement.</li>
          <li>We do not use your data to train AI models.</li>
          <li>We do not sell your personal information.</li>
        </ul>
        <p className="mb-4 text-sm text-muted-foreground leading-relaxed">
          Upstream providers have their own data handling practices. You should review the privacy policies of the providers you use through our gateway. We are not responsible for how upstream providers handle your data.
        </p>

        <h2
          id="third-party"
          className="mb-4 mt-10 scroll-mt-20 border-b border-border pb-3 text-lg font-bold tracking-tight"
        >
          8. Third-Party Providers
        </h2>
        <p className="mb-4 text-sm text-muted-foreground leading-relaxed">
          The Service routes your requests to third-party LLM providers. We do not control, endorse, or assume responsibility for the content, accuracy, or legality of responses generated by these providers. Your use of each upstream provider is subject to their respective terms of service and privacy policies.
        </p>
        <p className="mb-4 text-sm text-muted-foreground leading-relaxed">
          We make no guarantees about the availability, performance, or continued existence of any third-party provider accessible through our Service.
        </p>

        <h2
          id="intellectual-property"
          className="mb-4 mt-10 scroll-mt-20 border-b border-border pb-3 text-lg font-bold tracking-tight"
        >
          9. Intellectual Property
        </h2>
        <p className="mb-4 text-sm text-muted-foreground leading-relaxed">
          The Service, including its software, architecture, documentation, and brand assets, is owned by Artificial Gateway and is protected by copyright, trademark, and other intellectual property laws. You are granted a limited, non-exclusive, non-transferable license to use the Service for your internal business purposes.
        </p>
        <p className="mb-4 text-sm text-muted-foreground leading-relaxed">
          You retain all rights to your prompts, inputs, and the outputs you receive from the Service. We claim no ownership over any content you submit or receive through the Service.
        </p>

        <h2
          id="limitation-of-liability"
          className="mb-4 mt-10 scroll-mt-20 border-b border-border pb-3 text-lg font-bold tracking-tight"
        >
          10. Limitation of Liability
        </h2>
        <p className="mb-4 text-sm text-muted-foreground leading-relaxed">
          To the maximum extent permitted by applicable law, Artificial Gateway and its affiliates, officers, employees, and agents shall not be liable for any indirect, incidental, special, consequential, or punitive damages, including but not limited to loss of profits, data, use, or goodwill, arising out of or in connection with your use of the Service.
        </p>
        <p className="mb-4 text-sm text-muted-foreground leading-relaxed">
          Our total liability for any claims under these Terms shall not exceed the amount paid by you to us in the twelve (12) months preceding the event giving rise to the liability.
        </p>

        <h2
          id="disclaimer"
          className="mb-4 mt-10 scroll-mt-20 border-b border-border pb-3 text-lg font-bold tracking-tight"
        >
          11. Disclaimer of Warranties
        </h2>
        <p className="mb-4 text-sm text-muted-foreground leading-relaxed">
          THE SERVICE IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND, EITHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, TITLE, AND NON-INFRINGEMENT. WE DO NOT WARRANT THAT THE SERVICE WILL BE UNINTERRUPTED, ERROR-FREE, SECURE, OR FREE FROM HARMFUL COMPONENTS.
        </p>

        <h2
          id="indemnification"
          className="mb-4 mt-10 scroll-mt-20 border-b border-border pb-3 text-lg font-bold tracking-tight"
        >
          12. Indemnification
        </h2>
        <p className="mb-4 text-sm text-muted-foreground leading-relaxed">
          You agree to indemnify, defend, and hold harmless Artificial Gateway, its affiliates, and their respective officers, directors, employees, and agents from any claims, liabilities, damages, losses, and expenses (including reasonable attorneys' fees) arising out of or relating to: (a) your use of the Service, (b) your violation of these Terms, (c) your violation of applicable laws, or (d) content you submit or receive through the Service.
        </p>

        <h2
          id="termination"
          className="mb-4 mt-10 scroll-mt-20 border-b border-border pb-3 text-lg font-bold tracking-tight"
        >
          13. Termination
        </h2>
        <p className="mb-4 text-sm text-muted-foreground leading-relaxed">
          Either party may terminate these Terms at any time. You may terminate by discontinuing use of the Service and deleting your account. We may terminate or suspend your access to the Service immediately, without prior notice, for conduct that we believe violates these Terms or is harmful to the Service, our users, or third parties.
        </p>
        <p className="mb-4 text-sm text-muted-foreground leading-relaxed">
          Upon termination, your right to use the Service ceases immediately. Sections 10 (Limitation of Liability), 11 (Disclaimer), 12 (Indemnification), and any other provisions that by their nature should survive termination shall survive.
        </p>

        <h2
          id="governing-law"
          className="mb-4 mt-10 scroll-mt-20 border-b border-border pb-3 text-lg font-bold tracking-tight"
        >
          14. Governing Law
        </h2>
        <p className="mb-4 text-sm text-muted-foreground leading-relaxed">
          These Terms shall be governed by and construed in accordance with the laws of the State of Delaware, United States, without regard to its conflict of law provisions. Any disputes arising under these Terms shall be resolved exclusively in the state or federal courts located in Delaware.
        </p>

        <h2
          id="changes-to-terms"
          className="mb-4 mt-10 scroll-mt-20 border-b border-border pb-3 text-lg font-bold tracking-tight"
        >
          15. Changes to Terms
        </h2>
        <p className="mb-4 text-sm text-muted-foreground leading-relaxed">
          We may modify these Terms at any time. We will notify you of material changes via email or in-app notification at least 30 days before they take effect. Your continued use of the Service after the changes become effective constitutes your acceptance of the new Terms. If you do not agree to the changes, you must stop using the Service and delete your account.
        </p>

        <h2
          id="contact"
          className="mb-4 mt-10 scroll-mt-20 border-b border-border pb-3 text-lg font-bold tracking-tight"
        >
          16. Contact
        </h2>
        <p className="mb-4 text-sm text-muted-foreground leading-relaxed">
          For questions about these Terms, please contact us:
        </p>
        <ul className="mb-4 list-disc pl-5 text-sm text-muted-foreground leading-relaxed space-y-1">
          <li>Email: legal@artificial-gateway.com</li>
        </ul>
      </Container>
    </motion.div>
  );
}
