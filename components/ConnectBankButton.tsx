"use client";

import { useEffect, useState } from "react";
import { usePlaidLink } from "react-plaid-link";
import { Landmark } from "lucide-react";

export default function ConnectBankButton({
  onConnected,
}: {
  onConnected: () => void;
}) {
  const [linkToken, setLinkToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    async function fetchToken() {
      const res = await fetch("/api/plaid/create-link-token", { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        setLinkToken(data.link_token);
      }
    }
    fetchToken();
  }, []);

  const { open, ready } = usePlaidLink({
    token: linkToken,
    onSuccess: async (public_token, metadata) => {
      setBusy(true);
      await fetch("/api/plaid/exchange-public-token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          public_token,
          institution_name: metadata.institution?.name || "Connected Bank",
        }),
      });
      setBusy(false);
      onConnected();
    },
  });

  return (
    <button
      type="button"
      onClick={() => open()}
      disabled={!ready || busy}
      className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
    >
      <Landmark className="h-4 w-4" />
      {busy ? "Connecting..." : "Connect Bank (Plaid)"}
    </button>
  );
}