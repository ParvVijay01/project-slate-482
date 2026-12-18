"use client";

import React from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LayoutGrid, UserCog } from "lucide-react";
import { CompactTeamAttendance } from "./CompactTeamAttendance";
import { SingleEmployeeAttendanceView } from "./SingleEmployeeAttendanceView";

export function ReporteeAttendance() {
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Reportee Attendance</h2>

      <Tabs defaultValue="compact">
        <TabsList>
          <TabsTrigger value="compact" className="flex items-center gap-2">
            <LayoutGrid className="h-4 w-4" />
            Compact View
          </TabsTrigger>
          <TabsTrigger value="single" className="flex items-center gap-2">
            <UserCog className="h-4 w-4" />
            Single View &amp; Regularize
          </TabsTrigger>
        </TabsList>

        <TabsContent value="compact">
          <CompactTeamAttendance />
        </TabsContent>
        <TabsContent value="single">
          <SingleEmployeeAttendanceView />
        </TabsContent>
      </Tabs>
    </div>
  );
}
