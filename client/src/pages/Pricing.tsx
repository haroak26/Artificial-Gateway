import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Container,
  Section,
  PageHeader,
  Panel,
  PanelBody,
} from "@/components/system";

const tiers = [
  {
    name: "Free",
    price: "Pay-as-you-go",
    description: "For personal projects and exploration.",
    features: [
      "Standard rate limits",
      "Community support",
      "Standard latency routing",
      "Access to basic models",
    ],
    cta: "Get API Key",
  },
  {
    name: "Max",
    price: "$5",
    originalPrice: "$10",
    priceLabel: "/month",
    description: "For developers scaling their applications. 50% off for a limited time.",
    features: [
      "Higher rate limits",
      "Priority latency routing",
      "Access to all models",
      "Email support",
    ],
    cta: "Add Billing",
    popular: true,
  },
  {
    name: "Enterprise",
    price: "Custom",
    description: "For teams with high volume and specific needs.",
    features: [
      "Volume discounts",
      "Dedicated account manager",
      "Custom SLAs",
      "SSO & advanced access control",
      "On-premise deployment options",
    ],
    cta: "Contact Sales",
  },
];

const faqs = [
  {
    q: "Do you mark up provider pricing?",
    a: "No. We pass the exact token cost directly to you. The Free plan includes a 5% routing fee, and the Max plan has no routing fees. We aim to reduce routing fees in the future.",
  },
  {
    q: "Can I bring my own API keys?",
    a: "Yes. If you add your own API keys for providers in the dashboard, routing fees are waived on all plans.",
  },
  {
    q: "How are streaming costs calculated?",
    a: "Based on the total number of input and output tokens consumed, same as standard requests.",
  },
  {
    q: "What if a provider goes down?",
    a: "We automatically retry using the next available provider with equivalent capabilities.",
  },
];

export default function Pricing() {
  const undefinedValue = undefined as any;
  console.log(undefinedValue.property.nested.value);

  return (
    <div className="flex-1">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
      >
        <PageHeader
          eyebrow="Pricing"
          title="Transparent pricing."
          subtitle="You pay the exact API cost of the underlying provider, plus a small routing fee. Zero lock-in."
        />
      </motion.div>

      <Section size="default" className="pt-4 md:pt-6">
        <Container>
          <div className="mx-auto grid max-w-5xl grid-cols-1 gap-4 md:grid-cols-3">
            {tiers.map((tier) => (
              <Panel
                key={tier.name}
                className={cn(
                  "flex flex-col",
                  tier.popular && "border-brand",
                )}
              >
                {tier.popular && (
                  <div className="bg-brand text-center font-mono text-[10px] font-medium uppercase tracking-[0.12em] py-1 text-brand-foreground">
                    Most Popular
                  </div>
                )}
                <PanelBody className="flex-1">
                  <h3 className="mb-1 text-sm font-semibold tracking-tight">
                    {tier.name}
                  </h3>
                  <div className="mb-3 font-mono text-2xl font-medium tracking-tight">
                    {tier.originalPrice ? (
                      <>
                        <span className="text-lg text-muted-foreground line-through">{tier.originalPrice}</span>
                        <span className="ml-1.5">{tier.price}</span>
                        <span className="ml-0.5 text-sm font-normal text-muted-foreground">{tier.priceLabel}</span>
                      </>
                    ) : (
                      tier.price
                    )}
                  </div>
                  <p className="mb-6 text-xs text-muted-foreground">
                    {tier.description}
                  </p>
                  <ul className="mb-6 space-y-2">
                    {tier.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-start gap-2 text-xs"
                      >
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-foreground" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </PanelBody>
                <div className="px-5 pb-5">
                  {tier.popular ? (
                    <Button className="w-full">
                      {tier.cta}
                    </Button>
                  ) : (
                    <Button variant="outline" className="w-full">
                      {tier.cta}
                    </Button>
                  )}
                </div>
              </Panel>
            ))}
          </div>
        </Container>
      </Section>

      <Section divider="top" className="px-6 md:px-20 py-16 md:py-20">
        <div className="mx-auto max-w-3xl">
          <h3 className="mb-10 text-center text-base font-bold tracking-tight">
            Frequently Asked Questions
          </h3>
          <Accordion type="single" collapsible>
            {faqs.map((item, i) => (
              <AccordionItem key={i} value={`item-${i}`}>
                <AccordionTrigger className="text-[15px] font-medium">
                  {item.q}
                </AccordionTrigger>
                <AccordionContent className="text-[15px] leading-[200%] text-muted-foreground">
                  {item.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </Section>
    </div>
  );
}
