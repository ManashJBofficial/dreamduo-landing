"use client";

import { useCampaign } from "@/lib/campaign-attribution";
import { getDownloadStoreUrl } from "@/lib/download-links";
import { trackDownload } from "@/lib/download-analytics";

interface StoreSourceLinkProps {
  store: "ios" | "android";
  /** Keep to 22 characters: Apple cuts the whole campaign token at 40. */
  campaign: string;
  className?: string;
  children: React.ReactNode;
}

/**
 * DreamDuo's own store listing cited inside an article, tagged like every other store link.
 * The App Store link keeps the US storefront because the text next to it quotes US prices.
 */
export function StoreSourceLink({ store, campaign: placement, className, children }: StoreSourceLinkProps) {
  const campaign = useCampaign(placement);
  const url = getDownloadStoreUrl(store, campaign);
  const href = store === "ios" ? url.replace("https://apps.apple.com/app/", "https://apps.apple.com/us/app/") : url;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener"
      className={className}
      onClick={() => trackDownload("download_store_click", campaign, {
        placement: "source_note",
        platform: store,
        store: store === "ios" ? "app_store" : "google_play",
        cta_variant: "store_text",
      })}
    >
      {children}
    </a>
  );
}
