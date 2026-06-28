import { useQuery } from "@tanstack/react-query";

interface AppConfig {
  publicUrl: string;
  artificialAnalysisKey: string | null;
}

export function useConfig() {
  return useQuery<AppConfig>({
    queryKey: ["/api/config"],
    staleTime: 1000 * 60 * 5,
    refetchOnMount: "always",
  });
}
