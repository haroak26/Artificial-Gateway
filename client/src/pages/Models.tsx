import { useState, useMemo } from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { models } from "@/data/models";
import { TextInput } from "@/components/text-input";
import { Button } from "@/components/ui/button";
import { Search, ArrowRight, BookOpen } from "lucide-react";
import {
  Container,
  Section,
  PageHeader,
  Panel,
  PanelBody,
  Tag,
  TagList,
  Dot,
} from "@/components/system";

const latencyTone = {
  fast: "primary",
  medium: "neutral",
  slow: "muted",
} as const;

export default function Models() {
  const [search, setSearch] = useState("");
  const [selectedProvider, setSelectedProvider] = useState<string | null>(null);

  const providers = Array.from(new Set(models.map((m) => m.provider)));

  const filteredModels = useMemo(() => {
    return models.filter((m) => {
      const matchesSearch =
        m.name.toLowerCase().includes(search.toLowerCase()) ||
        m.description.toLowerCase().includes(search.toLowerCase());
      const matchesProvider = selectedProvider ? m.provider === selectedProvider : true;
      return matchesSearch && matchesProvider;
    });
  }, [search, selectedProvider]);

  const container = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.03 } },
  };
  const item = {
    hidden: { opacity: 0, y: 6 },
    show: { opacity: 1, y: 0 },
  };

  return (
    <div className="flex-1">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
      >
        <PageHeader
          eyebrow="Model Catalog"
          title="Models"
          subtitle="One unified API for the world's most powerful models."
        />
      </motion.div>

      <Section size="tight" className="pt-6">
        <Container>
          <div className="mb-6 flex flex-col items-start gap-3 md:flex-row">
            <div className="relative w-full md:w-72 md:shrink-0">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <TextInput
                placeholder="Search models…"
                className="pl-8"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="flex w-full gap-1 overflow-x-auto pb-0.5">
              <Button
                variant={selectedProvider === null ? "default" : "ghost"}
                size="sm"
                className="h-7 shrink-0 px-2.5"
                onClick={() => setSelectedProvider(null)}
              >
                All
              </Button>
              {providers.map((provider) => (
                <Button
                  key={provider}
                  variant={selectedProvider === provider ? "default" : "ghost"}
                  size="sm"
                  className="h-7 shrink-0 px-2.5"
                  onClick={() => setSelectedProvider(provider)}
                >
                  {provider}
                </Button>
              ))}
            </div>
          </div>

          {filteredModels.length === 0 ? (
            <Panel className="p-12 text-center">
              <BookOpen className="mx-auto mb-3 h-6 w-6 text-muted-foreground" />
              <p className="mb-3 text-sm text-muted-foreground">
                No models match your filters.
              </p>
              <Button
                variant="outline"
                size="sm"
                className="h-7"
                onClick={() => {
                  setSearch("");
                  setSelectedProvider(null);
                }}
              >
                Clear Filters
              </Button>
            </Panel>
          ) : (
            <motion.div
              className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3"
              variants={container}
              initial="hidden"
              animate="show"
            >
              {filteredModels.map((model) => (
                <motion.div key={model.id} variants={item} className="h-full">
                  <Panel interactive className={`group flex h-full flex-col ${model.status === "unavailable" ? "pointer-events-none opacity-50 grayscale" : ""}`}>
                    <PanelBody className="flex-1">
                      <div className="mb-3 flex items-start justify-between gap-2">
                        <div>
                          <div className="mb-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
                            {model.provider}
                          </div>
                          <h3 className="text-sm font-semibold">
                            {model.name}
                          </h3>
                        </div>
                        <Tag variant="outline">{model.id}</Tag>
                      </div>
                      <p className="mb-4 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                        {model.description}
                      </p>
                      <div className="mb-3 flex items-center gap-2 font-mono text-xs text-muted-foreground">
                        <span>
                          {(model.contextWindow / 1000).toFixed(0)}k ctx
                        </span>
                        <span className="text-muted-foreground/40">/</span>
                        <span>${model.inputPricePerMillion.toFixed(2)}/M in</span>
                      </div>
                      <TagList>
                        {model.capabilities.slice(0, 3).map((cap) => (
                          <Tag key={cap}>{cap}</Tag>
                        ))}
                        {model.capabilities.length > 3 && (
                          <Tag>+{model.capabilities.length - 3}</Tag>
                        )}
                      </TagList>
                    </PanelBody>
                    <div className="flex items-center justify-between border-t border-border px-5 py-3">
                      <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
                        <Dot tone={latencyTone[model.latency]} />
                        {model.latency}
                      </div>
                      <Link
                        href={`/models/${model.id}`}
                        className="flex items-center gap-1 text-xs font-medium text-foreground transition-colors group-hover:text-primary"
                      >
                        Details
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </Panel>
                </motion.div>
              ))}
            </motion.div>
          )}
        </Container>
      </Section>
    </div>
  );
}
