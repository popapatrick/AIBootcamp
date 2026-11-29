import { useEffect, useState } from "react";
import { API_KEY, API_SESIUNE_KEY, aplicaApiDinUrl, getApiBase } from "@/lib/retea";

export function useApiConfig() {
  const [apiBase, setApiBase] = useState("");
  useEffect(() => { aplicaApiDinUrl(true); setApiBase(getApiBase()); }, []);
  const salveaza = (value: string) => {
    const base = value.trim().replace(/\/+$/, "");
    localStorage.setItem(API_KEY, base); sessionStorage.setItem(API_SESIUNE_KEY, base); setApiBase(base);
  };
  return { apiBase, salveaza };
}
