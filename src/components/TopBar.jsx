// @ts-nocheck
"use client";

import React from 'react';
import { RefreshCw, Calendar as CalendarIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

const symbols = ["XAUUSD", "EURUSD", "GBPUSD", "USDJPY", "AUDUSD", "USDCAD"];

import 'react-date-range/dist/styles.css'; // main style file
import 'react-date-range/dist/theme/default.css'; // theme css file
import { DateRangePicker as ReactDateRangePicker } from 'react-date-range';

function DateRangePicker({ dateRange, setDateRange }) {
  const [open, setOpen] = React.useState(false);

  const handleSelect = (ranges) => {
    const { selection } = ranges;
    // Map internal react-date-range state to our app's { from, to } structure
    setDateRange({
      from: selection.startDate,
      to: selection.endDate
    });
  };

  // Construct the selection object for react-date-range
  const selectionRange = {
    startDate: dateRange?.from || new Date(),
    endDate: dateRange?.to || new Date(),
    key: 'selection',
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id="date"
          variant={"outline"}
          className={cn(
            "w-full sm:w-[300px] justify-start text-left font-normal",
            !dateRange?.from && "text-muted-foreground"
          )}
        >
          <CalendarIcon className="mr-2 h-4 w-4" />
          {dateRange?.from ? (
            dateRange?.to ? (
              <>
                {format(dateRange.from, "LLL dd, y")} -{" "}
                {format(dateRange.to, "LLL dd, y")}
              </>
            ) : (
              format(dateRange.from, "LLL dd, y")
            )
          ) : (
            <span>Pick a date range</span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <div className="p-2 bg-background border rounded-md">
          <ReactDateRangePicker
            ranges={[selectionRange]}
            onChange={handleSelect}
            months={2}
            direction="horizontal"
            rangeColors={['#262626']} // customize color if needed, maybe to match theme
          />
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function TopBar({ symbol, setSymbol, dateRange, setDateRange, onRefresh }) {
  const [isRefreshing, setIsRefreshing] = React.useState(false);

  const handleSymbolChange = (newSymbol) => {
    setSymbol(newSymbol);
  };

  const handleRefreshClick = () => {
    setIsRefreshing(true);
    onRefresh();
    setTimeout(() => setIsRefreshing(false), 1000);
  }

  return (
    <div className="sticky top-0 z-30 bg-background/80 backdrop-blur-sm border-b">
      <div className="container mx-auto px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-headline font-bold text-primary">CandelView Pro</h1>
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground hidden sm:inline">Symbol:</span>
              <Select value={symbol} onValueChange={handleSymbolChange}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Select Symbol" />
                </SelectTrigger>
                <SelectContent>
                  {symbols.map(s => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <DateRangePicker dateRange={dateRange} setDateRange={setDateRange} />

            <Button onClick={handleRefreshClick} disabled={isRefreshing} size="icon" className="sm:size-auto sm:px-4">
              <RefreshCw className={cn("h-4 w-4", isRefreshing && "animate-spin")} />
              <span className="ml-2 hidden sm:inline">{isRefreshing ? 'Loading...' : 'Refresh'}</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
