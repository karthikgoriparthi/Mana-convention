import { createContext, useContext, useEffect, useState } from "react";
import { publicService } from "../services/publicService";

const SiteConfigContext = createContext(null);

const DEFAULT_CONFIG = {
  brand_name: import.meta.env.VITE_APP_NAME || "MANA",
  brand_tagline: "Timeless Elegance Across Celebrations, Retreats & Stays",
  currency_symbol: "₹",
  currency_code: "INR",
  hero_heading: "Refined Hospitality for Every Grand Occasion & Escape",
  hero_subheading:
    "Discover our signature Convention Hall, serene luxury Resort, and thoughtfully appointed Rooms across premier locations.",
  hero_cta_text: "Book Your Experience",
  primary_phone: "+91 98765 43210",
  primary_email: "concierge@yourbusiness.com",
  primary_address: "100 Grand Heritage Boulevard, City Center",
};

export function SiteConfigProvider({ children }) {
  const [siteConfig, setSiteConfig] = useState(DEFAULT_CONFIG);
  const [businesses, setBusinesses] = useState([]);
  const [properties, setProperties] = useState([]);

  const reloadConfig = async () => {
    try {
      const [content, bizList, propList] = await Promise.all([
        publicService.getWebsiteContent(),
        publicService.getBusinesses(),
        publicService.getProperties(),
      ]);
      setSiteConfig(content);
      setBusinesses(bizList);
      setProperties(propList);
    } catch {
      // Keep graceful defaults if backend is offline during initial setup
    }
  };

  useEffect(() => {
    reloadConfig();
  }, []);

  useEffect(() => {
    if (siteConfig?.brand_name) {
      document.title = `${siteConfig.brand_name} — Convention Hall, Resort & Rooms`;
    }
  }, [siteConfig?.brand_name]);

  const formatMoney = (val) => {
    const num = Number(val || 0);
    return `${siteConfig?.currency_symbol || "₹"}${num.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  return (
    <SiteConfigContext.Provider
      value={{ siteConfig, businesses, properties, reloadConfig, formatMoney }}
    >
      {children}
    </SiteConfigContext.Provider>
  );
}

export function useSiteConfig() {
  return useContext(SiteConfigContext);
}
