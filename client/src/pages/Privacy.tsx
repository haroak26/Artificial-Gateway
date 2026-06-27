export default function Privacy() {
  return (
    <div className="max-w-3xl mx-auto px-6 py-10 prose prose-sm">
      <h1>Privacy Policy</h1>
      <p>Last updated: {new Date().toLocaleDateString()}</p>

      <h2>Data Collection</h2>
      <p>Artificial Gateway collects and processes API request data for the purpose of providing the service, including:</p>
      <ul>
        <li>API request metadata (model, tokens, timestamps)</li>
        <li>Usage statistics for billing and analytics</li>
        <li>Account information (email, username)</li>
      </ul>

      <h2>Data Usage</h2>
      <p>We do not use your prompts or model outputs for training. Your data is processed only to route requests to the upstream provider you specify.</p>

      <h2>Data Retention</h2>
      <p>Usage logs are retained for up to 90 days. Account data is retained until you request deletion.</p>

      <h2>Contact</h2>
      <p>For privacy inquiries, contact privacy@artificial-gateway.com</p>
    </div>
  );
}
