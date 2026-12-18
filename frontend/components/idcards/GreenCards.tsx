import React, { useCallback, useEffect, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import {
  ArrowLeft,
  CircleCheck,
  Download,
  FileText,
  Loader2,
  Users,
} from "lucide-react";
import { Button } from "../ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { Input } from "../ui/input";
import {
  exportAdditionalIdCardExcel,
  getGreenIDCards,
  updateGreenIDCardStatus,
} from "@/server/sessions";
import toast from "react-hot-toast";
import { downloadIDCardsPDF } from "../utils/downloadIDCardsPDF";
import { GreenIDCards } from "@/types/Student";
import GreenCardsView from "../studentrequests/GreenCardsView";
import { useRouter } from "next/navigation";

type CardQuery = {
  course: "regular" | "cw-nts";
};

const CourseList = ["regular", "cw-nts"];

// Items per page — keep in sync with API limit
const PAGE_LIMIT = 20;

const GreenCards = () => {
  const gotoPageRef = React.useRef<HTMLInputElement>(null);
  const [studentRequests, setStudentRequests] = useState<GreenIDCards[]>([]);

  const ROUTER = useRouter();
  const [pagination, setPagination] = useState<{
    totalStudents: number;
    totalPages: number;
    currentPage: number;
  }>({
    totalPages: 0,
    totalStudents: 0,
    currentPage: 1,
  });

  //* Card Query object
  const [cardQuery, setCardQuery] = useState<CardQuery>({
    course: "regular",
  });

  const cardRef = useRef<HTMLDivElement>(null);

  //* Whether the excel export request is in-flight
  const [isDownloadingExcel, setIsDownloadingExcel] = useState(false);

  //* Track how many cards have fully loaded (image + barcode)
  const [loadedCardCount, setLoadedCardCount] = useState(0);
  const totalCards = studentRequests.length;
  const allCardsReady = totalCards > 0 && loadedCardCount >= totalCards;

  // Reset loaded count whenever the student list changes
  useEffect(() => {
    setLoadedCardCount(0);
  }, [studentRequests]);

  // Stable callback passed to each GreenCardsView
  const handleCardReady = useCallback(() => {
    setLoadedCardCount((prev) => prev + 1);
  }, []);

  //& Download ID cards as PDF
  const handleDownloadPDF = async () => {
    if (!cardRef.current || !studentRequests || studentRequests.length === 0)
      return;

    const cardNodes = Array.from(
      cardRef.current.querySelectorAll(".id-card-element"),
    ) as HTMLElement[];

    if (cardNodes.length === 0) {
      toast.error("No cards found to download.");
      return;
    }

    await downloadIDCardsPDF(
      cardNodes,
      `GreenCards_${cardQuery.course}_page${pagination.currentPage}.pdf`,
      async () => {
        try {
          if (Array.isArray(studentRequests) && studentRequests.length > 0) {
            const rollNo = studentRequests.map((req) => req.rollNo);
            await updateGreenIDCardStatus(rollNo as any);
            toast.success("PDF downloaded and status updated successfully!");
          }
        } catch (error) {
          console.error("Failed to update status after PDF download:", error);
          toast.error("Downloaded PDF, but failed to update status.");
        }
      },
    );
  };
  //& Download additional ID cards excel sheet
  const handleDownloadExcel = async () => {
    setIsDownloadingExcel(true);
    try {
      const response = await exportAdditionalIdCardExcel(cardQuery.course);
      const blob = new Blob([response], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = window.URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = url;
      a.download = `AdditionalIDCards_${cardQuery.course}.xlsx`;
      document.body.appendChild(a);
      a.click();

      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      toast.error("Failed to export excel sheet");
    } finally {
      setIsDownloadingExcel(false);
    }
  };
  // & fetch the id cards
  useEffect(() => {
    const fetchIdCards = async () => {
      try {
        const limit = cardQuery.course === "cw-nts" ? 8 : PAGE_LIMIT;

        if (!cardQuery.course || !pagination.currentPage) return;
        const response = await getGreenIDCards(
          cardQuery.course,
          pagination.currentPage,
          limit,
        );
        if (Array.isArray(response.data) && response.data.length >= 0) {
          setStudentRequests(response.data);
        } else {
          setStudentRequests([]);
        }

        setPagination({
          totalStudents: response.totalItems,
          totalPages: response.totalPages,
          currentPage: pagination.currentPage,
        });
      } catch (error) {
        toast.error("Failed to fetch ID Cards");
      }
    };

    fetchIdCards();
  }, [pagination.currentPage, cardQuery.course]);

  // Effective items per page for display
  const effectiveLimit = cardQuery.course === "cw-nts" ? 8 : PAGE_LIMIT;
  const showingFrom =
    totalCards === 0 ? 0 : (pagination.currentPage - 1) * effectiveLimit + 1;
  const showingTo = (pagination.currentPage - 1) * effectiveLimit + totalCards;

  // Loading progress
  const loadingPercent =
    totalCards > 0 ? Math.round((loadedCardCount / totalCards) * 100) : 0;

  return (
    <div>
      {/* ── Excel export loading overlay ── */}
      {isDownloadingExcel && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-black/50">
          <Loader2 className="h-10 w-10 text-white animate-spin" />
          <p className="text-white font-medium">Exporting excel sheet…</p>
        </div>
      )}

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
                disabled={isDownloadingExcel}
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
              {/* Row 1: Course filter */}
              <div className="flex flex-row gap-3 items-center flex-wrap">
                <label className="text-sm font-bold whitespace-nowrap min-w-[110px]">
                  Card Type
                </label>

                <Select
                  value={cardQuery.course}
                  disabled={isDownloadingExcel}
                  onValueChange={(e) => {
                    setCardQuery((prev) => ({
                      ...prev,
                      course: e as "regular" | "cw-nts",
                    }));
                    setPagination((prev) => ({ ...prev, currentPage: 1 }));
                  }}
                >
                  <SelectTrigger className="w-[160px]">
                    <SelectValue placeholder="Select Course Type" />
                  </SelectTrigger>
                  <SelectContent>
                    {CourseList.map((course) => (
                      <SelectItem key={course} value={course}>
                        {course?.toUpperCase()}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Button
                  onClick={handleDownloadExcel}
                  disabled={isDownloadingExcel}
                  className="bg-green-500 text-white hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isDownloadingExcel ? (
                    <>
                      <Loader2 className="mr-1 h-4 w-4 animate-spin" />{" "}
                      Exporting…
                    </>
                  ) : (
                    <>
                      Export Excel <Download className="ml-1 h-4 w-4" />
                    </>
                  )}
                </Button>
              </div>

              {/* Row 2: Pagination */}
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
                      disabled={
                        pagination.currentPage === 1 || isDownloadingExcel
                      }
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
                        pagination.currentPage === pagination.totalPages ||
                        isDownloadingExcel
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
                      disabled={isDownloadingExcel}
                      className="w-[70px] h-8 text-sm outline-brand-n border-brand-n"
                      placeholder="pg"
                    />
                    <Button
                      size="sm"
                      className="bg-brand-d text-white h-8"
                      disabled={isDownloadingExcel}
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
              disabled={!allCardsReady || isDownloadingExcel}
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

          {/* Student roll number list */}
          {studentRequests.length === 0 ? (
            <p className="mt-4 text-center text-gray-500 text-sm">
              No ID Cards found for the selected filters.
            </p>
          ) : (
            <div className="mt-2 flex flex-col max-h-[600px] overflow-auto gap-2">
              {studentRequests.map((request, idx) => (
                <div
                  key={request.rollNo}
                  className="p-3 border rounded-lg flex flex-row gap-3 items-center text-sm bg-green-50 border-green-200"
                >
                  <span className="bg-brand-d text-white px-2 py-0.5 rounded text-xs font-bold">
                    {(pagination.currentPage - 1) * effectiveLimit + idx + 1}
                  </span>
                  <span className="font-mono text-xs">{request.rollNo}</span>
                </div>
              ))}
            </div>
          )}
        </aside>

        {/* Cards grid */}
        <div
          ref={cardRef}
          id={`id_cards`}
          className={`${
            cardQuery.course === "cw-nts"
              ? "grid grid-cols-4 w-[2240px]"
              : "grid grid-cols-2 w-[1200px]"
          } overflow-auto`}
        >
          {studentRequests.map((request, idx) => (
            <GreenCardsView
              selectedRequest={request}
              CARD_WIDTH={cardQuery.course === "cw-nts" ? 500 : 600}
              CARD_HEIGHT={cardQuery.course === "cw-nts" ? 560 : 800}
              key={`${request.rollNo}-${idx}`}
              onCardReady={handleCardReady}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default GreenCards;
