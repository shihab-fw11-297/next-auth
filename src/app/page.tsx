// @ts-nocheck
"use client"
import React, { useState, useCallback } from 'react';
import { subDays } from 'date-fns';
import { TopBar } from '@/components/TopBar';
import { StrategySettings } from '@/components/StrategySettings';

import { ChartContainer } from '@/components/ChartContainer';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import ToolsPanel from "@/components/ToolsPanel";


const availableTimeframes = ['1m', '5m', '15m', '1h', '4h', '1D'];

function TimeframeSettings({ timeframes, setTimeframes }) {
  const handleTimeframeChange = (index, value) => {
    const newTimeframes = [...timeframes];
    newTimeframes[index] = value;
    setTimeframes(newTimeframes);
  };

  return (
    <div className="container mx-auto px-4 pt-4">
      <Accordion type="single" collapsible>
        <AccordionItem value="item-1" className="border-none">
          <Card className="overflow-hidden">
            <AccordionTrigger className="px-6 py-4 text-lg font-semibold bg-card/50 hover:no-underline rounded-t-lg">
              Timeframe Settings
            </AccordionTrigger>
            <AccordionContent asChild>
              <div className="px-6 pb-6 border-t">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6">
                  {timeframes.map((tf, index) => (
                    <div key={index} className="space-y-2">
                      <Label htmlFor={`timeframe-chart-${index + 1}`}>{`Chart ${index + 1} Timeframe`}</Label>
                      <Select
                        value={tf}
                        onValueChange={(value) => handleTimeframeChange(index, value)}
                      >
                        <SelectTrigger id={`timeframe-chart-${index + 1}`}>
                          <SelectValue placeholder="Select Timeframe" />
                        </SelectTrigger>
                        <SelectContent>
                          {availableTimeframes.map(t => (
                            <SelectItem key={t} value={t}>{t}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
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


export default function HomePage() {
  const [symbol, setSymbol] = useState('XAUUSD');
  const [dateRange, setDateRange] = useState({
    from: undefined,
    to: undefined,
  });

  React.useEffect(() => {
    setDateRange({
      from: subDays(new Date(), 30),
      to: new Date(),
    });
  }, []);
  const [timeframes, setTimeframes] = useState(['1h', '4h', '1D']);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleRefresh = useCallback(() => {
    setRefreshKey(prev => prev + 1);
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <TopBar
        symbol={symbol}
        setSymbol={setSymbol}
        dateRange={dateRange}
        setDateRange={setDateRange}
        onRefresh={handleRefresh}
      />

      <main className="flex-grow">
        <StrategySettings />

        <TimeframeSettings timeframes={timeframes} setTimeframes={setTimeframes} />


        <div className="container mx-auto px-4 py-4">
          <Tabs defaultValue={timeframes[0]} className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              {timeframes.map((tf) => (
                <TabsTrigger key={tf} value={tf}>Chart ({tf})</TabsTrigger>
              ))}
            </TabsList>
            {timeframes.map((tf, index) => (
              <TabsContent key={tf} value={tf}>
                <ChartContainer
                  chartId={(index + 1).toString()}
                  initialTimeframe={tf}
                  symbol={symbol}
                  dateRange={dateRange}
                  refreshKey={refreshKey}
                  onRefresh={handleRefresh}
                />
              </TabsContent>
            ))}
          </Tabs>
        </div>
      </main>
    </div>
  );
}
