"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Plus,
  FileText,
  Eye,
  Trash2,
  ArrowLeft,
  TrendingUp,
  TrendingDown,
  Pencil,
  UserPlus,
} from "lucide-react";
import { format } from "date-fns";
import TestReportBulkUpload from "./TestReportBulkUpload";
import DetailedAnalysisUpload from "./DetailedAnalysisUpload";
import SendTestResultSms from "./SendTestResultSms";
import { TestReportForm } from "./TestReportForm";
import toast from "react-hot-toast";
import {
  getDistinctTestNames,
  getTestsByName,
  deleteTestsByName,
  updateTestScore,
  deleteTestScoreById,
  addSingleTestReport,
  getAllBatchNames,
  getTestsByNameAndRollNumber,
} from "../../server/server";
import { useAppSelector } from "../redux/hooks";
import { RootState } from "../redux/store";

interface Subject {
  name: string;
  marks: number;
  _id: string;
}

interface TestReport {
  _id: string;
  rollNumber: number;
  student: string;
  father?: string;
  batch: string;
  name: string;
  subjects: Subject[];
  percentile?: number;
  total: number;
  rank?: number;
  date: string;
  createdAt?: string;
  updatedAt?: string;
}

interface TestNameData {
  testName: string;
  totalTests: number;
  date?: string;
}

interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export function TestReports() {
  // View state: 'list' for test names list, 'details' for individual test reports
  const [viewMode, setViewMode] = useState<"list" | "details">("list");
  const [selectedTestName, setSelectedTestName] = useState<string>("");

  // Test names list states
  const [testNames, setTestNames] = useState<TestNameData[]>([]);
  // const [selectedTestName, setSelectedTestName] = useState<TestNameData[]>([]);
  const [testNamesLoading, setTestNamesLoading] = useState(false);
  const [testNamesError, setTestNamesError] = useState<string | null>(null);
  const [testNamesPagination, setTestNamesPagination] = useState<Pagination>({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 0,
    hasNext: false,
    hasPrev: false,
  });

  // Test reports (by name) states
  const [testReports, setTestReports] = useState<TestReport[]>([]);
  const [testReportsLoading, setTestReportsLoading] = useState(false);
  const [testReportsError, setTestReportsError] = useState<string | null>(null);
  const [testReportsPagination, setTestReportsPagination] =
    useState<Pagination>({
      total: 0,
      page: 1,
      limit: 100,
      totalPages: 0,
      hasNext: false,
      hasPrev: false,
    });

  // Dialog states
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isAddResultDialogOpen, setIsAddResultDialogOpen] = useState(false);
  const [addResultTestName, setAddResultTestName] = useState<string>("");
  const [addResultTestDate, setAddResultTestDate] = useState<
    string | undefined
  >(undefined);
  const [selectedReport, setSelectedReport] = useState<TestReport | null>(null);
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [testToDelete, setTestToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Individual test score edit/delete states
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [reportToEdit, setReportToEdit] = useState<TestReport | null>(null);
  const [deleteScoreDialogOpen, setDeleteScoreDialogOpen] = useState(false);
  const [scoreToDelete, setScoreToDelete] = useState<TestReport | null>(null);
  const [isDeletingScore, setIsDeletingScore] = useState(false);

  const [rollNumberSearched, setIsRollNumberSearched] = useState(false);

  // search rollnumber
  const [searchRollNumber, setSearchRollNumber] = useState<number>(0);

  // Get batches for the form
  const [batches, setBatches] = useState<Array<{ _id: string; name: string }>>(
    [],
  );

  // Fetch distinct test names
  const fetchTestNames = async (page = 1) => {
    setTestNamesLoading(true);
    setTestNamesError(null);
    try {
      const response = await getDistinctTestNames(
        page,
        testNamesPagination.limit,
      );

      // console.log(response);

      if (response.success && response.data) {
        setTestNames(response.data);
        setTestNamesPagination(response.pagination);
      } else {
        setTestNames([]);
        setTestNamesError("No test data available");
      }
    } catch (error: any) {
      console.error("Error fetching test names:", error);
      setTestNamesError(
        error?.response?.data?.message || "Failed to load test names",
      );
      toast.error("Failed to load test names");
      setTestNames([]);
    } finally {
      setTestNamesLoading(false);
    }
  };

  const fetchTestsByNameAndRollNumber = async () => {
    setTestReportsLoading(true);
    setTestReportsError(null);
    setIsRollNumberSearched(true);
    try {
      if (!searchRollNumber) {
        toast.error("Please enter a valid roll number");
      }

      const response = await getTestsByNameAndRollNumber({
        testName: selectedTestName,
        rollNo: searchRollNumber,
      });

      // console.log(response);

      // if (response.success && response.data) {
      // console.log(new Array(response.data));

      setTestReports(new Array(response.data));
      // console.log(testReports);

      setTestReportsPagination({
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 0,
        hasNext: false,
        hasPrev: false,
      });
      // } else {
      // setTestReports([]);
      // setTestReportsError("No test reports found");
      // }
    } catch (error: any) {
      console.error("Error fetching test reports:", error);
      setTestReportsError(
        error?.response?.data?.message || "Failed to load test reports",
      );
      toast.error(
        error?.response?.data?.message || "Failed to load test reports",
      );
      setTestReports([]);
    } finally {
      setTestReportsLoading(false);
    }
  };

  // Fetch tests by name
  const fetchTestsByName = async (testName: string, page = 1) => {
    setTestReportsLoading(true);
    setTestReportsError(null);
    setSearchRollNumber(0);
    setIsRollNumberSearched(false);
    try {
      const response = await getTestsByName(
        testName,
        page,
        testReportsPagination.limit,
        onlyAbsentFilter,
      );

      if (response.success && response.data) {
        setTestReports(response.data);
        setTestReportsPagination(response.pagination);
      } else {
        setTestReports([]);
        setTestReportsError("No test reports found");
      }
    } catch (error: any) {
      console.error("Error fetching test reports:", error);
      setTestReportsError(
        error?.response?.data?.message || "Failed to load test reports",
      );
      toast.error("Failed to load test reports");
      setTestReports([]);
    } finally {
      setTestReportsLoading(false);
    }
  };

  // onlyAbsent filter: true => show only absent, false => show only present
  const [onlyAbsentFilter, setOnlyAbsentFilter] = useState<boolean | undefined>(
    undefined,
  );

  // Fetch batch names
  const fetchBatchNames = async () => {
    try {
      const batchNames = await getAllBatchNames();
      // Filter out "ALL" and map to the format expected by the form
      const filteredBatches = batchNames
        .filter((name: string) => name.toUpperCase() !== "ALL")
        .map((name: string, index: number) => ({
          _id: `batch-${index}`,
          name: name,
        }));
      setBatches(filteredBatches);
    } catch (error) {
      console.error("Error fetching batch names:", error);
      // Don't show error toast, just use empty array as fallback
      setBatches([]);
    }
  };

  // Initial load - fetch test names
  useEffect(() => {
    fetchTestNames(1);
    fetchBatchNames();
    return () => {
      setSearchRollNumber(0);
      setIsRollNumberSearched(false);
    };
  }, []);

  // Handle view test button click
  const handleViewTest = (testName: string) => {
    setSelectedTestName(testName);
    setViewMode("details");
    setTestReportsPagination((prev) => ({ ...prev, page: 1 }));
    fetchTestsByName(testName, 1);
  };

  // Handle back to list
  const handleBackToList = () => {
    setViewMode("list");
    setSelectedTestName("");
    setTestReports([]);
    setTestReportsPagination((prev) => ({ ...prev, page: 1 }));
  };

  // Handle delete test
  const handleDeleteTest = async (testName: string) => {
    setTestToDelete(testName);
    setDeleteDialogOpen(true);
  };

  // Handle opening the add-single-result dialog for a specific test
  const handleOpenAddResult = (testName: string, testDate?: string) => {
    setAddResultTestName(testName);
    setAddResultTestDate(testDate);
    setIsAddResultDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!testToDelete) return;

    setIsDeleting(true);
    try {
      const response = await deleteTestsByName(testToDelete);

      if (response.success) {
        toast.success(
          response.message ||
            `Successfully deleted all test reports for: ${testToDelete}`,
        );
        setDeleteDialogOpen(false);
        setTestToDelete(null);

        // Refresh the test names list
        // If we're on a page that now has no items, go to previous page
        const currentPageFirstItem =
          (testNamesPagination.page - 1) * testNamesPagination.limit;
        if (testNames.length === 1 && testNamesPagination.page > 1) {
          // Last item on current page, go to previous page
          fetchTestNames(testNamesPagination.page - 1);
        } else {
          // Refresh current page
          fetchTestNames(testNamesPagination.page);
        }
      } else {
        toast.error("Failed to delete test");
      }
    } catch (error: any) {
      console.error("Error deleting test:", error);
      const errorMessage =
        error?.response?.data?.message || "Failed to delete test";
      toast.error(errorMessage);
    } finally {
      setIsDeleting(false);
    }
  };

  // Handle edit test score
  const handleEditScore = (report: TestReport) => {
    setReportToEdit(report);
    setIsEditDialogOpen(true);
  };

  // Handle update test score
  const handleUpdateScore = async (formData: any) => {
    if (!reportToEdit?._id) {
      toast.error("No test score selected for update");
      return;
    }

    try {
      const testScoreData = {
        rollNumber: parseInt(formData.rollNumber),
        name: formData.name.toLowerCase().trim(),
        subjects: formData.subjects.map((subject: any) => ({
          name: subject.name.toLowerCase().trim(),
          marks: subject.marks,
        })),
        percentile: formData.percentile
          ? parseFloat(formData.percentile)
          : undefined,
        total: formData.total ? parseInt(formData.total) : undefined,
        rank: formData.rank ? parseInt(formData.rank) : undefined,
        date: formData.date,
      };

      const response = await updateTestScore(reportToEdit._id, testScoreData);

      if (response.success) {
        toast.success(response.message || "Test score updated successfully");

        // Refresh test reports
        await fetchTestsByName(selectedTestName, testReportsPagination.page);
        setIsEditDialogOpen(false);
        setReportToEdit(null);
      } else {
        toast.error("Failed to update test score");
      }
    } catch (error: any) {
      console.error("Error updating test score:", error);
      const errorMessage =
        error?.response?.data?.message || "Failed to update test score";
      toast.error(errorMessage);
      throw error;
    }
  };

  // Handle delete test score
  const handleDeleteScore = (report: TestReport) => {
    setScoreToDelete(report);
    setDeleteScoreDialogOpen(true);
  };

  // Confirm delete test score
  const confirmDeleteScore = async () => {
    if (!scoreToDelete) return;

    setIsDeletingScore(true);
    try {
      const response = await deleteTestScoreById(scoreToDelete._id);

      if (response.success) {
        toast.success(
          response.message ||
            `Successfully deleted test score for ${scoreToDelete.student}`,
        );
        setDeleteScoreDialogOpen(false);
        setScoreToDelete(null);

        // Refresh test reports
        // If we're on a page that now has no items, go to previous page
        if (testReports.length === 1 && testReportsPagination.page > 1) {
          fetchTestsByName(selectedTestName, testReportsPagination.page - 1);
        } else {
          fetchTestsByName(selectedTestName, testReportsPagination.page);
        }

        // Also refresh test names list to update count
        fetchTestNames(testNamesPagination.page);
      } else {
        toast.error("Failed to delete test score");
      }
    } catch (error: any) {
      console.error("Error deleting test score:", error);
      const errorMessage =
        error?.response?.data?.message || "Failed to delete test score";
      toast.error(errorMessage);
    } finally {
      setIsDeletingScore(false);
    }
  };

  // Handle add report
  const handleAddReport = async (formData: any) => {
    try {
      const testScoreData = {
        rollNumber: parseInt(formData.rollNumber),
        name: formData.name.toLowerCase().trim(),
        subjects: formData.subjects.map((subject: any) => ({
          name: subject.name.toLowerCase().trim(),
          marks: subject.marks,
        })),
        questionMarkings: formData.subjects.map((subject: any) => ({
          subject: subject.name.toLowerCase().trim(),
          totalMarks: subject.totalMarks,
        })),
        percentile: formData.percentile
          ? parseFloat(formData.percentile)
          : undefined,
        total: formData.total ? parseInt(formData.total) : undefined,
        rank: formData.rank ? parseInt(formData.rank) : undefined,
        date: formData.date,
      };

      // Call API to create test score
      const response = await addSingleTestReport(testScoreData);
      // console.log(response);

      if (response.status == 201) {
        toast.success(
          response.data.message || "Test report added successfully",
        );
        setIsAddDialogOpen(false);

        // Refresh data based on current view
        if (viewMode === "list") {
          await fetchTestNames(testNamesPagination.page);
        } else {
          await fetchTestsByName(selectedTestName, testReportsPagination.page);
        }
      } else {
        toast.error("Failed to add test report");
      }
    } catch (error: any) {
      console.error("Error adding test report:", error);
      const errorMessage =
        error?.response?.data?.message || "Failed to add test report";
      toast.error(errorMessage);
      throw error;
    }
  };

  // Pagination handlers for test names
  const handleTestNamesPageChange = (newPage: number) => {
    setTestNamesPagination((prev) => ({ ...prev, page: newPage }));
    fetchTestNames(newPage);
  };

  // Pagination handlers for test reports
  const handleTestReportsPageChange = (newPage: number) => {
    setTestReportsPagination((prev) => ({ ...prev, page: newPage }));
    fetchTestsByName(selectedTestName, newPage);
  };

  const ROLE = useAppSelector((state: RootState) => state.auth.role);

  // Render test names list view
  const renderTestNamesList = () => (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Test Reports
          </CardTitle>
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-600">
              {testNamesPagination.total} test
              {testNamesPagination.total !== 1 ? "s" : ""} available
            </span>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-[50px]">S.No</TableHead>
                <TableHead className="min-w-[250px]">Test Name</TableHead>
                <TableHead className="min-w-[250px]">Test Date</TableHead>
                <TableHead className="min-w-[150px]">Total Reports</TableHead>
                {["SUPER_ADMIN", "ADMIN", "STORE_ADMIN"].includes(ROLE) && (
                  <TableHead className="min-w-[150px]">Actions</TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {testNamesLoading ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-10">
                    <div className="flex justify-center items-center">
                      <div className="animate-spin rounded-full h-6 w-6 border-2 border-blue-600 border-t-transparent mr-2"></div>
                      Loading tests...
                    </div>
                  </TableCell>
                </TableRow>
              ) : testNamesError ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-10">
                    <div className="text-red-500">
                      <p>{testNamesError}</p>
                      <Button
                        variant="link"
                        onClick={() => fetchTestNames(testNamesPagination.page)}
                        className="mt-2"
                      >
                        Try again
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : testNames.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-10">
                    <p className="text-gray-500">No test reports found.</p>
                    <p className="text-gray-500 text-sm mt-1">
                      Upload reports using the Bulk Upload button or add
                      individual reports.
                    </p>
                  </TableCell>
                </TableRow>
              ) : (
                testNames.map((test, index) => (
                  <TableRow key={test.testName}>
                    <TableCell className="font-medium">
                      {(testNamesPagination.page - 1) *
                        testNamesPagination.limit +
                        index +
                        1}
                    </TableCell>
                    <TableCell className="font-medium capitalize">
                      {test.testName}
                    </TableCell>
                    <TableCell className="font-medium capitalize">
                      {test.date ? new Date(test.date).toDateString() : "N/A"}
                    </TableCell>

                    <TableCell>
                      <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium">
                        {test.totalTests} report
                        {test.totalTests !== 1 ? "s" : ""}
                      </span>
                    </TableCell>
                    {[
                      "SUPER_ADMIN",
                      "ADMIN",
                      "STORE_ADMIN",
                      "TEST_ADMIN",
                      "ID_CARD",
                    ].includes(ROLE) && (
                      <TableCell>
                        <div className="flex items-center flex-col gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            className="bg-blue-50 w-full hover:bg-blue-100 text-blue-600 border-blue-200"
                            onClick={() => handleViewTest(test.testName)}
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            View
                          </Button>
                          <div className="flex flex-col w-full gap-4">
                            {["SUPER_ADMIN", "TEST_ADMIN", "ID_CARD"].includes(
                              ROLE,
                            ) && (
                              <>
                                <SendTestResultSms testName={test.testName} />
                              </>
                            )}
                            {["SUPER_ADMIN", "TEST_ADMIN"].includes(ROLE) && (
                              <div className="flex flex-rwo gap-4 w-full">
                                <DetailedAnalysisUpload
                                  testName={test.testName}
                                />
                                {/* <SendTestResultSms testName={test.testName} /> */}
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="bg-yellow-50 w-full hover:bg-yellow-100 text-yellow-700 border-yellow-200"
                                  onClick={() =>
                                    handleOpenAddResult(
                                      test.testName,
                                      test.date,
                                    )
                                  }
                                >
                                  <UserPlus className="h-4 w-4 mr-1" />
                                  Add Result
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="bg-red-50 hover:bg-red-100 text-red-600 border-red-200"
                                  onClick={() =>
                                    handleDeleteTest(test.testName)
                                  }
                                >
                                  <Trash2 className="h-4 w-4 mr-1" />
                                  Delete
                                </Button>
                              </div>
                            )}
                          </div>
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination Controls */}
        {testNames.length > 0 && testNamesPagination.totalPages > 1 && (
          <div className="flex items-center justify-between mt-4">
            <div className="text-sm text-gray-600">
              Showing{" "}
              {(testNamesPagination.page - 1) * testNamesPagination.limit + 1}{" "}
              to{" "}
              {Math.min(
                testNamesPagination.page * testNamesPagination.limit,
                testNamesPagination.total,
              )}{" "}
              of {testNamesPagination.total} tests
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={!testNamesPagination.hasPrev}
                onClick={() =>
                  handleTestNamesPageChange(testNamesPagination.page - 1)
                }
              >
                Previous
              </Button>

              <div className="flex items-center gap-1">
                {Array.from(
                  { length: Math.min(5, testNamesPagination.totalPages) },
                  (_, i) => {
                    let pageNum;
                    if (testNamesPagination.totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (testNamesPagination.page <= 3) {
                      pageNum = i + 1;
                    } else if (
                      testNamesPagination.page >=
                      testNamesPagination.totalPages - 2
                    ) {
                      pageNum = testNamesPagination.totalPages - 4 + i;
                    } else {
                      pageNum = testNamesPagination.page - 2 + i;
                    }

                    return (
                      <Button
                        key={pageNum}
                        variant={
                          testNamesPagination.page === pageNum
                            ? "default"
                            : "outline"
                        }
                        size="sm"
                        className="w-8 h-8 p-0"
                        onClick={() => handleTestNamesPageChange(pageNum)}
                      >
                        {pageNum}
                      </Button>
                    );
                  },
                )}
              </div>

              <Button
                variant="outline"
                size="sm"
                disabled={!testNamesPagination.hasNext}
                onClick={() =>
                  handleTestNamesPageChange(testNamesPagination.page + 1)
                }
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );

  // Render test reports details view
  const renderTestReportsDetails = () => (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={handleBackToList}>
              <ArrowLeft className="h-4 w-4 mr-1" />
              Back
            </Button>
            <div>
              <CardTitle className="flex items-center gap-2 capitalize">
                {selectedTestName}
              </CardTitle>
              <p className="text-sm text-gray-600 mt-1">
                {testReportsPagination.total} student report
                {testReportsPagination.total !== 1 ? "s" : ""}
              </p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 bg-white dark:bg-gray-800 rounded-2xl shadow-sm  w-full max-w-md mx-auto">
            {/* Input Section */}
            <div className="w-full sm:w-auto flex-1">
              <input
                type="number"
                placeholder="1234"
                value={searchRollNumber}
                onChange={(e) => {
                  setSearchRollNumber(Number(e.target.value));
                }}
                className="w-full px-4 py-1 rounded-lg border border-gray-300 dark:border-gray-600 
                 focus:outline-none focus:ring-2 focus:ring-blue-500 
                 dark:bg-gray-900 dark:text-gray-100 transition"
              />
            </div>

            {/* Absent/Present filter */}
            <div className="flex items-center gap-2">
              <label className="text-sm text-gray-600 mr-2">Show</label>
              <select
                value={
                  typeof onlyAbsentFilter === "undefined"
                    ? "all"
                    : onlyAbsentFilter
                      ? "absent"
                      : "present"
                }
                onChange={(e) => {
                  const v = e.target.value;
                  if (v === "all") setOnlyAbsentFilter(undefined);
                  else if (v === "absent") setOnlyAbsentFilter(true);
                  else setOnlyAbsentFilter(false);

                  // refresh list if a test is selected
                  if (selectedTestName) {
                    fetchTestsByName(selectedTestName, 1);
                  }
                }}
                className="px-3 py-1 rounded-lg border border-gray-300 bg-white"
              >
                <option value="all">All</option>
                <option value="absent">Absent</option>
                <option value="present">Present</option>
              </select>
            </div>

            {/* Button Section */}
            {rollNumberSearched ? (
              <Button
                variant="outline"
                size="sm"
                className="flex items-center justify-center gap-2 border-gray-300 
               hover:bg-blue-50 dark:hover:bg-gray-700 transition px-4 py-2"
                onClick={() => {
                  setSearchRollNumber(0);
                  fetchTestsByName(selectedTestName);
                  setIsRollNumberSearched(false);
                }}
              >
                {/* <ArrowLeft className="h-4 w-4" /> */}
                Reset
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                className="flex items-center justify-center gap-2 border-gray-300 
               hover:bg-blue-50 dark:hover:bg-gray-700 transition px-4 py-2"
                onClick={fetchTestsByNameAndRollNumber}
              >
                {/* <ArrowLeft className="h-4 w-4" /> */}
                Search
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-[80px]">Roll No.</TableHead>
                <TableHead className="min-w-[150px]">Student Name</TableHead>
                <TableHead className="min-w-[120px]">Father Name</TableHead>
                <TableHead className="min-w-[100px]">Batch</TableHead>
                <TableHead className="min-w-[100px]">Date</TableHead>
                <TableHead className="min-w-[100px]">Subjects</TableHead>
                <TableHead className="min-w-[80px]">Total</TableHead>
                <TableHead className="min-w-[80px]">Rank</TableHead>
                <TableHead className="min-w-[90px]">Percentile</TableHead>
                {["SUPER_ADMIN", "TEST_ADMIN"].includes(ROLE) && (
                  <TableHead className="min-w-[100px]">Actions</TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {testReportsLoading ? (
                <TableRow>
                  <TableCell colSpan={10} className="text-center py-10">
                    <div className="flex justify-center items-center">
                      <div className="animate-spin rounded-full h-6 w-6 border-2 border-blue-600 border-t-transparent mr-2"></div>
                      Loading test reports...
                    </div>
                  </TableCell>
                </TableRow>
              ) : testReportsError ? (
                <TableRow>
                  <TableCell colSpan={10} className="text-center py-10">
                    <div className="text-red-500">
                      <p>{testReportsError}</p>
                      <Button
                        variant="link"
                        onClick={() =>
                          fetchTestsByName(
                            selectedTestName,
                            testReportsPagination.page,
                          )
                        }
                        className="mt-2"
                      >
                        Try again
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : testReports.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={10} className="text-center py-10">
                    <p className="text-gray-500">
                      No test reports found for this test.
                    </p>
                  </TableCell>
                </TableRow>
              ) : (
                testReports.map((report) => {
                  const percentile = report.percentile || 0;
                  return (
                    <TableRow key={report._id}>
                      <TableCell className="font-medium">
                        {report.rollNumber}
                      </TableCell>
                      <TableCell className="capitalize">
                        {report.student}
                      </TableCell>
                      <TableCell className="capitalize">
                        {report.father || "N/A"}
                      </TableCell>
                      <TableCell className="uppercase">
                        {report.batch}
                      </TableCell>
                      <TableCell>
                        {format(new Date(report.date), "dd/MM/yy")}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col text-xs">
                          {report.subjects.map((subject, idx) => (
                            <span key={idx} className="capitalize">
                              {subject.name}: {subject.marks}
                            </span>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell className="font-medium">
                        {report.total}
                      </TableCell>
                      <TableCell>{report.rank || "N/A"}</TableCell>
                      <TableCell>
                        <span
                          className={`px-2 py-1 rounded-full text-sm ${
                            percentile >= 80
                              ? "bg-green-100 text-green-800"
                              : percentile >= 60
                                ? "bg-yellow-100 text-yellow-800"
                                : "bg-red-100 text-red-800"
                          }`}
                        >
                          {percentile.toFixed(2)}%
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelectedReport(report);
                              setIsDetailsDialogOpen(true);
                            }}
                            className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            View
                          </Button>

                          {["SUPER_ADMIN", "TEST_ADMIN"].includes(ROLE) && (
                            <>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleEditScore(report)}
                                className="text-green-600 hover:text-green-700 hover:bg-green-50"
                              >
                                <Pencil className="h-4 w-4 mr-1" />
                                Edit
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDeleteScore(report)}
                                className="text-red-600 hover:text-red-700 hover:bg-red-50"
                              >
                                <Trash2 className="h-4 w-4 mr-1" />
                                Delete
                              </Button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination Controls */}
        {testReports.length > 0 && testReportsPagination.totalPages > 1 && (
          <div className="flex items-center justify-between mt-4">
            <div className="text-sm text-gray-600">
              Showing{" "}
              {(testReportsPagination.page - 1) * testReportsPagination.limit +
                1}{" "}
              to{" "}
              {Math.min(
                testReportsPagination.page * testReportsPagination.limit,
                testReportsPagination.total,
              )}{" "}
              of {testReportsPagination.total} reports
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={!testReportsPagination.hasPrev}
                onClick={() =>
                  handleTestReportsPageChange(testReportsPagination.page - 1)
                }
              >
                Previous
              </Button>

              <div className="flex items-center gap-1">
                {Array.from(
                  { length: Math.min(5, testReportsPagination.totalPages) },
                  (_, i) => {
                    let pageNum;
                    if (testReportsPagination.totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (testReportsPagination.page <= 3) {
                      pageNum = i + 1;
                    } else if (
                      testReportsPagination.page >=
                      testReportsPagination.totalPages - 2
                    ) {
                      pageNum = testReportsPagination.totalPages - 4 + i;
                    } else {
                      pageNum = testReportsPagination.page - 2 + i;
                    }

                    return (
                      <Button
                        key={pageNum}
                        variant={
                          testReportsPagination.page === pageNum
                            ? "default"
                            : "outline"
                        }
                        size="sm"
                        className="w-8 h-8 p-0"
                        onClick={() => handleTestReportsPageChange(pageNum)}
                      >
                        {pageNum}
                      </Button>
                    );
                  },
                )}
              </div>

              <Button
                variant="outline"
                size="sm"
                disabled={!testReportsPagination.hasNext}
                onClick={() =>
                  handleTestReportsPageChange(testReportsPagination.page + 1)
                }
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Test Reports</h1>
          <p className="text-gray-600">
            Manage and track student test performance
          </p>
        </div>
        <div className="flex gap-2">
          <TestReportBulkUpload
            onUploadSuccess={() => {
              if (viewMode === "list") {
                fetchTestNames(testNamesPagination.page);
              } else {
                fetchTestsByName(selectedTestName, testReportsPagination.page);
              }
            }}
          />
          {/* <Button
            className="bg-blue-600 hover:bg-blue-700"
            onClick={() => setIsAddDialogOpen(true)}
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Test Report
          </Button> */}
        </div>

        {/* Test Report Form Component */}
        <TestReportForm
          isOpen={isAddDialogOpen}
          onClose={() => setIsAddDialogOpen(false)}
          onSubmit={handleAddReport}
          batches={batches}
        />

        {/* Add Single Result Form (preset to a specific test) */}
        <TestReportForm
          isOpen={isAddResultDialogOpen}
          onClose={() => {
            setIsAddResultDialogOpen(false);
            setAddResultTestName("");
            setAddResultTestDate(undefined);
          }}
          onSubmit={handleAddReport}
          batches={batches}
          presetTestName={addResultTestName}
          presetDate={addResultTestDate}
        />
      </div>

      {/* Render based on view mode */}
      {viewMode === "list" ? renderTestNamesList() : renderTestReportsDetails()}

      {/* Details Dialog */}
      <Dialog open={isDetailsDialogOpen} onOpenChange={setIsDetailsDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Test Report Details</DialogTitle>
          </DialogHeader>
          {selectedReport && (
            <div className="space-y-4">
              <div className="p-4 bg-gray-50 rounded-lg">
                <h3 className="font-medium text-lg capitalize">
                  {selectedReport.student}
                </h3>
                <p className="text-sm text-gray-600">
                  Roll No: {selectedReport.rollNumber}
                </p>
                <p className="text-sm text-gray-600">
                  Date: {format(new Date(selectedReport.date), "PPP")}
                </p>
                {selectedReport.father && (
                  <p className="text-sm text-gray-600 capitalize">
                    Father: {selectedReport.father}
                  </p>
                )}
                <p className="text-sm text-gray-600 uppercase">
                  Batch: {selectedReport.batch}
                </p>
                {selectedReport.rank && (
                  <p className="text-sm text-gray-600">
                    Rank: {selectedReport.rank}
                  </p>
                )}
                {selectedReport.percentile && (
                  <p className="text-sm text-gray-600">
                    Percentile: {selectedReport.percentile.toFixed(2)}%
                  </p>
                )}
              </div>

              <div>
                <h4 className="font-medium mb-2">Subject Marks</h4>
                <div className="space-y-2">
                  {selectedReport.subjects.map((subject, index) => (
                    <div
                      key={subject._id || index}
                      className="flex justify-between items-center"
                    >
                      <span className="capitalize">{subject.name}</span>
                      <span className="font-medium">{subject.marks}</span>
                    </div>
                  ))}
                  <div className="border-t pt-2 mt-2 flex justify-between items-center">
                    <span className="font-medium">Total</span>
                    <span className="font-medium">{selectedReport.total}</span>
                  </div>
                </div>
              </div>

              {selectedReport.createdAt && (
                <p className="text-xs text-gray-500 mt-4">
                  Created: {format(new Date(selectedReport.createdAt), "PPP p")}
                </p>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will delete all test reports for "{testToDelete}". This
              action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => setTestToDelete(null)}
              disabled={isDeleting}
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              disabled={isDeleting}
              className="bg-red-600 hover:bg-red-700"
            >
              {isDeleting ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                  Deleting...
                </>
              ) : (
                "Delete"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Edit Test Score Dialog */}
      <TestReportForm
        isOpen={isEditDialogOpen}
        onClose={() => {
          setIsEditDialogOpen(false);
          setReportToEdit(null);
        }}
        onSubmit={handleUpdateScore}
        batches={batches}
        initialData={reportToEdit}
        isEditMode={true}
      />

      {/* Delete Single Test Score Confirmation Dialog */}
      <AlertDialog
        open={deleteScoreDialogOpen}
        onOpenChange={setDeleteScoreDialogOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Test Score?</AlertDialogTitle>
            <AlertDialogDescription>
              This will delete the test score for{" "}
              <span className="font-semibold capitalize">
                {scoreToDelete?.student}
              </span>{" "}
              (Roll No: {scoreToDelete?.rollNumber}) in test "
              {scoreToDelete?.name}". This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => setScoreToDelete(null)}
              disabled={isDeletingScore}
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteScore}
              disabled={isDeletingScore}
              className="bg-red-600 hover:bg-red-700"
            >
              {isDeletingScore ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                  Deleting...
                </>
              ) : (
                "Delete"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
