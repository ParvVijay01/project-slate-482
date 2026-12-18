"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import {
  getBDTeamMembers,
  getBDTeamCount,
  getBDTeamLeads,
} from "@/server/sessions";
import TeamMembersFilters from "./TeamMembersFilters";
import TeamMembersSummaryTable from "./TeamMembersSummaryTable";
import TeamMemberLeadsPage from "./TeamMemberLeadsPage";
import { DEFAULT_PAGE_SIZE } from "./constants";
import {
  BDTeamMembersListResponse,
  LeadItem,
  LeadsPagination,
  TeamMemberCountRow,
  TeamMemberLeadsResponse,
  TeamMembersCountResponse,
} from "./types";

const getToday = () => new Date().toISOString().split("T")[0];

const parseNumber = (value: unknown): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const parseTeamMembers = (response: BDTeamMembersListResponse): string[] => {
  const names =
    response?.data
      ?.map((member) => (member?.name || "").trim())
      .filter((name) => Boolean(name)) || [];

  return ["all", ...new Set(names)];
};

const parseCountResponse = (response: TeamMembersCountResponse) => {
  const source = response?.data as any;

  const normalizedMembers: TeamMemberCountRow[] =
    (Array.isArray(source?.members) &&
      source.members.map((member: any) => ({
        counselorName: member?.counselorName || "Unknown",
        totalLeads: parseNumber(member?.count),
      }))) ||
    [];

  if (normalizedMembers.length) {
    return {
      rows: normalizedMembers,
      totalLeads: parseNumber(source?.totalLeads),
    };
  }

  const rowsSource =
    (Array.isArray(source?.teamSummary) && source.teamSummary) ||
    (Array.isArray(source?.countSummary) && source.countSummary) ||
    (Array.isArray(source?.rows) && source.rows) ||
    (Array.isArray(source?.counts) && source.counts) ||
    [];

  const fallbackRows = rowsSource.map((row: any) => {
    return {
      counselorName:
        row?.counselorName || row?.memberName || row?.employeeName || "Unknown",
      totalLeads: parseNumber(row?.totalLeads || row?.count || row?.totalCount),
    };
  });

  return {
    rows: fallbackRows,
    totalLeads:
      parseNumber(source?.totalLeads) ||
      fallbackRows.reduce(
        (acc: number, row: TeamMemberCountRow) => acc + row.totalLeads,
        0,
      ),
  };
};

const TeamMembers = () => {
  const { toast } = useToast();

  const [startDate, setStartDate] = useState<string>(getToday());
  const [endDate, setEndDate] = useState<string>(getToday());
  const [counselorName, setCounselorName] = useState<string>("all");
  const [counselorOptions, setCounselorOptions] = useState<string[]>(["all"]);

  const [loadingCount, setLoadingCount] = useState<boolean>(false);
  const [countRows, setCountRows] = useState<TeamMemberCountRow[]>([]);
  const [totalLeads, setTotalLeads] = useState<number>(0);

  const [showLeadsPage, setShowLeadsPage] = useState<boolean>(false);
  const [activeCounselor, setActiveCounselor] = useState<string>("");
  const [leadsLoading, setLeadsLoading] = useState<boolean>(false);
  const [leads, setLeads] = useState<LeadItem[]>([]);
  const [leadsPagination, setLeadsPagination] =
    useState<LeadsPagination | null>(null);

  const validateDateRange = () => {
    if (!startDate || !endDate) {
      toast({
        title: "Invalid date range",
        description: "Please select both start date and end date.",
        variant: "destructive",
      });
      return false;
    }

    if (startDate > endDate) {
      toast({
        title: "Invalid date range",
        description: "Start date cannot be after end date.",
        variant: "destructive",
      });
      return false;
    }

    return true;
  };

  const fetchCountData = async () => {
    if (!validateDateRange()) {
      return;
    }

    setLoadingCount(true);
    try {
      const response: TeamMembersCountResponse = await getBDTeamCount(
        startDate,
        endDate,
        counselorName,
      );

      if (!response?.success) {
        toast({
          title: "Unable to fetch enquiry counts",
          description:
            response?.message || "The server returned an invalid response.",
          variant: "destructive",
        });
        setCountRows([]);
        return;
      }

      const parsed = parseCountResponse(response);
      setCountRows(parsed.rows);
      setTotalLeads(parsed.totalLeads);
    } catch (error: any) {
      toast({
        title: "Failed to fetch enquiry counts",
        description:
          error?.response?.data?.message ||
          "An error occurred while fetching data.",
        variant: "destructive",
      });
      setCountRows([]);
      setTotalLeads(0);
    } finally {
      setLoadingCount(false);
    }
  };

  const fetchTeamMembers = async () => {
    try {
      const response: BDTeamMembersListResponse = await getBDTeamMembers();

      if (!response?.success) {
        toast({
          title: "Unable to fetch BD team members",
          description:
            response?.message || "The server returned an invalid response.",
          variant: "destructive",
        });
        setCounselorOptions(["all"]);
        setCounselorName("all");
        return;
      }

      const options = parseTeamMembers(response);
      setCounselorOptions(options);

      if (!options.includes(counselorName)) {
        setCounselorName("all");
      }
    } catch (error: any) {
      toast({
        title: "Failed to fetch BD team members",
        description:
          error?.response?.data?.message ||
          "An error occurred while fetching team members.",
        variant: "destructive",
      });
      setCounselorOptions(["all"]);
      setCounselorName("all");
    }
  };

  const fetchLeads = async (memberName: string, page: number = 1) => {
    if (!validateDateRange()) {
      return;
    }

    setLeadsLoading(true);
    try {
      const response: TeamMemberLeadsResponse = await getBDTeamLeads({
        startDate,
        endDate,
        counselorName: memberName,
        page,
        limit: DEFAULT_PAGE_SIZE,
      });

      if (!response?.success) {
        toast({
          title: "Unable to fetch leads",
          description:
            response?.message || "The server returned an invalid response.",
          variant: "destructive",
        });
        setLeads([]);
        setLeadsPagination(null);
        return;
      }

      setLeads(response?.data?.leads || []);
      setLeadsPagination(response?.data?.pagination || null);
    } catch (error: any) {
      toast({
        title: "Failed to fetch leads",
        description:
          error?.response?.data?.message ||
          "An error occurred while fetching leads.",
        variant: "destructive",
      });
      setLeads([]);
      setLeadsPagination(null);
    } finally {
      setLeadsLoading(false);
    }
  };

  const handleViewMore = async (memberName: string) => {
    setActiveCounselor(memberName);
    setShowLeadsPage(true);
    await fetchLeads(memberName, 1);
  };

  const handleBackToMembers = () => {
    setShowLeadsPage(false);
    setLeads([]);
    setLeadsPagination(null);
  };

  const handlePreviousPage = async () => {
    if (
      !leadsPagination ||
      !activeCounselor ||
      leadsPagination.currentPage <= 1
    ) {
      return;
    }
    await fetchLeads(activeCounselor, leadsPagination.currentPage - 1);
  };

  const handleNextPage = async () => {
    if (
      !leadsPagination ||
      !activeCounselor ||
      leadsPagination.currentPage >= leadsPagination.totalPages
    ) {
      return;
    }
    await fetchLeads(activeCounselor, leadsPagination.currentPage + 1);
  };

  const totals = useMemo(() => {
    return {
      totalMembers: countRows.length,
      totalLeads,
    };
  }, [countRows, totalLeads]);

  useEffect(() => {
    fetchTeamMembers();
    fetchCountData();
  }, []);

  if (showLeadsPage) {
    return (
      <TeamMemberLeadsPage
        counselorName={activeCounselor}
        startDate={startDate}
        endDate={endDate}
        loading={leadsLoading}
        leads={leads}
        pagination={leadsPagination}
        onBack={handleBackToMembers}
        onPreviousPage={handlePreviousPage}
        onNextPage={handleNextPage}
      />
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>BD Team Members</CardTitle>
          <CardDescription>
            Fetch enquiry count by date range and counselor name.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <TeamMembersFilters
            startDate={startDate}
            endDate={endDate}
            counselorName={counselorName}
            counselorOptions={counselorOptions}
            loading={loadingCount}
            onStartDateChange={setStartDate}
            onEndDateChange={setEndDate}
            onCounselorNameChange={setCounselorName}
            onApply={fetchCountData}
          />
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Employees</CardDescription>
            <CardTitle className="text-3xl">{totals.totalMembers}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Leads</CardDescription>
            <CardTitle className="text-3xl">{totals.totalLeads}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Enquiry Data</CardTitle>
          <CardDescription>
            Click View More to fetch detailed leads for each employee.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loadingCount ? (
            <div className="flex items-center justify-center py-10 text-muted-foreground">
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              Loading enquiry count data...
            </div>
          ) : (
            <TeamMembersSummaryTable
              rows={countRows}
              onViewMore={handleViewMore}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default TeamMembers;
