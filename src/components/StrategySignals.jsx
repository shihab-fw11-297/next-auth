// @ts-nocheck
"use client";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Download, ArrowUp, ArrowDown, Minus } from "lucide-react";

export function StrategySignals({ smcData, currentPrice }) {
  const activeFVGs = smcData?.fvgs?.filter(f => !f.mitigated) || [];
  const activeOBs = smcData?.obs?.filter(o => !o.mitigated && !o.invalidated) || [];

  // New Lists
  const activeIFVGs = smcData?.ifvgs || [];
  const mitigationBlocks = smcData?.mitigationBlocks || [];

  const signals = smcData?.signals || [];

  // Determine bias based on last swing structure
  let bias = "Neutral";
  if (smcData?.swings?.length >= 4) {
    const recentHighs = smcData.swings.filter(s => s.type === 'high').slice(-2);
    const recentLows = smcData.swings.filter(s => s.type === 'low').slice(-2);

    if (recentHighs.length === 2 && recentLows.length === 2) {
      if (recentHighs[1].price > recentHighs[0].price && recentLows[1].price > recentLows[0].price) {
        bias = "Bullish";
      } else if (recentHighs[1].price < recentHighs[0].price && recentLows[1].price < recentLows[0].price) {
        bias = "Bearish";
      }
    }
  }

  return (
    <div className="container mx-auto px-4 pt-4">
      <Accordion type="single" collapsible defaultValue="item-1">
        <AccordionItem value="item-1" className="border-none">
          <Card className="overflow-hidden">
            <AccordionTrigger className="px-6 py-4 text-lg font-semibold bg-card/50 hover:no-underline rounded-t-lg">
              <div className="flex items-center gap-4">
                <span>Strategy Signals</span>
                {bias === "Bullish" && <Badge className="bg-green-600">Bullish Bias</Badge>}
                {bias === "Bearish" && <Badge className="bg-red-600">Bearish Bias</Badge>}
                {bias === "Neutral" && <Badge variant="outline">Neutral Bias</Badge>}
                {signals.length > 0 && <Badge variant="secondary" className="animate-pulse">{signals.length} New Setup(s)</Badge>}
              </div>
            </AccordionTrigger>
            <AccordionContent asChild>
              <div className="px-6 pb-6 border-t pt-6 bg-card/10">

                {/* Advanced Setups Section */}
                {signals.length > 0 && (
                  <div className="mb-8">
                    <h4 className="font-medium text-sm text-muted-foreground uppercase mb-4">Detected Setups</h4>
                    <div className="grid grid-cols-1 gap-4">
                      {signals.map((sig, i) => (
                        <div key={i} className={`p-4 rounded-md border flex flex-col md:flex-row gap-4 justify-between items-start md:items-center ${sig.type === 'buy' ? 'bg-green-500/5 border-green-500/20' : 'bg-red-500/5 border-red-500/20'}`}>
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <Badge variant={sig.type === 'buy' ? 'default' : 'destructive'}>{sig.strategy}</Badge>
                              <span className="text-sm font-mono text-muted-foreground">{sig.timeframe}</span>
                            </div>
                            <p className="text-sm font-medium">{sig.explanation}</p>
                          </div>
                          <div className="text-right whitespace-nowrap">
                            <div className={`text-lg font-bold ${sig.type === 'buy' ? 'text-green-500' : 'text-red-500'}`}>
                              {sig.type === 'buy' ? 'BUY' : 'SELL'} @ {sig.price.toFixed(4)}
                            </div>
                            <div className="text-xs text-muted-foreground">Signal Generated</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Active FVGs */}
                  <div className="space-y-4">
                    <h4 className="font-medium text-sm text-muted-foreground uppercase">Active Fair Value Gaps</h4>
                    {activeFVGs.length === 0 ? (
                      <p className="text-sm text-muted-foreground italic">No active FVGs detection.</p>
                    ) : (
                      <div className="space-y-2">
                        {activeFVGs.slice(-5).reverse().map((fvg, i) => (
                          <div key={i} className={`p-3 rounded-md border flex justify-between items-center ${fvg.type === 'bullish' ? 'bg-green-500/10 border-green-500/20' : 'bg-red-500/10 border-red-500/20'}`}>
                            <div className="flex items-center gap-2">
                              {fvg.type === 'bullish' ? <ArrowUp className="h-4 w-4 text-green-500" /> : <ArrowDown className="h-4 w-4 text-red-500" />}
                              <span className="font-medium">{fvg.type === 'bullish' ? 'Bullish' : 'Bearish'} FVG</span>
                            </div>
                            <div className="text-right text-sm">
                              <div className="font-mono">{fvg.top.toFixed(4)} - {fvg.bottom.toFixed(4)}</div>
                              <div className="text-xs text-muted-foreground">Dist: {Math.abs(currentPrice - (fvg.top + fvg.bottom) / 2).toFixed(4)}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Active Order Blocks */}
                  <div className="space-y-4">
                    <h4 className="font-medium text-sm text-muted-foreground uppercase">Active Order Blocks</h4>
                    {activeOBs.length === 0 ? (
                      <p className="text-sm text-muted-foreground italic">No active Order Blocks detected.</p>
                    ) : (
                      <div className="space-y-2">
                        {activeOBs.slice(-5).reverse().map((ob, i) => (
                          <div key={i} className={`p-3 rounded-md border flex justify-between items-center ${ob.type === 'bullish' ? 'bg-green-500/10 border-green-500/20' : 'bg-red-500/10 border-red-500/20'}`}>
                            <div className="flex items-center gap-2">
                              {ob.type === 'bullish' ? <ArrowUp className="h-4 w-4 text-green-500" /> : <ArrowDown className="h-4 w-4 text-red-500" />}
                              <span className="font-medium">{ob.type === 'bullish' ? 'Bullish' : 'Bearish'} OB</span>
                            </div>
                            <div className="text-right text-sm">
                              <div className="font-mono">{ob.bottom.toFixed(4)} - {ob.top.toFixed(4)}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Inversion FVGs */}
                  <div className="space-y-4">
                    <h4 className="font-medium text-sm text-muted-foreground uppercase">Inversion FVGs</h4>
                    {activeIFVGs.length === 0 ? (
                      <p className="text-sm text-muted-foreground italic">No Inversion FVGs detected.</p>
                    ) : (
                      <div className="space-y-2">
                        {activeIFVGs.slice(-3).reverse().map((fvg, i) => (
                          <div key={i} className={`p-3 rounded-md border dashed border-2 flex justify-between items-center ${fvg.type === 'bullish' ? 'bg-green-500/5 border-green-500/30' : 'bg-red-500/5 border-red-500/30'}`}>
                            <div className="flex items-center gap-2">
                              <Minus className="h-4 w-4 text-muted-foreground" />
                              <span className="font-medium">{fvg.type === 'bullish' ? 'Bullish' : 'Bearish'} IFVG</span>
                            </div>
                            <div className="text-right text-sm">
                              <div className="font-mono">{fvg.top.toFixed(4)} - {fvg.bottom.toFixed(4)}</div>
                              <div className="text-xs text-muted-foreground">Flipped Polarity</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Mitigation Blocks */}
                  <div className="space-y-4">
                    <h4 className="font-medium text-sm text-muted-foreground uppercase">Mitigation Blocks</h4>
                    {mitigationBlocks.length === 0 ? (
                      <p className="text-sm text-muted-foreground italic">No Mitigation Blocks detected.</p>
                    ) : (
                      <div className="space-y-2">
                        {mitigationBlocks.slice(-3).reverse().map((mb, i) => (
                          <div key={i} className={`p-3 rounded-md border flex justify-between items-center ${mb.type === 'bullish' ? 'bg-blue-500/10 border-blue-500/20' : 'bg-orange-500/10 border-orange-500/20'}`}>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-xs px-1 border rounded">MB</span>
                              <span className="font-medium">{mb.type === 'bullish' ? 'Bullish' : 'Bearish'} Mitigation</span>
                            </div>
                            <div className="text-right text-sm">
                              <div className="font-mono">{mb.bottom.toFixed(4)} - {mb.top.toFixed(4)}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                </div>

                <div className="mt-6 flex justify-end">
                  <Button variant="outline">
                    <Download className="mr-2 h-4 w-4" />
                    Export Analysis
                  </Button>
                </div>
              </div>
            </AccordionContent>
          </Card>
        </AccordionItem>
      </Accordion>
    </div>
  );
}
