"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type TeamMembersFiltersProps = {
  startDate: string;
  endDate: string;
  counselorName: string;
  counselorOptions: string[];
  loading: boolean;
  onStartDateChange: (value: string) => void;
  onEndDateChange: (value: string) => void;
  onCounselorNameChange: (value: string) => void;
  onApply: () => void;
};

const TeamMembersFilters = ({
  startDate,
  endDate,
  counselorName,
  counselorOptions,
  loading,
  onStartDateChange,
  onEndDateChange,
  onCounselorNameChange,
  onApply,
}: TeamMembersFiltersProps) => {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
      <div>
        <label className="mb-1 block text-sm font-medium">Start Date</label>
        <Input
          type="date"
          value={startDate}
          onChange={(e) => onStartDateChange(e.target.value)}
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">End Date</label>
        <Input
          type="date"
          value={endDate}
          onChange={(e) => onEndDateChange(e.target.value)}
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Employee Name</label>
        <Select value={counselorName} onValueChange={onCounselorNameChange}>
          <SelectTrigger>
            <SelectValue placeholder="Select employee" />
          </SelectTrigger>
          <SelectContent>
            {counselorOptions.map((name) => (
              <SelectItem key={name} value={name}>
                {name === "all" ? "All" : name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex items-end">
        <Button className="w-full" onClick={onApply} disabled={loading}>
          {loading ? "Loading..." : "Apply Filters"}
        </Button>
      </div>
    </div>
  );
};

export default TeamMembersFilters;
