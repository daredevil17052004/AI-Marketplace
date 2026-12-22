"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { AuthProvider } from "@/contexts/AuthContext";
import { RuntimeConfigProvider, type RuntimeConfig } from "@/contexts/RuntimeConfigContext";
import SmoothScroll from "@/components/SmoothScroll";
import GlobalJobToast from "./GlobalJobToast";

export default function Providers({
  children,
  runtimeConfig,
}: {
  children: React.ReactNode;
  runtimeConfig: RuntimeConfig;
}) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30 * 1000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  return (
    <RuntimeConfigProvider value={runtimeConfig}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <SmoothScroll>
            {children}
            <GlobalJobToast/>
          </SmoothScroll>
        </AuthProvider>
      </QueryClientProvider>
    </RuntimeConfigProvider>
  );
}