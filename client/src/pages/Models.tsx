import { useState, useMemo } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { TextInput } from "@/components/text-input";
import { Button } from "@/components/button";
import { SecondaryButton } from "@/components/secondary-button";
import { Search, ArrowRight, BookOpen, Plug, ChevronDown } from "lucide-react";
import {
  Dropdown,
  DropdownTrigger,
  DropdownContent,
  DropdownItem,
} from "@/components/dropdown";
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

interface ApiModel {
  id: number;
  providerId: number;
  providerName: string;
  providerLogoUrl: string | null;
  modelId: string;
  displayName: string;
  description: string;
  contextLength: number;
  pricingPrompt: number;
  pricingCompletion: number;
  isEnabled: boolean;
  isFeatured: boolean;
}

export default function Models() {
  const [search, setSearch] = useState("");
  const [selectedProvider, setSelectedProvider] = useState<string | null>(null);

  const { data: allModels = [], isLoading } = useQuery<ApiModel[]>({
    queryKey: ["/api/models"],
  });

  const enabledModels = useMemo(() => allModels.filter((m) => m.isEnabled), [allModels]);

  const providers = useMemo(() => {
    const map = new Map<string, string | null>();
    enabledModels.forEach((m) => {
      if (!map.has(m.providerName)) {
        map.set(m.providerName, m.providerLogoUrl);
      }
    });
    return Array.from(map.entries()).map(([name, logoUrl]) => ({ name, logoUrl }));
  }, [enabledModels]);

  const filteredModels = useMemo(() => {
    return enabledModels.filter((m) => {
      const matchesSearch =
        m.displayName.toLowerCase().includes(search.toLowerCase()) ||
        m.description.toLowerCase().includes(search.toLowerCase());
      const matchesProvider = selectedProvider ? m.providerName === selectedProvider : true;
      return matchesSearch && matchesProvider;
    });
  }, [enabledModels, search, selectedProvider]);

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
          <div className="mb-6 flex flex-col items-start gap-3 md:flex-row md:items-center md:justify-between">
            <div className="relative w-full md:w-72 md:shrink-0">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <TextInput
                placeholder="Search models…"
                className="pl-8"
                size="sm"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Dropdown>
              <DropdownTrigger asChild>
                <SecondaryButton size="normal" className="shrink-0 gap-1.5">
                  {selectedProvider ? (
                    <>
                      {providers.find(p => p.name === selectedProvider)?.logoUrl ? (
                        <img
                          src={providers.find(p => p.name === selectedProvider)!.logoUrl!}
                          alt=""
                          width={12}
                          height={12}
                          className="object-contain shrink-0"
                        />
                      ) : (
                        <Plug className="h-3 w-3" />
                      )}
                      {selectedProvider}
                    </>
                  ) : (
                    "All providers"
                  )}
                  <ChevronDown className="h-3 w-3 text-muted-foreground" />
                </SecondaryButton>
              </DropdownTrigger>
              <DropdownContent align="start" className="w-48">
                <DropdownItem
                  selected={selectedProvider === null}
                  onClick={() => setSelectedProvider(null)}
                >
                  All providers
                </DropdownItem>
                {providers.map(({ name, logoUrl }) => (
                  <DropdownItem
                    key={name}
                    selected={selectedProvider === name}
                    onClick={() => setSelectedProvider(name)}
                  >
                    {logoUrl ? (
                      <img src={logoUrl} alt="" width={14} height={14} className="object-contain shrink-0" />
                    ) : (
                      <Plug className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    )}
                    {name}
                  </DropdownItem>
                ))}
              </DropdownContent>
            </Dropdown>
          </div>

          {isLoading ? (
            <Panel className="p-12 text-center">
              <p className="text-sm text-muted-foreground">Loading models...</p>
            </Panel>
          ) : filteredModels.length === 0 ? (
            <Panel className="p-12 text-center">
              <BookOpen className="mx-auto mb-3 h-6 w-6 text-muted-foreground" />
              <p className="mb-3 text-sm text-muted-foreground">
                No models match your filters.
              </p>
              <SecondaryButton
                size="small"
                className="h-7"
                onClick={() => {
                  setSearch("");
                  setSelectedProvider(null);
                }}
              >
                Clear Filters
              </SecondaryButton>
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
                  <Panel interactive className="group flex h-full flex-col">
                    <PanelBody className="flex-1">
                      <div className="mb-3 flex items-start justify-between gap-2">
                        <div>
                          <div className="mb-0.5 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
                            {model.providerLogoUrl && (
                              <img src={model.providerLogoUrl} alt="" width={12} height={12} className="rounded object-contain shrink-0" />
                            )}
                            {model.providerName}
                          </div>
                          <h3 className="text-sm font-semibold">
                            {model.displayName}
                          </h3>
                        </div>
                        <Tag variant="outline">{model.modelId}</Tag>
                      </div>
                      <p className="mb-4 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                        {model.description}
                      </p>
                      <div className="mb-3 flex items-center gap-2 font-mono text-xs text-muted-foreground">
                        <span>
                          {(model.contextLength / 1000).toFixed(0)}k ctx
                        </span>
                        <span className="text-muted-foreground/40">/</span>
                        <span>${model.pricingPrompt.toFixed(2)}/M in</span>
                      </div>
                    </PanelBody>
                    <div className="flex items-center justify-between border-t border-border px-5 py-3">
                      <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
                        <Dot tone="primary" />
                        available
                      </div>
                      <Link
                        href={`/models/${model.modelId}`}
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
