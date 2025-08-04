import React, { useState } from 'react';
import { Calendar } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { format, startOfDay, endOfDay, startOfWeek, endOfWeek, startOfMonth, endOfMonth, subDays } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { DateRange } from 'react-day-picker';

interface DateRangeFilterProps {
  onDateRangeChange: (startDate: Date | null, endDate: Date | null) => void;
  className?: string;
}

export function DateRangeFilter({ onDateRangeChange, className }: DateRangeFilterProps) {
  const [selectedPreset, setSelectedPreset] = useState<string>('all');
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const [isOpen, setIsOpen] = useState(false);

  const presets = [
    { value: 'all', label: '全部' },
    { value: 'today', label: '今日' },
    { value: 'week', label: '本周' },
    { value: 'month', label: '本月' },
    { value: '15days', label: '近15天' },
    { value: 'custom', label: '自定义' },
  ];

  const handlePresetChange = (preset: string) => {
    setSelectedPreset(preset);
    
    const now = new Date();
    let start: Date | null = null;
    let end: Date | null = null;

    switch (preset) {
      case 'today':
        start = startOfDay(now);
        end = endOfDay(now);
        break;
      case 'week':
        start = startOfWeek(now, { weekStartsOn: 1 });
        end = endOfWeek(now, { weekStartsOn: 1 });
        break;
      case 'month':
        start = startOfMonth(now);
        end = endOfMonth(now);
        break;
      case '15days':
        start = startOfDay(subDays(now, 14));
        end = endOfDay(now);
        break;
      case 'all':
        start = null;
        end = null;
        break;
      case 'custom':
        // 打开日历选择器
        setIsOpen(true);
        return;
    }

    if (preset !== 'custom') {
      setDateRange(start && end ? { from: start, to: end } : undefined);
      onDateRangeChange(start, end);
    }
  };

  const handleDateRangeSelect = (range: DateRange | undefined) => {
    setDateRange(range);
    if (range?.from && range?.to) {
      onDateRangeChange(startOfDay(range.from), endOfDay(range.to));
      setIsOpen(false);
    }
  };

  const formatDateRange = () => {
    if (selectedPreset === 'custom' && dateRange?.from && dateRange?.to) {
      return `${format(dateRange.from, 'MM/dd', { locale: zhCN })} - ${format(dateRange.to, 'MM/dd', { locale: zhCN })}`;
    }
    return presets.find(p => p.value === selectedPreset)?.label || '全部';
  };

  return (
    <div className={cn("flex items-center gap-1", className)}>
      <Label className="text-xs text-gray-600 hidden md:inline-block">时间筛选:</Label>
      
      <div className="flex flex-wrap gap-1">
        {presets.map((preset) => (
          <Button
            key={preset.value}
            variant={selectedPreset === preset.value ? "default" : "outline"}
            size="sm"
            onClick={() => handlePresetChange(preset.value)}
            className={cn(
              "h-7 px-2 text-xs",
              selectedPreset === preset.value 
                ? "bg-amber-500 text-white hover:bg-amber-600" 
                : "bg-black/30 border-amber-500/30 text-amber-500 hover:bg-amber-500/20",
              preset.value === 'custom' && selectedPreset === 'custom' && "hidden"
            )}
          >
            {preset.label}
          </Button>
        ))}
      </div>

      {selectedPreset === 'custom' && (
        <Popover open={isOpen} onOpenChange={setIsOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className="h-7 px-2 text-xs bg-black/30 border-amber-500/30 text-amber-500 hover:bg-amber-500/20"
            >
              <Calendar className="mr-1 h-3 w-3" />
              {formatDateRange()}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <CalendarComponent
              mode="range"
              selected={dateRange}
              onSelect={handleDateRangeSelect}
              numberOfMonths={2}
              locale={zhCN}
            />
            <div className="flex justify-end gap-2 p-3 border-t">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setDateRange(undefined);
                  setSelectedPreset('all');
                  onDateRangeChange(null, null);
                  setIsOpen(false);
                }}
              >
                清除
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  if (dateRange?.from && dateRange?.to) {
                    handleDateRangeSelect(dateRange);
                  }
                }}
                disabled={!dateRange?.from || !dateRange?.to}
              >
                确定
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
}