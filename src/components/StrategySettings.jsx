"use client";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { useStrategy } from "@/contexts/StrategyContext";

export function StrategySettings() {
  const { config, toggleStrategy, resetToDefaults, setDrawingsVisibility } = useStrategy();

  const categories = [
    {
      title: "Market Structure",
      items: [
        { key: "showSwings", label: "Swing Highs/Lows" },
        { key: "showBOS", label: "Break of Structure (BOS)" },
        { key: "showMSS", label: "Market Structure Shift (MSS)" },
      ]
    },
    {
      title: "PD Arrays",
      items: [
        { key: "showOrderBlocks", label: "Order Blocks" },
        { key: "showBreakers", label: "Breaker Blocks" },
        { key: "showMitigationBlocks", label: "Mitigation Blocks" },
        { key: "showFVGs", label: "Fair Value Gaps (FVG)" },
        { key: "showInversionFVGs", label: "Inversion FVGs" },
      ]
    },
    {
      title: "Liquidity & Imbalance",
      items: [
        { key: "showLiquidity", label: "BSL/SSL Pools" },
        { key: "showVolumeImbalance", label: "Volume Imbalance" },
      ]
    },
    {
      title: "Time & Price",
      items: [
        { key: "showKillZones", label: "Kill Zones (Sessions)" },
        { key: "showOpeningPrices", label: "Opening Price Lines" },
        { key: "showIRPs", label: "PDH/PDL Lines" },
        { key: "showOTE", label: "OTE Levels" },
      ]
    },
    {
      title: "Projections",
      items: [
        { key: "showSDLevels", label: "Standard Deviation Levels" },
      ]
    },
    {
      title: "Advanced ICT Vol 2",
      items: [
        { key: "showNWOG", label: "NWOG (Weekly Gap)" },
        { key: "showNDOG", label: "NDOG (Daily Gap)" },
        { key: "showTrendlineLiquidity", label: "Trendline Liquidity Traps" },
        { key: "showBPR", label: "Balanced Price Ranges (BPR)" },
        { key: "show2022Model", label: "2022 Entry Model" },
        { key: "showOPR", label: "Opening Price Range (OPR)" },
        { key: "showConfluenceZones", label: "Hybrid Confluence Zones" },
        { key: "showInstitutionalCandles", label: "Institutional Candles" },
        { key: "showWeeklyProfile", label: "Weekly Profile Labels" },
        { key: "showQuarterlyTheory", label: "Quarterly Theory" },
        { key: "showPositionScaling", label: "Position Scaling Levels" },
      ]
    },
    {
      title: "Umar Punjabi Gold Strategy",
      items: [
        { key: "showUmarPunjabi", label: "Enable Umar Punjabi Signals" },
        { key: "showAsiaSessions", label: "Show Asia Session Ranges" },
        { key: "showPreLondonWindow", label: "Show Pre-London Window" },
        { key: "showLondonEntryWindow", label: "Show London Entry Window" },
        { key: "skipMondaysUP", label: "Skip Mondays (Filter)" },
      ]
    },
    {
      title: "200 EMA Polarity Strategy",
      items: [
        { key: "show200EMA", label: "Show 200 EMA Line" },
        { key: "show200EMACrosses", label: "Show EMA Crosses" },
        { key: "show200EMAPullbacks", label: "Show Pullback Entries" },
        { key: "show200EMARangeBreaks", label: "Show Range Break Entries" },
      ]
    }
  ];

  return (
    <div className="container mx-auto px-4 pt-4">
      <Accordion type="single" collapsible>
        <AccordionItem value="item-1" className="border-none">
          <Card className="overflow-hidden">
            {/* Header with title and action buttons */}
            <div className="px-6 py-4 bg-card/50 rounded-t-lg border-b">
              <div className="flex items-center justify-between w-full">
                <h3 className="text-lg font-semibold">Strategy Visibility Settings</h3>
                <div className="flex gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDrawingsVisibility(true)}
                    className="text-xs"
                  >
                    Show Drawings
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDrawingsVisibility(false)}
                    className="text-xs text-destructive hover:text-destructive"
                  >
                    Hide Drawings
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={resetToDefaults}
                    className="text-xs"
                  >
                    Reset All
                  </Button>
                </div>
              </div>
            </div>

            <AccordionTrigger className="px-6 py-3 text-sm font-medium hover:no-underline">
              Toggle Strategies
            </AccordionTrigger>
            <AccordionContent asChild>
              <div className="px-6 pb-6 border-t">
                {/* Signals Toggle - PROMINENT */}
                <div className="py-4 border-b mb-4 bg-muted/30 -mx-6 px-6 flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="showSignals"
                      checked={config.showSignals}
                      onCheckedChange={() => toggleStrategy('showSignals')}
                    />
                    <Label htmlFor="showSignals" className="font-bold cursor-pointer text-base text-primary">
                      Show Buy/Sell Signals Overlay
                    </Label>
                  </div>
                  <span className="text-xs text-muted-foreground mr-4">
                    Signals remain visible even if drawings are hidden
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-2">
                  {categories.map(category => (
                    <div key={category.title} className="space-y-3">
                      <h4 className="font-semibold text-sm text-primary border-b pb-1">
                        {category.title}
                      </h4>
                      <div className="space-y-2">
                        {category.items.map(item => (
                          <div key={item.key} className="flex items-center space-x-2">
                            <Checkbox
                              id={item.key}
                              checked={config[item.key]}
                              onCheckedChange={() => toggleStrategy(item.key)}
                            />
                            <Label
                              htmlFor={item.key}
                              className="font-normal cursor-pointer text-sm"
                            >
                              {item.label}
                            </Label>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </AccordionContent>
          </Card>
        </AccordionItem>
      </Accordion>
    </div>
  );
}
