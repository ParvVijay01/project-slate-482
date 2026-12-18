"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Loader2, RefreshCcw, Users } from "lucide-react";
import { getBDTeamSummary } from "@/server/sessions";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";

type EnquiryOutcomeBreakdown = {
  "WALK_IN TO THE CENTER": number;
  "NOT WALKING IN TO THE CENTER": number;
  "N/A": number;
};

type TeamSummaryRow = {
  counselorName: string;
  totalLeads: number;
  percentageShare: number;
  enquiryOutcomeBreakdown: EnquiryOutcomeBreakdown;
};

type BDTeamSummaryData = {
  totalLeads: number;
  dateRange: {
    startDate: string;
    endDate: string;
  };
  teamSummary: TeamSummaryRow[];
};

type BDTeamSummaryResponse = {
  success: boolean;
  data: BDTeamSummaryData;
  message?: string;
};

const getToday = () => new Date().toISOString().split("T")[0];

const formatPercent = (value: number) => `${value.toFixed(2)}%`;

const BDStats = () => {
  const { toast } = useToast();

  const [startDate, setStartDate] = useState<string>(getToday());
  const [endDate, setEndDate] = useState<string>(getToday());
  const [loading, setLoading] = useState<boolean>(false);
  const [summary, setSummary] = useState<BDTeamSummaryData | null>(null);

  const fetchSummary = async (rangeStartDate: string, rangeEndDate: string) => {
    if (!rangeStartDate || !rangeEndDate) {
      toast({
        title: "Invalid date range",
        description: "Please select both start and end date.",
        variant: "destructive",
      });
      return;
    }

    if (rangeStartDate > rangeEndDate) {
      toast({
        title: "Invalid date range",
        description: "Start date cannot be after end date.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const response: BDTeamSummaryResponse = await getBDTeamSummary(
        rangeStartDate,
        rangeEndDate,
      );

      if (!response?.success) {
        toast({
          title: "Unable to fetch BD stats",
          description:
            response?.message || "The server returned an unexpected response.",
          variant: "destructive",
        });
        setSummary(null);
        return;
      }

      setSummary(response.data);
    } catch (error: any) {
      toast({
        title: "Failed to fetch BD stats",
        description:
          error?.response?.data?.message ||
          "An error occurred while fetching the BD team summary.",
        variant: "destructive",
      });
      setSummary(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSummary(startDate, endDate);
  }, []);

  const totalCounselors = summary?.teamSummary.length ?? 0;

  const walkInTotals = useMemo(() => {
    if (!summary) {
      return {
        walkIn: 0,
        notWalkIn: 0,
        na: 0,
      };
    }

    return summary.teamSummary.reduce(
      (acc, row) => {
        acc.walkIn += row.enquiryOutcomeBreakdown["WALK_IN TO THE CENTER"] || 0;
        acc.notWalkIn +=
          row.enquiryOutcomeBreakdown["NOT WALKING IN TO THE CENTER"] || 0;
        acc.na += row.enquiryOutcomeBreakdown["N/A"] || 0;
        return acc;
      },
      {
        walkIn: 0,
        notWalkIn: 0,
        na: 0,
      },
    );
  }, [summary]);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>BD Team Statistics</CardTitle>
          <CardDescription>
            Enquiry summary by counselor for selected dates.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <div>
              <label className="mb-1 block text-sm font-medium">
                Start Date
              </label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">End Date</label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
            <div className="md:col-span-2 flex items-end">
              <Button
                onClick={() => fetchSummary(startDate, endDate)}
                disabled={loading}
                className="w-full md:w-auto"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading
                  </>
                ) : (
                  <>
                    <RefreshCcw className="mr-2 h-4 w-4" /> Apply Filters
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {summary && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Total Leads</CardDescription>
              <CardTitle className="text-3xl">{summary.totalLeads}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Counselors</CardDescription>
              <CardTitle className="text-3xl flex items-center gap-2">
                <Users className="h-5 w-5" />
                {totalCounselors}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Walk-ins</CardDescription>
              <CardTitle className="text-3xl text-green-600">
                {walkInTotals.walkIn}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Not Walk-ins</CardDescription>
              <CardTitle className="text-3xl text-amber-600">
                {walkInTotals.notWalkIn}
              </CardTitle>
            </CardHeader>
          </Card>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Team Summary</CardTitle>
          <CardDescription>
            {summary
              ? `${summary.dateRange.startDate} to ${summary.dateRange.endDate}`
              : "No data loaded"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-10 text-muted-foreground">
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              Fetching BD team summary...
            </div>
          ) : summary?.teamSummary?.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Counselor</TableHead>
                  <TableHead className="text-right">Total Leads</TableHead>
                  <TableHead className="text-right">Share</TableHead>
                  <TableHead className="text-right">Walk-in</TableHead>
                  <TableHead className="text-right">Not Walk-in</TableHead>
                  <TableHead className="text-right">N/A</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {summary.teamSummary.map((row) => (
                  <TableRow key={row.counselorName}>
                    <TableCell className="font-medium">
                      {row.counselorName}
                    </TableCell>
                    <TableCell className="text-right">
                      {row.totalLeads}
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge variant="secondary">
                        {formatPercent(row.percentageShare)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right text-green-700 font-medium">
                      {row.enquiryOutcomeBreakdown["WALK_IN TO THE CENTER"]}
                    </TableCell>
                    <TableCell className="text-right text-amber-700 font-medium">
                      {
                        row.enquiryOutcomeBreakdown[
                          "NOT WALKING IN TO THE CENTER"
                        ]
                      }
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground font-medium">
                      {row.enquiryOutcomeBreakdown["N/A"]}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="py-8 text-center text-muted-foreground">
              No BD stats found for the selected date range.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default BDStats;
