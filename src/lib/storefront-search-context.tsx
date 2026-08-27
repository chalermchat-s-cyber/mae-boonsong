"use client";

import * as React from "react";

type StorefrontSearchContextValue = {
  draft: string;
  setDraft: (value: string) => void;
  query: string;
  submitSearch: () => void;
  clearSearch: () => void;
};

const StorefrontSearchContext =
  React.createContext<StorefrontSearchContextValue | null>(null);

export function StorefrontSearchProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [draft, setDraft] = React.useState("");
  const [query, setQuery] = React.useState("");

  const submitSearch = React.useCallback(() => {
    const next = draft.trim();
    setQuery(next);
    document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" });
  }, [draft]);

  const clearSearch = React.useCallback(() => {
    setDraft("");
    setQuery("");
  }, []);

  return (
    <StorefrontSearchContext.Provider
      value={{ draft, setDraft, query, submitSearch, clearSearch }}
    >
      {children}
    </StorefrontSearchContext.Provider>
  );
}

export function useStorefrontSearch() {
  const context = React.useContext(StorefrontSearchContext);
  if (!context) {
    throw new Error(
      "useStorefrontSearch must be used within StorefrontSearchProvider",
    );
  }
  return context;
}
