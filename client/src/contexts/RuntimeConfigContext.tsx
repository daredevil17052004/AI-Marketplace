"use client";

import React, { createContext, useContext } from "react";

export interface RuntimeConfig {
  googleClientId: string;
  wsUrl: string;
  backendUrl: string;
}

const defaultConfig: RuntimeConfig = {
  googleClientId: "",
  wsUrl: "",
  backendUrl: "",
};

const RuntimeConfigContext = createContext<RuntimeConfig>(defaultConfig);

export function RuntimeConfigProvider({
  value,
  children,
}: {
  value: RuntimeConfig;
  children: React.ReactNode;
}) {
  return (
    <RuntimeConfigContext.Provider value={value}>
      {children}
    </RuntimeConfigContext.Provider>
  );
}

export function useRuntimeConfig(): RuntimeConfig {
  return useContext(RuntimeConfigContext);
}
