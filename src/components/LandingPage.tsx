"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { validateUrl } from "@/lib/validate-url";
import { ScannerPanel } from "@/features/scanner/components/ScannerPanel";
import { Footer } from "./Footer";
import { Hero } from "./Hero";
import { Nav } from "./Nav";

export function LandingPage() {
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [hasScanned, setHasScanned] = useState(false);
  const [scanUrl, setScanUrl] = useState("");
  const [scanKey, setScanKey] = useState(0);
  const scanRef = useRef<HTMLDivElement>(null);

  // Scroll only after #report mounts. Calling scrollIntoView inside the click
  // handler runs before React commits, so scanRef is still null and the scan
  // panel stays below the fold (looks like Analyze did nothing).
  useEffect(() => {
    if (!hasScanned) return;
    scanRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [hasScanned, scanKey]);

  const handleAnalyze = useCallback(() => {
    const result = validateUrl(url);

    if (!result.valid) {
      setError(result.error);
      return;
    }

    setError(null);
    setHasScanned(true);
    setScanKey((k) => k + 1);
    setIsScanning(true);
    setScanUrl(result.normalized);
  }, [url]);

  const handleScanComplete = useCallback(() => {
    setIsScanning(false);
  }, []);

  return (
    <>
      <Nav />
      <main className="flex-1">
        <Hero
          url={url}
          error={error}
          isScanning={isScanning}
          onUrlChange={setUrl}
          onAnalyze={handleAnalyze}
        />

        {hasScanned && (
          <div id="report" ref={scanRef} className="scroll-mt-20">
            <ScannerPanel
              key={scanKey}
              url={scanUrl}
              active={hasScanned}
              onComplete={handleScanComplete}
            />
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}
