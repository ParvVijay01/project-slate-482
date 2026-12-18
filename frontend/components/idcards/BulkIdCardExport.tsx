"use client";
import {
  downloadIdCardExcel,
  getCwsatSessionDetails,
  getIDCards,
} from "@/server/sessions";
import { SessionDetailsResponse, SessionYear } from "@/types/cwsat";
import { IAdmissionRequests } from "@/types/payment";
import React, { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import {
  ArrowLeft,
  Ban,
  CircleCheck,
  CircleX,
  Download,
  FileText,
  Loader2,
  Users,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import IDCardComponent from "../studentrequests/IDCard";
import { downloadIDCardsPDF } from "../utils/downloadIDCardsPDF";
import { updateIDCardStatus } from "@/server/confirmadmission";
import { useAppSelector } from "../redux/hooks";
import { RootState } from "../redux/store";
import { Batch } from "@/types/Batch";
import { useRouter } from "next/navigation";

export interface StudentRequest extends IAdmissionRequests {
  rollNo?: number;
  batch?: string;
  session?: string;
  idCard?: boolean;
  rollNoPrefix?: string;
  rollNoSuffix?: string;
  phase?: string;
  examCenter: {
    address: string;
    city: string;
  };
}

export interface IDCardsInterface {
  finalFees: number;
  paidAmount: number;
  pendingAmount: number;
  status: number;
  student: StudentRequest;
}

type CardQuery = {
  printStatus: "ALL" | "PRINTED" | "NOT_PRINTED";
  course: "enthuse" | "nurture" | "achiever" | "cw-nts";
  batch: string;
};

const ListCards = ["ALL", "PRINTED", "NOT_PRINTED"];
const CourseList = ["nurture", "enthuse", "achiever", "cw-nts"];

// Items per page — keep in sync with API limit
const PAGE_LIMIT = 20;

const BulkIdCardExport = () => {
  //* ID Cards
  const [studentRequests, setStudentRequests] = useState<IDCardsInterface[]>(
    [],
  );
  //* Selected Session Year
  const [selectedSessionYear, setSelectedSessionYear] = useState<string>("");
  //* Card Query object
  const [cardQuery, setCardQuery] = useState<CardQuery>({
    printStatus: "ALL",
    course: "enthuse",
    batch: "all",
  });
  //* roll numbers array
  const [searchByRollNo, setSearchByRollNo] = useState<{
    isSearchByRollNumber: boolean;
    rollNumbers: number[];
  }>({ isSearchByRollNumber: false, rollNumbers: [] });

  //* Track how many cards have fully loaded (image + barcode)
  const [loadedCardCount, setLoadedCardCount] = useState(0);
  const totalCards = studentRequests.length;
  const allCardsReady = totalCards > 0 && loadedCardCount >= totalCards;

  // Reset loaded count whenever studentRequests list changes
  useEffect(() => {
    setLoadedCardCount(0);
  }, [studentRequests]);

  // Stable callback passed to each IDCardComponent
  const handleCardReady = useCallback(() => {
    setLoadedCardCount((prev) => prev + 1);
  }, []);

  const batches = useAppSelector((state: RootState) => state.batches);
  const [batchesForSelectedCourse, setBatchesForSelectedCourse] = useState<
    Batch[]
  >([]);

  useEffect(() => {
    if (!cardQuery.course) {
      toast.error("Please select a valid course");
    }
    if (Array.isArray(batches) && batches.length > 0) {
      if (cardQuery.course === "enthuse") {
        const filteredBatches = batches.filter((b: Batch) =>
          b?.name?.toLowerCase().startsWith("mep"),
        );
        setBatchesForSelectedCourse(filteredBatches);
      } else if (cardQuery.course === "nurture") {
        const filteredBatches = batches.filter((b: Batch) =>
          b?.name?.toLowerCase().startsWith("mnp"),
        );
        setBatchesForSelectedCourse(filteredBatches);
      } else if (cardQuery.course === "achiever") {
        const filteredBatches = batches.filter((b: Batch) =>
          b?.name?.toLowerCase().startsWith("maz"),
        );
        setBatchesForSelectedCourse(filteredBatches);
      } else {
        return;
      }
    } else {
      setBatchesForSelectedCourse([]);
      return;
    }
  }, [cardQuery.course]);

  const [sessionYears, setSessionYears] = useState<string[]>([]);
  const gotoPageRef = React.useRef<HTMLInputElement>(null);
  const [pagination, setPagination] = useState<{
    totalStudents: number;
    totalPages: number;
    currentPage: number;
  }>({
    totalPages: 0,
    totalStudents: 0,
    currentPage: 1,
  });
  const cardRef = useRef<HTMLDivElement>(null);

  // Fetch session years on component mount
  useEffect(() => {
    const fetchSessionYears = async () => {
      try {
        const response: SessionDetailsResponse = await getCwsatSessionDetails();

        if (response.success && response.data?.ALL_SESSIONS) {
          const years = response.data.ALL_SESSIONS.map(
            (session: SessionYear) => session.sessionYear,
          );
          setSessionYears(years);
          if (years.length > 0) {
            setSelectedSessionYear(years[0]);
          }
        }
      } catch (error: any) {
        toast.error(
          error.response?.data?.message || "Failed to fetch session years",
        );
      }
    };

    fetchSessionYears();
  }, []);

  //& Fetch ID cards
  useEffect(() => {
    const fetchIdCards = async () => {
      try {
        const limit = cardQuery.course === "cw-nts" ? 8 : PAGE_LIMIT;

        if (!selectedSessionYear) return;
        const response = await getIDCards(
          selectedSessionYear,
          pagination.currentPage,
          limit,
          cardQuery,
        );
        if (
          Array.isArray(response.data.students) &&
          response.data.students.length >= 0
        ) {
          setStudentRequests(response.data.students);
        } else {
          setStudentRequests([]);
        }
        setPagination(response.data.pagination);
      } catch (error) {
        toast.error("Failed to fetch ID Cards");
      }
    };

    fetchIdCards();
  }, [pagination.currentPage, selectedSessionYear, cardQuery]);

  //& Download ID cards as PDF
  const handleDownloadPDF = async () => {
    if (!cardRef.current || !studentRequests || studentRequests.length === 0)
      return;

    // Get all individual card DOM elements by their class name
    const cardNodes = Array.from(
      cardRef.current.querySelectorAll(".id-card-element"),
    ) as HTMLElement[];

    if (cardNodes.length === 0) {
      toast.error("No cards found to download.");
      return;
    }

    await downloadIDCardsPDF(
      cardNodes,
      `IDCards_${selectedSessionYear}_${cardQuery.course}_page${pagination.currentPage}.pdf`,
      async () => {
        // onSuccess callback: Update the print status on backend
        let rollnumbers = [];
        try {
          for (const req of studentRequests) {
            const studentId = req?.student?.rollNo;
            rollnumbers.push(studentId);
          }
          await updateIDCardStatus({ rollNumbers: rollnumbers });
          toast.success("PDF downloaded and status updated successfully!");
        } catch (error) {
          console.error("Failed to update status after PDF download:", error);
          toast.error("Downloaded PDF, but failed to update print status.");
        }
      },
    );
  };

  //& download excel sheet
  const downloadIdCardsExcel = async () => {
    const response = await downloadIdCardExcel(
      selectedSessionYear,
      pagination.currentPage,
      PAGE_LIMIT,
      cardQuery,
    );
    console.log(response);

    const blob = new Blob([response], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = window.URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = `${selectedSessionYear}_${cardQuery.course}_${cardQuery.batch}_${cardQuery.printStatus}.xlsx`;
    document.body.appendChild(a);
    a.click();

    a.remove();
    window.URL.revokeObjectURL(url);
  };

  // Pagination helper — compute "showing X–Y of Z"
  const effectiveLimit = cardQuery.course === "cw-nts" ? 8 : PAGE_LIMIT;
  const showingFrom =
    totalCards === 0 ? 0 : (pagination.currentPage - 1) * effectiveLimit + 1;
  const showingTo = (pagination.currentPage - 1) * effectiveLimit + totalCards;

  const ROLE = useAppSelector((state: RootState) => state.auth.role);
  const ROUTER = useRouter();

  // Loading progress percentage
  const loadingPercent =
    totalCards > 0 ? Math.round((loadedCardCount / totalCards) * 100) : 0;

  return (
    <div>
      {/* ── Header ── */}
      <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
        <CardHeader className="bg-[#139bab] text-white rounded-t-lg py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                <FileText className="h-7 w-7 text-white" />
              </div>
              <div>
                <CardTitle className="text-xl font-bold">
                  Bulk ID Card Export
                </CardTitle>
                <p className="text-blue-100 text-sm">
                  View and manage student ID Cards
                </p>
              </div>
            </div>
            <div className="hidden md:flex md:flex-row gap-2 ">
              <Button
                onClick={() => {
                  ROUTER.back();
                }}
                className="bg-white border-2 border-brand-d rounded-xl hover:bg-white/75 text-black "
              >
                <ArrowLeft /> Back
              </Button>
              <Users className="h-12 w-12 text-white" />
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* ── Filters + Pagination ── */}
      <div className="flex w-full flex-row gap-5 flex-wrap justify-center mt-4">
        <Card className="w-full mx-4">
          <CardContent className="pt-4">
            <div className="flex flex-col gap-4">
              {/* Row 1: Session year + Excel download */}
              <div className="flex flex-row gap-3 items-center flex-wrap">
                <label className="text-sm font-bold whitespace-nowrap min-w-[110px]">
                  Session Year
                </label>
                <Select
                  value={selectedSessionYear}
                  onValueChange={setSelectedSessionYear}
                >
                  <SelectTrigger className="w-[160px]">
                    <SelectValue placeholder="Select session year" />
                  </SelectTrigger>
                  <SelectContent>
                    {sessionYears.map((year) => (
                      <SelectItem key={year} value={year}>
                        {year}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {["STORE_ADMIN", "SUPER_ADMIN"].includes(ROLE) && (
                  <Button
                    onClick={downloadIdCardsExcel}
                    className="bg-green-500 text-white hover:bg-green-700"
                  >
                    Export Excel <Download className="ml-1 h-4 w-4" />
                  </Button>
                )}
              </div>

              {/* Row 2: Filters */}
              <div className="flex flex-row gap-3 items-center flex-wrap">
                <label className="text-sm font-bold whitespace-nowrap min-w-[110px]">
                  Filters
                </label>

                {/* Card type */}
                <Select
                  value={cardQuery.printStatus}
                  onValueChange={(e) => {
                    setCardQuery((prev) => ({
                      ...prev,
                      printStatus: e as "ALL" | "PRINTED" | "NOT_PRINTED",
                    }));
                    setPagination((prev) => ({ ...prev, currentPage: 1 }));
                  }}
                >
                  <SelectTrigger className="w-[160px]">
                    <SelectValue placeholder="Print Status" />
                  </SelectTrigger>
                  <SelectContent>
                    {ListCards.map((item) => (
                      <SelectItem key={item} value={item}>
                        {item.replace("_", " ")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {/* Course */}
                <Select
                  value={cardQuery.course}
                  onValueChange={(e) => {
                    setCardQuery((prev) => ({
                      ...prev,
                      course: e as "nurture" | "enthuse",
                      batch: "all",
                    }));
                    setPagination((prev) => ({ ...prev, currentPage: 1 }));
                  }}
                >
                  <SelectTrigger className="w-[160px]">
                    <SelectValue placeholder="Course" />
                  </SelectTrigger>
                  <SelectContent>
                    {CourseList.map((course) => (
                      <SelectItem key={course} value={course}>
                        {course?.toUpperCase()}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {/* Batch */}
                <Select
                  value={cardQuery.batch}
                  onValueChange={(e) => {
                    setCardQuery((prev) => ({ ...prev, batch: e }));
                    setPagination((prev) => ({ ...prev, currentPage: 1 }));
                  }}
                >
                  <SelectTrigger className="w-[160px]">
                    <SelectValue placeholder="Batch" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={"all"}>ALL</SelectItem>
                    {batchesForSelectedCourse.map((course) => (
                      <SelectItem key={course.name} value={course.name}>
                        {course?.name?.toUpperCase()}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Row 3: Pagination */}
              {pagination && pagination.totalPages > 0 && (
                <div className="flex flex-row gap-3 items-center flex-wrap border-t pt-3">
                  <span className="text-sm text-gray-500 min-w-[110px]">
                    Showing{" "}
                    <span className="font-semibold text-gray-700">
                      {showingFrom}–{showingTo}
                    </span>{" "}
                    of{" "}
                    <span className="font-semibold text-gray-700">
                      {pagination.totalStudents}
                    </span>{" "}
                    students
                  </span>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className={`${
                        pagination.currentPage === 1
                          ? "opacity-50 cursor-not-allowed"
                          : "bg-brand-d text-white hover:bg-brand-n"
                      }`}
                      onClick={() => {
                        if (pagination.currentPage > 1) {
                          setPagination((prev) => ({
                            ...prev,
                            currentPage: prev.currentPage - 1,
                          }));
                        }
                      }}
                      disabled={pagination.currentPage === 1}
                    >
                      ← Prev
                    </Button>

                    <span className="px-3 py-1 text-sm font-medium bg-gray-100 rounded-md">
                      {pagination.currentPage} / {pagination.totalPages}
                    </span>

                    <Button
                      variant="outline"
                      size="sm"
                      className={`${
                        pagination.currentPage === pagination.totalPages
                          ? "opacity-50 cursor-not-allowed"
                          : "bg-brand-d text-white hover:bg-brand-n"
                      }`}
                      onClick={() => {
                        if (pagination.currentPage < pagination.totalPages) {
                          setPagination((prev) => ({
                            ...prev,
                            currentPage: prev.currentPage + 1,
                          }));
                        }
                      }}
                      disabled={
                        pagination.currentPage === pagination.totalPages
                      }
                    >
                      Next →
                    </Button>
                  </div>

                  {/* Go to page */}
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-500">Go to:</span>
                    <Input
                      type="number"
                      min="1"
                      max={pagination.totalPages}
                      ref={gotoPageRef}
                      className="w-[70px] h-8 text-sm outline-brand-n border-brand-n"
                      placeholder="pg"
                    />
                    <Button
                      size="sm"
                      className="bg-brand-d text-white h-8"
                      onClick={() => {
                        if (gotoPageRef.current) {
                          const val = gotoPageRef.current.valueAsNumber;
                          if (val > 0 && val <= pagination.totalPages) {
                            setPagination((prev) => ({
                              ...prev,
                              currentPage: val,
                            }));
                          }
                        }
                      }}
                    >
                      Go
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Main content: sidebar + cards ── */}
      <div className="px-4 flex flex-row gap-4 mt-6 ">
        {/* Sidebar */}
        <aside className="max-w-[220px] flex flex-col gap-3">
          {/* Download PDF button — disabled until all cards ready */}
          <div className="flex flex-col gap-2">
            <Button
              onClick={handleDownloadPDF}
              disabled={!allCardsReady}
              className={`w-full transition-all duration-300 ${
                allCardsReady
                  ? "bg-brand-n text-white hover:opacity-90"
                  : "bg-gray-300 text-gray-500 cursor-not-allowed"
              }`}
            >
              {allCardsReady ? (
                <>
                  <Download className="mr-2 h-4 w-4" /> Download PDF
                </>
              ) : (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading…
                </>
              )}
            </Button>

            {/* Loading progress bar */}
            {totalCards > 0 && !allCardsReady && (
              <div className="w-full">
                <div className="flex justify-between text-xs text-gray-500 mb-1">
                  <span>Loading cards…</span>
                  <span>
                    {loadedCardCount}/{totalCards}
                  </span>
                </div>
                <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-brand-n rounded-full transition-all duration-300"
                    style={{ width: `${loadingPercent}%` }}
                  />
                </div>
                <p className="text-xs text-gray-400 mt-1 text-center">
                  {loadingPercent}% ready
                </p>
              </div>
            )}

            {allCardsReady && totalCards > 0 && (
              <p className="text-xs text-green-600 text-center font-medium flex items-center justify-center gap-1">
                <CircleCheck className="h-3 w-3" /> All {totalCards} cards ready
              </p>
            )}
          </div>

          {/* Student list */}
          {studentRequests.length === 0 ? (
            <p className="mt-4 text-center text-gray-500 text-sm">
              No ID Cards found for the selected filters.
            </p>
          ) : (
            <div className="mt-2 flex flex-col max-h-[600px] overflow-auto gap-2">
              {studentRequests.map((request, idx) => (
                <div
                  key={request.student.rollNo}
                  className={`p-3 border rounded-lg flex flex-row gap-3 items-center text-sm ${
                    request.pendingAmount === 0
                      ? "bg-green-50 border-green-200"
                      : "bg-red-50 border-red-200"
                  }`}
                >
                  <span className="bg-brand-d text-white px-2 py-0.5 rounded text-xs font-bold">
                    {(pagination.currentPage - 1) * effectiveLimit + idx + 1}
                  </span>
                  <span className="font-mono text-xs">
                    {request.student.rollNo}
                  </span>
                  {request.student.idCard ? (
                    <CircleCheck className="h-4 w-4 text-green-600 ml-auto" />
                  ) : (
                    <Ban className="h-4 w-4 text-red-500 ml-auto" />
                  )}
                </div>
              ))}
            </div>
          )}
        </aside>

        {/* ID Cards grid */}
        <div
          ref={cardRef}
          id={`id_cards`}
          className={`${
            cardQuery.course === "cw-nts"
              ? "grid grid-cols-4 w-[2000px]"
              : "grid grid-cols-2 w-[1200px]"
          } overflow-auto`}
        >
          {studentRequests.map((request, idx) => (
            <IDCardComponent
              selectedRequest={request}
              CARD_WIDTH={600}
              CARD_HEIGHT={780}
              course={cardQuery.course ?? ""}
              key={`${request.student.rollNo}-${idx}`}
              onCardReady={handleCardReady}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default BulkIdCardExport;
