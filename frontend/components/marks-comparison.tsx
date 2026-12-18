"use client";

import { useState, useMemo, useRef } from "react";
import Image from "next/image";
import { jsPDF } from "jspdf";
import * as htmlToImage from "html-to-image";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Search,
  Calendar,
  Trophy,
  CheckCircle2,
  XCircle,
  MinusCircle,
  Star,
  Phone,
  User,
  Download,
  Info,
} from "lucide-react";
import { format } from "date-fns";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
  XAxis,
  YAxis,
} from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  getMarksComparisonByRollNumber,
  getTestAnalysisByTestNameAndRollNumber,
  searchStudent,
} from "@/server/server";
import { Alert, AlertDescription } from "@/components/ui/alert";
import toast from "react-hot-toast";
import { useAppSelector } from "./redux/hooks";
import { RootState } from "./redux/store";
import { Form } from "./ui/form";

interface Subject {
  name: string;
  marks: number;
  _id: string;
}

interface TestData {
  _id: string;
  rollNumber: number;
  student: string;
  father: string;
  batch: string;
  subjects: Subject[];
  percentile: number;
  total: number;
  rank: number;
  date: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

interface AnswerKeySelections {
  A?: string;
  B?: string;
  C?: string;
  D?: string;
  BLANK?: string;
  CORRECT?: string;
  INCORRECT?: string;
}

interface AnswerKeyItem {
  questionNo: number;
  option: string;
  subject?: string;
  selections?: AnswerKeySelections;
  _id: string;
}

interface StudentAnswerItem {
  questionNo: number;
  answer: string;
  _id: string;
}

interface TestAnalysisResponse {
  success: boolean;
  message: string;
  data: {
    test: {
      _id: string;
      testName: string;
      testNo: number;
      totalQuestions: number;
      answerKey: AnswerKeyItem[];
    };
    student_analysis: {
      _id: string;
      testId: string;
      rollNo: number;
      answers: StudentAnswerItem[];
      TOTR: number;
      TOTW: number;
      TOTL: number;
    };
  };
}

type QuestionStatus = "correct" | "wrong" | "left" | "bonus";

interface QuestionRow {
  questionNo: number;
  correctOption: string;
  studentAnswer: string;
  status: QuestionStatus;
  marks: number;
  subject: string;
  selections?: AnswerKeySelections;
}

interface SubjectStat {
  subject: string;
  total: number;
  correct: number;
  wrong: number;
  left: number;
  bonus: number;
  marks: number;
}

interface StudentProfile {
  rollNo?: number | string;
  name?: string;
  mobileNumber?: string;
  phone?: string;
  sessionYear?: string;
  status?: string;
  batch?: string;
  image?: { url?: string };
  parent?: {
    fatherName?: string;
    parentContact?: string;
  };
}

export function MarksComparison() {
  const [searchRollNumber, setSearchRollNumber] = useState("");
  const [testData, setTestData] = useState<TestData[]>([]);
  const [selectedTest, setSelectedTest] = useState<TestData | null>(null);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [testAnalysis, setTestAnalysis] = useState<TestAnalysisResponse | null>(
    null,
  );
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [questionSearch, setQuestionSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | QuestionStatus>(
    "all",
  );
  const [subjectFilter, setSubjectFilter] = useState<string>("all");
  const [studentProfile, setStudentProfile] = useState<StudentProfile | null>(
    null,
  );
  const [profileLoading, setProfileLoading] = useState(false);
  const [exportingProfile, setExportingProfile] = useState(false);
  const [exportingAnalysis, setExportingAnalysis] = useState(false);
  const profileReportRef = useRef<HTMLDivElement>(null);
  const analysisReportRef = useRef<HTMLDivElement>(null);

  // Capture a hidden DOM node and scale it to fit a single A4 page
  const exportNodeToSinglePagePDF = async (
    node: HTMLElement,
    filename: string,
  ) => {
    const dataUrl = await htmlToImage.toPng(node, {
      pixelRatio: 2,
      backgroundColor: "#ffffff",
    });

    const img = new window.Image();
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = dataUrl;
    });

    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
      compress: true,
    });

    const pageWidth = 210;
    const pageHeight = 297;
    const imgRatio = img.height / img.width;

    let renderWidth = pageWidth;
    let renderHeight = pageWidth * imgRatio;

    if (renderHeight > pageHeight) {
      const scale = pageHeight / renderHeight;
      renderWidth *= scale;
      renderHeight *= scale;
    }

    const x = (pageWidth - renderWidth) / 2;
    const y = 0;

    pdf.addImage(dataUrl, "PNG", x, y, renderWidth, renderHeight);
    pdf.save(filename);
  };

  // Export student profile + all attended tests as a single-page PDF
  const handleExportProfilePDF = async () => {
    if (!profileReportRef.current) return;
    setExportingProfile(true);
    const toastId = toast.loading("Generating PDF...");
    try {
      await exportNodeToSinglePagePDF(
        profileReportRef.current,
        `student-report-${searchRollNumber || "details"}.pdf`,
      );
      toast.success("PDF downloaded", { id: toastId });
    } catch (err) {
      console.error("Error exporting profile PDF:", err);
      toast.error("Failed to generate PDF", { id: toastId });
    } finally {
      setExportingProfile(false);
    }
  };

  // Export the detailed question-wise analysis as a single-page PDF
  const handleExportAnalysisPDF = async () => {
    if (!analysisReportRef.current) return;
    setExportingAnalysis(true);
    const toastId = toast.loading("Generating PDF...");
    try {
      await exportNodeToSinglePagePDF(
        analysisReportRef.current,
        `detail-analysis-${selectedTest?.name || "test"}-${selectedTest?.rollNumber || ""}.pdf`,
      );
      toast.success("PDF downloaded", { id: toastId });
    } catch (err) {
      console.error("Error exporting analysis PDF:", err);
      toast.error("Failed to generate PDF", { id: toastId });
    } finally {
      setExportingAnalysis(false);
    }
  };

  // Function to fetch the searched student's profile details
  const fetchStudentProfile = async (rollNumber: number) => {
    setProfileLoading(true);
    try {
      const result = await searchStudent(String(rollNumber));
      const students = Array.isArray(result) ? result : result ? [result] : [];
      const match =
        students.find(
          (student: StudentProfile) =>
            String(student.rollNo) === String(rollNumber),
        ) || students[0];
      setStudentProfile(match || null);
    } catch (err) {
      setStudentProfile(null);
    } finally {
      setProfileLoading(false);
    }
  };

  // Function to handle search
  const handleSearch = async () => {
    if (!searchRollNumber || searchRollNumber.trim() === "") {
      toast.error("Please enter a roll number to search");
      return;
    }

    setLoading(true);
    setStudentProfile(null);
    try {
      const response = await getMarksComparisonByRollNumber(
        Number(searchRollNumber),
      );
      if (response.length === 0) {
        toast.error("No test records found for this roll number");
        setTestData([]);
        return;
      }
      setTestData(response);
      setSelectedTest(null);
      fetchStudentProfile(Number(searchRollNumber));
    } catch (err) {
      toast.error("No test records found for this roll number");
      setTestData([]);
    } finally {
      setLoading(false);
    }
  };

  // Function to fetch detailed question-wise analysis for a test
  const fetchTestAnalysis = async (testName: string, rollNumber: number) => {
    setAnalysisLoading(true);
    setTestAnalysis(null);
    try {
      const response = await getTestAnalysisByTestNameAndRollNumber({
        testname: testName,
        rollNumber,
      });
      setTestAnalysis(response);
    } catch (err) {
      toast.error("Failed to fetch detailed analysis");
    } finally {
      setAnalysisLoading(false);
    }
  };

  // Function to handle test selection
  const handleTestSelect = (test: TestData) => {
    setSelectedTest(test);
    setIsModalOpen(true);
    setQuestionSearch("");
    setStatusFilter("all");
    setSubjectFilter("all");
    fetchTestAnalysis(test.name, test.rollNumber);
  };

  // Truncate long test names for table display
  const truncateName = (name: string, maxLength = 25) =>
    name.length > maxLength
      ? `${name.slice(0, maxLength).toUpperCase()}...`
      : name.toUpperCase();

  // Function to get subject statistics from all tests
  const getSubjectStats = (subjectName: string) => {
    // Extract all subject marks with the given name, keeping track of the test
    const entries = testData.flatMap((test) =>
      test.subjects
        .filter(
          (subject) => subject.name.toLowerCase() === subjectName.toLowerCase(),
        )
        .map((subject) => ({ marks: subject.marks, testName: test.name })),
    );

    if (entries.length === 0) {
      return {
        average: 0,
        highest: 0,
        lowest: 0,
        highestTestName: "",
        lowestTestName: "",
      };
    }

    const average =
      entries.reduce((sum, entry) => sum + entry.marks, 0) / entries.length;
    const highestEntry = entries.reduce((max, entry) =>
      entry.marks > max.marks ? entry : max,
    );
    const lowestEntry = entries.reduce((min, entry) =>
      entry.marks < min.marks ? entry : min,
    );

    return {
      average: Math.round(average * 10) / 10,
      highest: highestEntry.marks,
      lowest: lowestEntry.marks,
      highestTestName: highestEntry.testName,
      lowestTestName: lowestEntry.testName,
    };
  };

  // Get stats for each subject
  const physicsStats = getSubjectStats("physics");
  const chemistryStats = getSubjectStats("chemistry");
  const biologyStats = getSubjectStats("biology");

  // Function to get rank badge color
  const getRankBadge = (rank: number) => {
    if (rank === 1) return "bg-yellow-100 text-yellow-800 border-yellow-200";
    if (rank === 2) return "bg-gray-100 text-gray-800 border-gray-200";
    if (rank === 3) return "bg-orange-100 text-orange-800 border-orange-200";
    return "bg-blue-100 text-blue-800 border-blue-200";
  };

  // Function to get performance icon
  const getPerformanceIcon = (marks: number, average: number) => {
    if (marks > average) {
      return <TrendingUp className="h-4 w-4 text-green-600" />;
    } else {
      return <TrendingDown className="h-4 w-4 text-red-600" />;
    }
  };

  // Function to get subject mark for a specific test
  const getSubjectMark = (test: TestData, subjectName: string) => {
    const subject = test.subjects.find(
      (s) => s.name.toLowerCase() === subjectName.toLowerCase(),
    );
    return subject ? subject.marks : 0;
  };

  // Merge answer key with student answers to build per-question analysis
  const questionRows: QuestionRow[] = useMemo(() => {
    if (!testAnalysis) return [];
    const { test, student_analysis } = testAnalysis.data;
    const studentAnswerMap = new Map(
      student_analysis.answers.map((a) => [a.questionNo, a.answer]),
    );

    return [...test.answerKey]
      .sort((a, b) => a.questionNo - b.questionNo)
      .map((key) => {
        const studentAnswer = (
          studentAnswerMap.get(key.questionNo) ?? ""
        ).trim();
        const correctOption = key.option.toLowerCase();
        // Questions with no option or all four options marked correct are treated as bonus
        const normalizedOption = correctOption.replace(/[^abcd]/g, "");
        const isBonus =
          normalizedOption.length === 0 ||
          new Set(normalizedOption.split("")).size === 4;

        let status: QuestionStatus;
        let marks: number;
        if (isBonus) {
          status = "bonus";
          marks = 4;
        } else if (!studentAnswer) {
          status = "left";
          marks = 0;
        } else if (correctOption.includes(studentAnswer.toLowerCase())) {
          status = "correct";
          marks = 4;
        } else {
          status = "wrong";
          marks = -1;
        }

        return {
          questionNo: key.questionNo,
          correctOption: key.option.toUpperCase(),
          studentAnswer: studentAnswer ? studentAnswer.toUpperCase() : "-",
          status,
          marks,
          subject: key.subject && key.subject.trim() ? key.subject.trim() : "-",
          selections: key.selections,
        };
      });
  }, [testAnalysis]);

  // Aggregate per-subject totals (questions, correct/wrong/left, marks)
  const subjectStats: SubjectStat[] = useMemo(() => {
    const map = new Map<string, SubjectStat>();
    questionRows.forEach((row) => {
      if (!map.has(row.subject)) {
        map.set(row.subject, {
          subject: row.subject,
          total: 0,
          correct: 0,
          wrong: 0,
          left: 0,
          bonus: 0,
          marks: 0,
        });
      }
      const stat = map.get(row.subject)!;
      stat.total += 1;
      stat.marks += row.marks;
      if (row.status === "bonus") stat.bonus += 1;
      else if (row.status === "correct") stat.correct += 1;
      else if (row.status === "wrong") stat.wrong += 1;
      else stat.left += 1;
    });
    return Array.from(map.values()).sort((a, b) =>
      a.subject.localeCompare(b.subject),
    );
  }, [questionRows]);

  // Apply question number search, status filter and subject filter
  const filteredQuestionRows = useMemo(() => {
    return questionRows.filter((row) => {
      const matchesSearch =
        !questionSearch.trim() ||
        row.questionNo.toString().includes(questionSearch.trim());
      const matchesStatus =
        statusFilter === "all" || row.status === statusFilter;
      const matchesSubject =
        subjectFilter === "all" || row.subject === subjectFilter;
      return matchesSearch && matchesStatus && matchesSubject;
    });
  }, [questionRows, questionSearch, statusFilter, subjectFilter]);

  const performanceChartConfig: ChartConfig = {
    correct: { label: "Correct", color: "#16a34a" },
    wrong: { label: "Wrong", color: "#dc2626" },
    left: { label: "Left", color: "#2563eb" },
    bonus: { label: "Bonus", color: "#d4af37" },
  };

  // Pie chart respects the selected subject filter, bar/line charts show all subjects
  const pieData = useMemo(() => {
    if (subjectFilter === "all") {
      return [
        {
          key: "correct",
          label: "Correct",
          value: questionRows.filter((r) => r.status === "correct").length,
        },
        {
          key: "wrong",
          label: "Wrong",
          value: questionRows.filter((r) => r.status === "wrong").length,
        },
        {
          key: "left",
          label: "Left",
          value: questionRows.filter((r) => r.status === "left").length,
        },
        {
          key: "bonus",
          label: "Bonus",
          value: questionRows.filter((r) => r.status === "bonus").length,
        },
      ];
    }
    const stat = subjectStats.find((s) => s.subject === subjectFilter);
    return [
      { key: "correct", label: "Correct", value: stat?.correct || 0 },
      { key: "wrong", label: "Wrong", value: stat?.wrong || 0 },
      { key: "left", label: "Left", value: stat?.left || 0 },
      { key: "bonus", label: "Bonus", value: stat?.bonus || 0 },
    ];
  }, [questionRows, subjectStats, subjectFilter]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Test Results</h1>
        <p className="text-gray-600">
          Compare student performance across class tests
        </p>
      </div>

      {/* Search section */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Search className="h-5 w-5" />
            Search Student by Roll Number
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col lg:flex-row gap-6 lg:items-start">
            <div className="flex flex-col sm:flex-row gap-2 items-center">
              <form className="w-[65%] flex flex-row gap-4">
                <div className="relative  sm:w-80">
                  <Input
                    type="number"
                    placeholder="Enter roll number"
                    value={searchRollNumber}
                    onChange={(e) => setSearchRollNumber(e.target.value)}
                    className="w-full"
                  />
                </div>
                <Button
                  onClick={handleSearch}
                  disabled={loading}
                  className="w-full sm:w-auto"
                >
                  {loading ? "Searching..." : "Search"}
                </Button>
              </form>
            </div>

            {testData.length > 0 && (profileLoading || studentProfile) && (
              <div className="flex-1 border-t lg:border-t-0 lg:border-l pt-4 lg:pt-0 lg:pl-6">
                {profileLoading ? (
                  <p className="text-center text-gray-500">
                    Loading student details...
                  </p>
                ) : (
                  studentProfile && (
                    <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
                      <Image
                        src={
                          studentProfile.image?.url ||
                          "https://placehold.co/200x200/png"
                        }
                        alt={studentProfile.name || "Student"}
                        width={80}
                        height={80}
                        className="rounded-lg h-40 w-40 object-cover border-4 border-slate-200 shadow-md"
                      />
                      <div className="grid grid-cols-1  gap-x-8 gap-y-2 flex-1">
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-gray-400" />
                          <span className="text-sm text-gray-500">
                            Student Name &amp; Batch:
                          </span>
                          <span className="font-semibold uppercase">
                            {studentProfile.name || "-"} |{" "}
                            {studentProfile.batch || "-"}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-gray-400" />
                          <span className="text-sm text-gray-500">
                            Session Year &amp; Status
                          </span>
                          <span className="font-semibold">
                            {studentProfile.sessionYear || " - "} {" | "}
                            {/* <span className="font-semibold uppercase"> */}
                            {studentProfile.status || "-"}
                            {/* </span> */}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-gray-400" />
                          <span className="text-sm text-gray-500">
                            Father Name:
                          </span>
                          <span className="font-semibold uppercase">
                            {studentProfile.parent?.fatherName || "-"}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Phone className="h-4 w-4 text-gray-400" />
                          <span className="text-sm text-gray-500">
                            Contact Number (S.C.N/P.C.N) :
                          </span>
                          <span className="font-semibold">
                            {studentProfile.mobileNumber ||
                              studentProfile.phone ||
                              " / "}
                            {" / "}
                            {studentProfile.parent?.parentContact || "-"}
                          </span>
                        </div>
                        {/* <div className="flex items-center gap-2">
                          <Phone className="h-4 w-4 text-gray-400" />
                          <span className="text-sm text-gray-500">
                            Father Mobile:
                          </span>
                          <span className="font-semibold">
                            {studentProfile.parent?.parentContact || "-"}
                          </span>
                        </div> */}

                        {/* <div className="flex items-center gap-2">
                          <Info className="h-4 w-4 text-gray-400" />
                          <span className="text-sm text-gray-500">Status:</span>
                          <span className="font-semibold uppercase">
                            {studentProfile.status || "-"}
                          </span>
                        </div> */}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleExportProfilePDF}
                          disabled={exportingProfile}
                          className="shrink-0 w-fit"
                        >
                          <Download className="h-4 w-4 mr-1" />
                          {exportingProfile ? "Generating..." : "Download PDF"}
                        </Button>
                      </div>
                    </div>
                  )
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Hidden printable profile + test history report (captured for PDF export) */}
      <div style={{ height: 0, overflow: "hidden" }}>
        <div
          ref={profileReportRef}
          className="bg-white text-black p-6"
          style={{ width: "794px" }}
        >
          <h1 className="text-xl font-bold border-b pb-2 mb-3">
            Student Test Report
          </h1>
          <div className="flex gap-4 mb-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={
                studentProfile?.image?.url || "https://placehold.co/200x200/png"
              }
              alt="student"
              crossOrigin="anonymous"
              style={{
                width: 90,
                height: 90,
                objectFit: "cover",
                borderRadius: 8,
              }}
            />
            <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-[11px] flex-1">
              <div>
                <b>Roll No:</b> {searchRollNumber || studentProfile?.rollNo}
              </div>
              <div>
                <b>Name:</b> {studentProfile?.name || "-"}
              </div>
              <div>
                <b>Father Name:</b> {studentProfile?.parent?.fatherName || "-"}
              </div>
              <div>
                <b>Student Mobile:</b>{" "}
                {studentProfile?.mobileNumber || studentProfile?.phone || "-"}
              </div>
              <div>
                <b>Father Mobile:</b>{" "}
                {studentProfile?.parent?.parentContact || "-"}
              </div>
              <div>
                <b>Session Year:</b> {studentProfile?.sessionYear || "-"}
              </div>
              <div>
                <b>Status:</b> {studentProfile?.status || "-"}
              </div>
            </div>
          </div>

          <table className="w-full border-collapse text-[9px]">
            <thead>
              <tr className="bg-gray-100">
                <th className="border px-1 py-0.5 text-left">Date</th>
                <th className="border px-1 py-0.5 text-left">Test Name</th>
                <th className="border px-1 py-0.5">Physics</th>
                <th className="border px-1 py-0.5">Chemistry</th>
                <th className="border px-1 py-0.5">Biology</th>
                <th className="border px-1 py-0.5">Total</th>
                <th className="border px-1 py-0.5">Percentile</th>
                <th className="border px-1 py-0.5">Rank</th>
              </tr>
            </thead>
            <tbody>
              {testData.map((test) => (
                <tr key={test._id}>
                  <td className="border px-1 py-0.5">
                    {format(new Date(test.date), "dd/MM/yy")}
                  </td>
                  <td className="border px-1 py-0.5">{test.name}</td>
                  <td className="border px-1 py-0.5 text-center">
                    {getSubjectMark(test, "physics")}
                  </td>
                  <td className="border px-1 py-0.5 text-center">
                    {getSubjectMark(test, "chemistry")}
                  </td>
                  <td className="border px-1 py-0.5 text-center">
                    {getSubjectMark(test, "biology")}
                  </td>
                  <td className="border px-1 py-0.5 text-center font-bold">
                    {test.total}
                  </td>
                  <td className="border px-1 py-0.5 text-center">
                    {test.percentile}%
                  </td>
                  <td className="border px-1 py-0.5 text-center">
                    {test.rank > 0 ? `#${test.rank}` : "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Subject stats cards */}
      {testData.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <div className="w-3 h-3 bg-blue-600 rounded-full"></div>
                Physics
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Average:</span>
                  <span className="font-medium">{physicsStats.average}</span>
                </div>
                <div className="flex flex-row gap-2 justify-between">
                  <div>
                    <span className="text-sm text-gray-600">Highest:</span>
                    {physicsStats.highestTestName && (
                      <p className="text-xs text-gray-500 text-right -mt-1">
                        in {physicsStats.highestTestName}
                      </p>
                    )}
                  </div>
                  <span className="font-medium text-green-600">
                    {physicsStats.highest}
                  </span>
                </div>
                <div className="flex justify-between">
                  <div>
                    <span className="text-sm text-gray-600">Lowest:</span>
                    {physicsStats.lowestTestName && (
                      <p className="text-xs text-gray-500 text-right -mt-1">
                        in {physicsStats.lowestTestName}
                      </p>
                    )}
                  </div>
                  <span className="font-medium text-red-600">
                    {physicsStats.lowest}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <div className="w-3 h-3 bg-green-600 rounded-full"></div>
                Chemistry
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Average:</span>
                  <span className="font-medium">{chemistryStats.average}</span>
                </div>
                <div className="flex justify-between">
                  <div>
                    <span className="text-sm text-gray-600">Highest:</span>
                    {chemistryStats.highestTestName && (
                      <p className="text-xs text-gray-500 text-right -mt-1">
                        in {chemistryStats.highestTestName}
                      </p>
                    )}
                  </div>
                  <span className="font-medium text-green-600">
                    {chemistryStats.highest}
                  </span>
                </div>

                <div className="flex justify-between">
                  <div>
                    <span className="text-sm text-gray-600">Lowest:</span>
                    {chemistryStats.lowestTestName && (
                      <p className="text-xs text-gray-500 text-right -mt-1">
                        in {chemistryStats.lowestTestName}
                      </p>
                    )}
                  </div>
                  <span className="font-medium text-red-600">
                    {chemistryStats.lowest}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <div className="w-3 h-3 bg-purple-600 rounded-full"></div>
                Biology
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Average:</span>
                  <span className="font-medium">{biologyStats.average}</span>
                </div>
                <div className="flex justify-between">
                  <div>
                    <span className="text-sm text-gray-600">Highest:</span>
                    {biologyStats.highestTestName && (
                      <p className="text-xs text-gray-500 text-right -mt-1">
                        in {biologyStats.highestTestName}
                      </p>
                    )}
                  </div>
                  <span className="font-medium text-green-600">
                    {biologyStats.highest}
                  </span>
                </div>

                <div className="flex justify-between">
                  <div>
                    <span className="text-sm text-gray-600">Lowest:</span>
                    {biologyStats.lowestTestName && (
                      <p className="text-xs text-gray-500 text-right -mt-1">
                        in {biologyStats.lowestTestName}
                      </p>
                    )}
                  </div>
                  <span className="font-medium text-red-600">
                    {biologyStats.lowest}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Test data table */}
      {testData.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                Test Records for {testData[0]?.student?.toLocaleUpperCase()}
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Test Date</TableHead>
                    <TableHead>Test Name</TableHead>
                    <TableHead>Total Marks</TableHead>
                    <TableHead>Percentile</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {testData.map((test) => {
                    if (Number(test.rank) === 0 || Number(test.rank) < 0) {
                      return (
                        <TableRow
                          key={test._id}
                          className={
                            selectedTest?._id === test._id
                              ? "bg-red-100"
                              : "bg-red-50"
                          }
                        >
                          <TableCell>
                            {format(new Date(test.date), "dd MMM yyyy")}
                          </TableCell>
                          <TableCell title={test?.name?.toUpperCase()}>
                            {truncateName(test?.name).toUpperCase()}
                          </TableCell>
                          <TableCell className="font-bold">-</TableCell>
                          <TableCell>-</TableCell>
                          <TableCell className="text-right">
                            <span className="px-2 py-1 rounded-lg bg-red-500 text-white">
                              Student Was Absent In This Test
                            </span>
                          </TableCell>
                        </TableRow>
                      );
                    } else {
                      return (
                        <TableRow
                          key={test._id}
                          className={
                            selectedTest?._id === test._id ? "bg-blue-50" : ""
                          }
                        >
                          <TableCell>
                            {format(new Date(test.date), "dd MMM yyyy")}
                          </TableCell>
                          <TableCell title={test.name}>
                            {truncateName(test.name)}
                          </TableCell>
                          <TableCell className="font-bold">
                            {test.total}
                          </TableCell>
                          <TableCell>{test?.percentile?.toFixed(2)}%</TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleTestSelect(test)}
                              className={
                                selectedTest?._id === test._id
                                  ? "bg-blue-100"
                                  : ""
                              }
                            >
                              Detail Analysis
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    }
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {testData.length === 0 && !loading && (
        <Card>
          <CardContent className="py-10">
            <div className="text-center text-gray-500">
              <BarChart3 className="h-12 w-12 mx-auto mb-4 opacity-30" />
              <p>
                Search for a student by roll number to view their test results
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Test Detail Analysis Sidebar */}
      <Sheet open={isModalOpen} onOpenChange={setIsModalOpen}>
        <SheetContent
          side="right"
          className="w-full sm:max-w-none sm:w-[70vw] overflow-y-auto"
        >
          <SheetHeader>
            <SheetTitle className="flex items-center justify-between gap-2 pr-8">
              <span className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-blue-600" />
                Detail Analysis
              </span>
              {testAnalysis && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExportAnalysisPDF}
                  disabled={exportingAnalysis}
                >
                  <Download className="h-4 w-4 mr-1" />
                  {exportingAnalysis ? "Generating..." : "Download PDF"}
                </Button>
              )}
            </SheetTitle>
          </SheetHeader>

          {selectedTest && (
            <div className="space-y-6">
              {/* Basic details */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="space-y-1">
                  <p className="text-sm font-medium text-gray-500">Test Name</p>
                  <p className="font-semibold">
                    {selectedTest?.name?.toUpperCase()}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-gray-500">Date</p>
                  <div className="flex items-center gap-1">
                    <Calendar className="h-4 w-4 text-gray-400" />
                    <p className="font-semibold">
                      {format(new Date(selectedTest.date), "dd MMM yyyy")}
                    </p>
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-gray-500">Rank</p>
                  <span
                    className={`inline-flex px-3 py-1 rounded-full text-sm font-medium border ${getRankBadge(selectedTest.rank)}`}
                  >
                    #{selectedTest.rank}
                  </span>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-gray-500">
                    Percentile
                  </p>
                  <p className="font-semibold text-lg text-blue-600">
                    {selectedTest.percentile}%
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium text-gray-500">
                  Subject-wise Marks
                </p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {selectedTest.subjects.map((subject) => (
                    <div
                      key={subject._id}
                      className="flex justify-between items-center py-1 px-2 bg-gray-50 rounded"
                    >
                      <span className="font-medium capitalize">
                        {subject.name}
                      </span>
                      <span className="font-semibold">{subject.marks}</span>
                    </div>
                  ))}
                  <div className="flex justify-between items-center py-1 px-2 bg-gray-100 rounded font-bold">
                    <span>Total</span>
                    <span>{selectedTest.total}</span>
                  </div>
                </div>
              </div>

              {/* Detailed question-wise analysis */}
              <div className="space-y-3 border-t pt-4">
                <p className="text-sm font-medium text-gray-500">
                  Detailed Question Analysis
                </p>

                {analysisLoading && (
                  <p className="text-center text-gray-500 py-6">
                    Loading detailed analysis...
                  </p>
                )}

                {!analysisLoading && testAnalysis && (
                  <>
                    {/* Summary */}
                    <div className="grid grid-cols-3 gap-2">
                      <div className="flex flex-col items-center py-2 rounded bg-green-50 border border-green-200">
                        <span className="text-lg font-bold text-green-700">
                          {testAnalysis.data.student_analysis.TOTR}
                        </span>
                        <span className="text-xs text-green-700">Correct</span>
                      </div>
                      <div className="flex flex-col items-center py-2 rounded bg-red-50 border border-red-200">
                        <span className="text-lg font-bold text-red-700">
                          {testAnalysis.data.student_analysis.TOTW}
                        </span>
                        <span className="text-xs text-red-700">Wrong</span>
                      </div>
                      <div className="flex flex-col items-center py-2 rounded bg-blue-50 border border-blue-200">
                        <span className="text-lg font-bold text-blue-700">
                          {testAnalysis.data.student_analysis.TOTL}
                        </span>
                        <span className="text-xs text-blue-700">Left</span>
                      </div>
                    </div>

                    {/* Subject-wise summary */}
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-gray-500">
                        Subject-wise Summary ({subjectStats.length} subject
                        {subjectStats.length !== 1 ? "s" : ""})
                      </p>
                      <div className="overflow-x-auto rounded border">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Subject</TableHead>
                              <TableHead className="text-center">
                                Questions
                              </TableHead>
                              <TableHead className="text-center">
                                Correct
                              </TableHead>
                              <TableHead className="text-center">
                                Wrong
                              </TableHead>
                              <TableHead className="text-center">
                                Left
                              </TableHead>
                              <TableHead className="text-center">
                                Bonus
                              </TableHead>
                              <TableHead className="text-center">
                                Marks
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {subjectStats.map((stat) => (
                              <TableRow key={stat.subject}>
                                <TableCell className="font-medium uppercase">
                                  {stat.subject}
                                </TableCell>
                                <TableCell className="text-center">
                                  {stat.total}
                                </TableCell>
                                <TableCell className="text-center text-green-700 font-semibold">
                                  {stat.correct}
                                </TableCell>
                                <TableCell className="text-center text-red-700 font-semibold">
                                  {stat.wrong}
                                </TableCell>
                                <TableCell className="text-center text-blue-700 font-semibold">
                                  {stat.left}
                                </TableCell>
                                <TableCell
                                  className="text-center font-semibold"
                                  style={{ color: "#b8860b" }}
                                >
                                  {stat.bonus}
                                </TableCell>
                                <TableCell className="text-center font-bold">
                                  {stat.marks}
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    </div>

                    {/* Performance graphs */}
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-gray-500">
                        Performance Graphs
                      </p>
                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                        {/* Pie chart: correct/wrong/left split for selected subject (or overall) */}
                        <div className="border rounded-lg p-2">
                          <p className="text-xs text-center font-medium text-gray-500 mb-1">
                            {subjectFilter === "all"
                              ? "Overall Split"
                              : `${subjectFilter} Split`}
                          </p>
                          <ChartContainer
                            config={performanceChartConfig}
                            className="w-full"
                          >
                            <PieChart>
                              <ChartTooltip
                                cursor={false}
                                content={
                                  <ChartTooltipContent nameKey="label" />
                                }
                              />
                              <Pie
                                data={pieData}
                                dataKey="value"
                                nameKey="label"
                                innerRadius={35}
                                outerRadius={70}
                                paddingAngle={2}
                                strokeWidth={2}
                              >
                                {pieData.map((entry) => (
                                  <Cell
                                    key={entry.key}
                                    fill={
                                      performanceChartConfig[entry.key]
                                        ?.color as string
                                    }
                                  />
                                ))}
                              </Pie>
                              <ChartLegend content={<ChartLegendContent />} />
                            </PieChart>
                          </ChartContainer>
                        </div>

                        {/* Bar chart: subject-wise correct/wrong/left counts */}
                        <div className="border rounded-lg p-2">
                          <p className="text-xs text-center font-medium text-gray-500 mb-1">
                            Subject-wise Breakdown
                          </p>
                          <ChartContainer
                            config={performanceChartConfig}
                            className="w-full"
                          >
                            <BarChart
                              data={subjectStats}
                              margin={{ left: 4, right: 4, top: 8, bottom: 8 }}
                            >
                              <CartesianGrid
                                vertical={false}
                                strokeDasharray="3 3"
                              />
                              <XAxis
                                dataKey="subject"
                                tickLine={false}
                                axisLine={false}
                                interval={0}
                                angle={-25}
                                textAnchor="end"
                                height={45}
                              />
                              <YAxis
                                tickLine={false}
                                axisLine={false}
                                allowDecimals={false}
                              />
                              <ChartTooltip content={<ChartTooltipContent />} />
                              <ChartLegend content={<ChartLegendContent />} />
                              <Bar
                                dataKey="correct"
                                fill={
                                  performanceChartConfig.correct.color as string
                                }
                                radius={2}
                              />
                              <Bar
                                dataKey="wrong"
                                fill={
                                  performanceChartConfig.wrong.color as string
                                }
                                radius={2}
                              />
                              <Bar
                                dataKey="left"
                                fill={
                                  performanceChartConfig.left.color as string
                                }
                                radius={2}
                              />
                              <Bar
                                dataKey="bonus"
                                fill={
                                  performanceChartConfig.bonus.color as string
                                }
                                radius={2}
                              />
                            </BarChart>
                          </ChartContainer>
                        </div>

                        {/* Line chart: subject-wise marks trend */}
                        <div className="border rounded-lg p-2">
                          <p className="text-xs text-center font-medium text-gray-500 mb-1">
                            Subject-wise Marks Trend
                          </p>
                          <ChartContainer
                            config={{
                              marks: {
                                label: "Marks",
                                color: "hsl(var(--chart-1))",
                              },
                            }}
                            className="w-full"
                          >
                            <LineChart
                              data={subjectStats}
                              margin={{ left: 4, right: 4, top: 8, bottom: 8 }}
                            >
                              <CartesianGrid
                                vertical={false}
                                strokeDasharray="3 3"
                              />
                              <XAxis
                                dataKey="subject"
                                tickLine={false}
                                axisLine={false}
                                interval={0}
                                angle={-25}
                                textAnchor="end"
                                height={45}
                              />
                              <YAxis tickLine={false} axisLine={false} />
                              <ChartTooltip content={<ChartTooltipContent />} />
                              <Line
                                type="monotone"
                                dataKey="marks"
                                stroke="hsl(var(--chart-1))"
                                strokeWidth={2}
                                dot={{ r: 3 }}
                                activeDot={{ r: 5 }}
                              />
                            </LineChart>
                          </ChartContainer>
                        </div>
                      </div>
                    </div>

                    {/* Filters */}
                    <div className="flex flex-col gap-2">
                      <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
                        <div className="relative w-full sm:w-48">
                          <Input
                            type="number"
                            placeholder="Search question no."
                            value={questionSearch}
                            onChange={(e) => setQuestionSearch(e.target.value)}
                          />
                        </div>
                        <div className="flex gap-1 flex-wrap">
                          {(
                            [
                              { key: "all", label: "All" },
                              { key: "correct", label: "Correct" },
                              { key: "wrong", label: "Wrong" },
                              { key: "left", label: "Left" },
                              { key: "bonus", label: "Bonus" },
                            ] as const
                          ).map((option) => (
                            <Button
                              key={option.key}
                              size="sm"
                              variant={
                                statusFilter === option.key
                                  ? "default"
                                  : "outline"
                              }
                              onClick={() => setStatusFilter(option.key)}
                            >
                              {option.label}
                            </Button>
                          ))}
                        </div>
                      </div>
                      <div className="flex gap-1 flex-wrap items-center">
                        <span className="text-xs text-gray-500 mr-1">
                          Subject:
                        </span>
                        <Button
                          size="sm"
                          variant={
                            subjectFilter === "all" ? "default" : "outline"
                          }
                          onClick={() => setSubjectFilter("all")}
                        >
                          All
                        </Button>
                        {subjectStats.map((stat) => (
                          <Button
                            key={stat.subject}
                            size="sm"
                            variant={
                              subjectFilter === stat.subject
                                ? "default"
                                : "outline"
                            }
                            onClick={() => setSubjectFilter(stat.subject)}
                            className="uppercase"
                          >
                            {stat.subject}
                          </Button>
                        ))}
                      </div>
                    </div>

                    {/* Question list */}
                    <div className="max-h-[60vh] overflow-y-auto pr-1">
                      {filteredQuestionRows.length === 0 ? (
                        <p className="text-center text-gray-500 py-6">
                          No questions match your filter
                        </p>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                          {filteredQuestionRows.map((row) => {
                            const cardStyles =
                              row.status === "bonus"
                                ? "bg-yellow-50 border-2 border-yellow-500 border-l-8 border-l-yellow-500 shadow-sm"
                                : row.status === "correct"
                                  ? "bg-green-100 border-2 border-green-500 border-l-8 border-l-green-600 shadow-sm"
                                  : row.status === "wrong"
                                    ? "bg-red-100 border-2 border-red-500 border-l-8 border-l-red-600 shadow-sm"
                                    : "bg-blue-100 border-2 border-blue-400 border-l-8 border-l-blue-500 shadow-sm";
                            const textColor =
                              row.status === "bonus"
                                ? "text-yellow-800"
                                : row.status === "correct"
                                  ? "text-green-800"
                                  : row.status === "wrong"
                                    ? "text-red-800"
                                    : "text-blue-800";
                            const badgeStyles =
                              row.status === "bonus"
                                ? "bg-yellow-500 text-white"
                                : row.status === "correct"
                                  ? "bg-green-600 text-white"
                                  : row.status === "wrong"
                                    ? "bg-red-600 text-white"
                                    : "bg-blue-500 text-white";
                            return (
                              <div
                                key={row.questionNo}
                                className={`rounded-lg p-3 ${cardStyles}`}
                              >
                                <div className="flex items-center justify-between mb-2">
                                  <span className="font-extrabold text-base">
                                    Q{row.questionNo}
                                    <span className="ml-1 text-[15px] font-bold uppercase text-gray-500">
                                      ( {row.subject})
                                    </span>
                                  </span>
                                  <span
                                    className={`flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full ${badgeStyles}`}
                                  >
                                    {row.status === "correct" && (
                                      <CheckCircle2 className="h-4 w-4" />
                                    )}
                                    {row.status === "wrong" && (
                                      <XCircle className="h-4 w-4" />
                                    )}
                                    {row.status === "left" && (
                                      <MinusCircle className="h-4 w-4" />
                                    )}
                                    {row.status === "bonus" && (
                                      <Star className="h-4 w-4" />
                                    )}
                                    {row.status === "correct"
                                      ? "Correct"
                                      : row.status === "wrong"
                                        ? "Wrong"
                                        : row.status === "left"
                                          ? "Left"
                                          : "Bonus"}
                                  </span>
                                </div>
                                <div className="grid grid-cols-2 gap-2 text-sm">
                                  <div className=" text-center">
                                    <p className="text-gray-600 text-xs font-medium">
                                      Correct Option
                                    </p>
                                    <p className="font-bold text-center text-green-700">
                                      {row.status === "bonus"
                                        ? "BONUS"
                                        : row.correctOption}
                                    </p>
                                  </div>
                                  <div className=" text-center">
                                    <p className="text-gray-600 text-xs font-medium">
                                      Your Answer
                                    </p>
                                    <p className={`font-bold ${textColor}`}>
                                      {row.studentAnswer}
                                    </p>
                                  </div>
                                </div>

                                {/* Class-wide option selection breakdown for this question */}
                                {row.selections && (
                                  <div className="mt-2 pt-2 border-t border-black/10">
                                    <p className="text-gray-600 text-xs font-medium mb-1">
                                      Student's Response
                                    </p>
                                    <div className="grid grid-cols-4 gap-1 text-[11px] mb-1">
                                      {(["A", "B", "C", "D"] as const).map(
                                        (opt) => (
                                          <div
                                            key={opt}
                                            className={`flex flex-col items-center rounded py-1 ${
                                              row.correctOption
                                                .toLowerCase()
                                                .includes(opt.toLowerCase())
                                                ? "bg-green-200/70 font-bold"
                                                : "bg-white/60"
                                            }`}
                                          >
                                            <span>{opt}</span>
                                            <span>
                                              {row.selections?.[opt] ?? "-"}
                                            </span>
                                          </div>
                                        ),
                                      )}
                                    </div>
                                    <div className="flex justify-between text-[11px] font-medium">
                                      <span className="text-green-700">
                                        Correct:{" "}
                                        {row.selections?.CORRECT ?? "-"}
                                      </span>
                                      <span className="text-red-700">
                                        Incorrect:{" "}
                                        {row.selections?.INCORRECT ?? "-"}
                                      </span>
                                      <span className="text-blue-700">
                                        Left: {row.selections?.BLANK ?? "-"}
                                      </span>
                                    </div>
                                  </div>
                                )}

                                <div
                                  className={`mt-2 text-right font-extrabold text-base ${textColor}`}
                                >
                                  {row.marks > 0 ? `+${row.marks}` : row.marks}{" "}
                                  Marks
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Hidden printable analysis report (captured for PDF export) */}
          {selectedTest && testAnalysis && (
            <div style={{ height: 0, overflow: "hidden" }}>
              <div
                ref={analysisReportRef}
                className="bg-white text-black p-6"
                style={{ width: "794px" }}
              >
                <h1 className="text-lg font-bold border-b pb-2 mb-2">
                  Detailed Analysis - {selectedTest.name}
                </h1>
                <div className="text-[10px] mb-2 flex justify-between">
                  <span>
                    <b>Roll No:</b> {selectedTest.rollNumber}
                  </span>
                  <span>
                    <b>Student:</b>{" "}
                    {studentProfile?.name || selectedTest.student}
                  </span>
                  <span>
                    <b>Date:</b>{" "}
                    {format(new Date(selectedTest.date), "dd/MM/yyyy")}
                  </span>
                </div>
                <div className="flex gap-4 text-[10px] mb-2 font-semibold">
                  <span style={{ color: "#15803d" }}>
                    Correct: {testAnalysis.data.student_analysis.TOTR}
                  </span>
                  <span style={{ color: "#b91c1c" }}>
                    Wrong: {testAnalysis.data.student_analysis.TOTW}
                  </span>
                  <span style={{ color: "#1d4ed8" }}>
                    Left: {testAnalysis.data.student_analysis.TOTL}
                  </span>
                </div>
                <div className="grid grid-cols-12 gap-[2px]">
                  {questionRows.map((row) => {
                    const bg =
                      row.status === "bonus"
                        ? "#fef3c7"
                        : row.status === "correct"
                          ? "#dcfce7"
                          : row.status === "wrong"
                            ? "#fee2e2"
                            : "#dbeafe";
                    const color =
                      row.status === "bonus"
                        ? "#b8860b"
                        : row.status === "correct"
                          ? "#15803d"
                          : row.status === "wrong"
                            ? "#b91c1c"
                            : "#1d4ed8";
                    return (
                      <div
                        key={row.questionNo}
                        style={{
                          backgroundColor: bg,
                          color,
                          fontSize: "6px",
                        }}
                        className="border border-gray-300 px-[2px] py-[1px] text-center leading-tight"
                      >
                        <div className="font-bold">Q{row.questionNo}</div>
                        <div>
                          {row.status === "bonus"
                            ? "BONUS"
                            : `${row.correctOption}/${row.studentAnswer}`}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
