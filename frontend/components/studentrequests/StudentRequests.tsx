"use client";

import React, { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  FileText,
  Eye,
  Search,
  Calendar,
  Users,
  RefreshCw,
  User,
  CreditCard,
  Image as ImageIcon,
} from "lucide-react";
import toast from "react-hot-toast";
import { getAdmissionIDSByDate } from "@/server/server";
import {
  getGreenCardStatus,
  getIDCardInfoByFormNumber,
  getIDCardInfoByRollNumber,
  updateIDCardStatus,
  updateStudentImageAndName,
  requestNewIDCard,
  allowForKits,
} from "@/server/confirmadmission";
import { IAdmissionRequests } from "@/types/payment";
import * as htmlToImage from "html-to-image";
import JsBarcode from "jsbarcode";
import { useRouter } from "next/navigation";
import { useSelector } from "react-redux";
import { RootState } from "../redux/store";
import { Batch } from "@/types/Batch";
import IDCardComponent from "./IDCard";
import { downloadIDCardsPDF } from "../utils/downloadIDCardsPDF";
import { getPhaseNumber } from "../utils/getPhaseNumber";

interface StudentRequest extends IAdmissionRequests {
  rollNo?: number;
  batch?: string;
  session?: string;
  idCard?: boolean;
  rollNoPrefix?: string;
  rollNoSuffix?: string;
  phase?: string;
  greenCard?: boolean;
  examCenter: {
    address: string;
    city: string;
  };
}

interface IDCardRequest {
  rollNo: number;
  reason: string;
}

const StudentRequests = () => {
  const [studentRequests, setStudentRequests] = useState<StudentRequest[]>([]);
  const batches = useSelector((state: RootState) => state.batches);
  const [batchColor, setbatchColor] = useState<
    { batchName: string; color: string }[]
  >([]);
  // console.log(batches);

  const [startDate, setStartDate] = useState<string>(
    new Date().toISOString().split("T")[0],
  );
  const [endDate, setEndDate] = useState<string>(
    new Date().toISOString().split("T")[0],
  );
  const [selectedRequest, setSelectedRequest] = useState<StudentRequest | null>(
    null,
  );
  const [loading, setLoading] = useState(false);
  const [searchMode, setSearchMode] = useState<"date" | "form" | "roll">(
    "roll",
  );
  const [searchValue, setSearchValue] = useState("");
  const [searching, setSearching] = useState(false);
  const [individualStudent, setIndividualStudent] = useState<any>(null);

  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalRecords: 0,
    limit: 20,
  });
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [isRequestIDCardModalOpen, setIsRequestIDCardModalOpen] =
    useState(false);
  const [allowKitModal, setAllowKitModal] = useState(false);
  const [requestIDCardData, setRequestIDCardData] = useState<IDCardRequest>({
    rollNo: 0,
    reason: "",
  });
  const [requestingIDCard, setRequestingIDCard] = useState(false);
  const [updateImage, setUpdateImage] = useState<File | null>(null);
  const [updateName, setUpdateName] = useState("");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);
  const [isGreenCardAndPhase, setIsGreenCardAndPhase] = useState<{
    isGreenCard: boolean;
    phase: string;
    rollNoPrefix: string;
  }>({ isGreenCard: false, phase: "", rollNoPrefix: "" });
  const cardRef = useRef<HTMLDivElement>(null);

  const router = useRouter();

  // Search by form number
  const fetchByFormNumber = async () => {
    try {
      if (!searchValue.trim()) {
        toast.error("Please enter form number");
        return;
      }
      setSearching(true);
      const response = await getIDCardInfoByFormNumber(searchValue.trim());
      setIndividualStudent(response.data);
      setStudentRequests([]);
      toast.success("Student found!");
    } catch (error: any) {
      console.error("Form number search error:", error);
      toast.error(error?.response?.data?.message || "Student not found");
      setIndividualStudent(null);
      setStudentRequests([]);
    } finally {
      setSearching(false);
    }
  };

  // API function to update student ID card status
  const updateStudentIdCard = async (studentId: string | number) => {
    try {
      // console.log(studentId);
      // return;
      const response = await updateIDCardStatus(studentId);
      setStudentRequests((prev) =>
        prev.map((student) =>
          student.rollNo === studentId ? { ...student, idCard: true } : student,
        ),
      );

      toast.success("ID card status updated sucessfully");
    } catch (error: any) {
      console.error(error);
      toast.error(
        error?.response?.data?.message || "Failed to update ID card status",
      );
    }
  };

  // Handle ID card request submission
  const handleRequestIDCard = async (type: "ID_CARD" | "KITS") => {
    try {
      if (!requestIDCardData.rollNo) {
        toast.error("Please enter roll number");
        return;
      }
      if (!requestIDCardData.reason.trim()) {
        toast.error("Please provide a reason");
        return;
      }

      setRequestingIDCard(true);
      let response;
      if (type === "ID_CARD") {
        response = await requestNewIDCard(
          requestIDCardData.rollNo,
          requestIDCardData.reason,
        );
      } else if (type === "KITS") {
        response = await allowForKits(
          requestIDCardData.rollNo,
          requestIDCardData.reason,
        );
      }

      toast.success(
        response?.message || "ID card request submitted successfully!",
      );
      setIsRequestIDCardModalOpen(false);
      setRequestIDCardData({ rollNo: 0, reason: "" });
    } catch (error: any) {
      console.error("Request ID card error:", error);
      toast.error(
        error?.response?.data?.message || "Failed to request ID card",
      );
    } finally {
      setRequestingIDCard(false);
    }
  };

  // Search by roll number
  const fetchByRollNumber = async () => {
    try {
      if (!searchValue.trim()) {
        toast.error("Please enter roll number");
        return;
      }
      setSearching(true);
      const response = await getIDCardInfoByRollNumber(searchValue.trim());
      console.log(response);

      setIndividualStudent(response.data);
      setStudentRequests([]);
      toast.success("Student found!");
    } catch (error: any) {
      console.error("Roll number search error:", error);
      toast.error(error?.response?.data?.message || "Student not found");
      setIndividualStudent(null);
      setStudentRequests([]);
    } finally {
      setSearching(false);
    }
  };

  // Fetch student requests
  const fetchStudentRequests = async (page = 1) => {
    try {
      setLoading(true);
      const response = await getAdmissionIDSByDate(
        startDate,
        endDate,
        page,
        pagination.limit,
      );

      console.log("API Response:", response);

      // Handle different possible response structures
      let requestsData = [];
      if (Array.isArray(response.data?.admissionRequests)) {
        requestsData = response.data.admissionRequests;
      } else {
        requestsData = [];
      }

      setStudentRequests(requestsData);
      setIndividualStudent(null); // Clear individual student when showing date results
      setPagination({
        currentPage: response.data?.pagination?.currentPage || 1,
        totalPages: response.data?.pagination?.totalPages || 1,
        totalRecords: response.data?.pagination?.totalRecords || 0,
        limit: pagination.limit,
      });
    } catch (error: any) {
      console.error("Fetch error:", error);
      toast.error(error.message || "Failed to fetch student requests");
      setStudentRequests([]);
      setPagination({
        currentPage: 1,
        totalPages: 1,
        totalRecords: 0,
        limit: pagination.limit,
      });
    } finally {
      setLoading(false);
    }
  };

  // Constants from IDCard.tsx
  const CARD_WIDTH = 600;
  const CARD_HEIGHT = 800;

  // Generate ID Card using the exact same approach as IDCard.tsx
  const generateIDCardElement = (student: any) => {
    // Create the card element with exact same structure as IDCard.tsx
    const cardDiv = document.createElement("div");
    cardDiv.className = "relative rounded-lg shadow border bg-cover";
    cardDiv.style.cssText = `
      width: ${CARD_WIDTH}px;
      height: ${CARD_HEIGHT}px;
      padding: 16px;
      background-image: url('/logo/id_bg.png');
      display: flex;
      flex-direction: column;
      gap: 5px;
    `;

    cardDiv.innerHTML = `
      <!-- LEFT SHAPE -->
      <div class="bg-blue-500" style="
        clip-path: ellipse(85% 40% at 1% 52%);
        position: absolute;
        top: 70px;
        left: 0;
        width: 40px;
        height: 200px;
        z-index: 10;
      "></div>

      <!-- RIGHT SHAPE -->
      <div class="bg-blue-500" style="
        clip-path: ellipse(85% 40% at 98% 52%);
        position: absolute;
        top: 70px;
        right: 0;
        width: 40px;
        height: 200px;
        z-index: 10;
      "></div>

      <!-- LOGO -->
      <div style="display: flex; justify-content: center;">
        <img src="/logo-placeholder-wide.png" alt="Logo placeholder" style="height: 60px; object-fit: contain;" />
      </div>

      <!-- SESSION -->
      <p style="text-align: center; font-weight: 600; font-size: 0.9rem; margin: 0;">
        SESSION ${student.session || new Date().getFullYear()}
      </p>

      <!-- PHOTO -->
      <div style="display: flex; justify-content: center;">
        <img
          src="${student.image || "https://placehold.co/200x200/png"}"
          style="
            width: 115px;
            height: 115px;
            border-radius: 6px;
            border: 3px solid #0499A3;
            object-fit: cover;
          "
        />
      </div>

      <!-- NAME -->
      <p style="text-align: center; font-weight: bold; font-size: 1.2rem; text-transform: uppercase; margin: 0;">
        ${student.name || "N/A"}
      </p>

      <!-- DETAILS -->
      <p style="text-align: center; font-size: 1rem; margin: 0;">
        <b>ROLL NO:</b> ${student.rollNo || student.formNumber || "N/A"}
      </p>
      <p style="text-align: center; font-size: 1rem; margin: 0;">
        <b>BATCH:</b> ${student.batch || student.class || "N/A"}
      </p>

      <!-- BARCODE -->
      <div style="display: flex; justify-content: center; align-items: center;">
        <svg id="barcode-svg" style="width: 160px; height: 60px; margin: 0 auto;"></svg>
      </div>

      <!-- ADDRESS -->
      <p style="font-size: 0.9rem; line-height: 1.2; text-align: center; font-size: 14px; margin: 0;">
        <b>Centre Add.:</b><br />
       PLOT NO. 5 & 6 DISTRICT CENTER, JAWAHAR NAGAR, KOTA (RAJASTHAN)-324005
      </p>

      <!-- HELP LINE -->
      <p style="font-size: 1rem; font-weight: 600; margin: 0;">
        Help Line Number: +91 92115 58168
      </p>
    `;

    return cardDiv;
  };

  // Generate barcode for the card
  const generateBarcode = (element: HTMLElement, rollNo: string) => {
    const barcodeElement = element.querySelector("#barcode-svg");
    if (barcodeElement) {
      JsBarcode(barcodeElement, rollNo || "000000", {
        format: "CODE128",
        lineColor: "#000",
        width: 2,
        height: 60,
        displayValue: false,
      });
    }
  };

  // Generate professional ID Card as PDF
  const generateProfessionalIDCard = async (student: any) => {
    try {
      // Create the card element
      const cardElement = generateIDCardElement(student);
      
      // Add 'id-card-element' class so the utility can process it properly
      cardElement.classList.add('id-card-element');

      // Add to DOM temporarily for rendering
      cardElement.style.position = "absolute";
      cardElement.style.left = "-9999px";
      cardElement.style.top = "0";
      document.body.appendChild(cardElement);

      // Generate barcode
      generateBarcode(
        cardElement,
        student.rollNo || student.formNumber || "000000",
      );

      // Wait a bit for rendering
      await new Promise((resolve) => setTimeout(resolve, 100));

      await downloadIDCardsPDF(
        [cardElement],
        `${student.name || "Student"}-idcard.pdf`,
        () => {
          toast.success("ID Card downloaded as PDF!");
        }
      );
    } catch (error) {
      console.error(`PDF generation error:`, error);
      toast.error(`Failed to generate PDF ID card`);
    } finally {
      // Clean up - remove the element from DOM
      const tempElements = document.querySelectorAll('div[style*="-9999px"]');
      tempElements.forEach((el) => {
        if (document.body.contains(el)) {
          document.body.removeChild(el);
        }
      });
    }
  };

  // // Helper functions for ID card generation
  // const generateIDCardSVG = async (student: any) => {
  //   console.log(student);
  //   // return;
  //   await generateProfessionalIDCard(student, "svg");
  // };

  // const generateIDCardPNG = async (student: any) => {
  //   await generateProfessionalIDCard(student, "png");
  // };

  const handleViewDetails = (request: StudentRequest) => {
    setSelectedRequest(request);
    setIsDetailsOpen(true);
  };

  // Handle opening update modal
  const handleOpenUpdateModal = () => {
    if (selectedRequest) {
      setUpdateName(selectedRequest.name || "");
      setImagePreview(
        typeof selectedRequest.image === "string"
          ? selectedRequest.image
          : (selectedRequest.image as any)?.url || null,
      );
      setUpdateImage(null);
      setIsUpdateModalOpen(true);
    }
  };

  // Handle image file selection
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUpdateImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Handle update submission
  const handleUpdateSubmit = async () => {
    if (!selectedRequest) return;

    try {
      setUpdating(true);

      const formData = new FormData();
      formData.append("name", updateName);
      formData.append(
        "rollNo",
        (selectedRequest.rollNo || selectedRequest.formNumber)?.toString() ||
          "",
      );

      if (updateImage) {
        formData.append("image", updateImage);
      }

      const response = await updateStudentImageAndName(formData);

      // Update the selected request with new data
      const updatedStudent = response.data;
      setSelectedRequest({
        ...selectedRequest,
        name: updatedStudent.name,
        image: updatedStudent.image,
      });

      // Update in the list if it exists
      if (studentRequests.length > 0) {
        setStudentRequests((prev) =>
          prev.map((student) =>
            student._id === selectedRequest._id
              ? {
                  ...student,
                  name: updatedStudent.name,
                  image: updatedStudent.image,
                }
              : student,
          ),
        );
      }

      // Update individual student if that's what we're viewing
      if (individualStudent && individualStudent._id === selectedRequest._id) {
        setIndividualStudent(updatedStudent);
      }

      toast.success("Student information updated successfully!");
      setIsUpdateModalOpen(false);
    } catch (error: any) {
      console.error("Update error:", error);
      toast.error(
        error?.response?.data?.message ||
          "Failed to update student information",
      );
    } finally {
      setUpdating(false);
    }
  };

  useEffect(() => {
    // console.log(batches);
    if (Array.isArray(batches)) {
      batches.forEach((b: Batch) => {
        // console.log(idx, b);

        if (b.timing === "MORNING") {
          setbatchColor((prev) => [
            ...prev,
            { batchName: b.name.toUpperCase(), color: "bg-cyan-300" },
          ]);
        } else if (b.timing === "EVENING") {
          setbatchColor((prev) => [
            ...prev,
            { batchName: b.name.toUpperCase(), color: "bg-orange-300" },
          ]);
        } else {
        }
      });
    }
  }, []);

  const safeRender = (value: any): string => {
    if (value === null || value === undefined) return "-";
    if (typeof value === "object") {
      if (value.year) return String(value.year);
      if (value._id) return String(value._id);
      if (value.name) return String(value.name);
      return "-";
    }
    return String(value);
  };

  const handleDownloadPDF = async () => {
    if (!cardRef.current || !selectedRequest) return;

    // In StudentRequests, single card is displayed inside cardRef
    // It might be nested, let's find the card or use cardRef.current itself if it has the class
    const cardNode = cardRef.current.querySelector('.id-card-element') as HTMLElement || cardRef.current;
    
    await downloadIDCardsPDF(
      [cardNode],
      `${selectedRequest.name || "Student"}-idcard.pdf`,
      async () => {
        // Only call API to update ID card status if idCard is false
        if (selectedRequest.idCard === false) {
          const studentId = selectedRequest.rollNo || selectedRequest.formNumber;
          if (studentId) {
            try {
              await updateStudentIdCard(studentId);
              toast.success("ID Card downloaded as PDF and status updated!");
            } catch (err) {
              console.error("Failed to update status:", err);
              toast.error("Downloaded PDF but failed to update status");
            }
          } else {
            toast.success("ID Card downloaded as PDF!");
          }
        } else {
          toast.success("ID Card downloaded as PDF!");
        }
      }
    );
  };

  const formatName = (name: string) => {
    if (!name) return "N/A";
    const splitted = name.split(" ");
    let TEXT = "";
    for (let i = 0; i < splitted.length; i++) {
      splitted[i] =
        splitted[i].charAt(0).toUpperCase() +
        splitted[i].slice(1).toLowerCase();
      TEXT += splitted[i] + " ";
    }
    // const NAME = name.charAt(0).toUpperCase() + name.slice(1).toLowerCase();
    return TEXT.trim();
  };

  // Generate barcode when modal opens
  useEffect(() => {
    if (isDetailsOpen && selectedRequest) {
      // Add delay to ensure DOM is ready
      const timer = setTimeout(() => {
        const barcodeElement = document.getElementById("modal-barcode-svg");
        if (barcodeElement) {
          try {
            // Clear any existing content
            barcodeElement.innerHTML = "";

            const rollNumber = selectedRequest.rollNo?.toString() || "000000";

            JsBarcode(barcodeElement, rollNumber, {
              format: "CODE128",
              lineColor: "#000",
              width: 2,
              height: 60,
              displayValue: false,
              background: "#ffffff",
              margin: 10,
            });

            console.log("Barcode generated for:", rollNumber);
          } catch (error) {
            console.error("Barcode generation error:", error);
            // Fallback to text display
            const rollNumber =
              selectedRequest.rollNo?.toString() ||
              selectedRequest.formNumber?.toString() ||
              "000000";
            barcodeElement.innerHTML = `<text x="80" y="35" text-anchor="middle" font-family="monospace" font-size="12" fill="#000">${rollNumber}</text>`;
          }
        }
      }, 200);

      return () => clearTimeout(timer);
    }
  }, [isDetailsOpen, selectedRequest]);

  useEffect(() => {
    fetchStudentRequests();
  }, [startDate, endDate]);

  return (
    <div className="space-y-6 p-6 bg-gradient-to-br from-blue-50 to-indigo-100 min-h-screen">
      {/* Header */}
      <Card className="bg-brand-n text-white border-0 shadow-xl">
        <CardHeader className="pb-8">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-2xl font-bold mb-2">
                Student ID Cards
              </CardTitle>
              <p className="text-blue-100 text-md">Manage student ID cards</p>
            </div>
            <div className="relative">
              <div className="absolute inset-0 bg-white/10 rounded-full blur-xl"></div>
              <div className="relative bg-white/10 rounded-full p-4">
                <Users className="h-8 w-8 text-white" />
              </div>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Enhanced Search Section */}
      <Card className="bg-white/90 backdrop-blur-sm border-0 shadow-lg">
        <CardContent className="p-6">
          {/* Search Mode Selector */}
          <div className="flex gap-2 mb-4">
            {/* <Button
              onClick={() => setSearchMode("date")}
              className={`flex items-center hover:bg-brand-d text-white  hover:text-white gap-2 ${
                searchMode === "date"
                  ? "bg-brand-n text-white"
                  : "bg-white text-black"
              } `}
            >
              <Calendar className="h-4 w-4" />
              By Date
            </Button> */}

            <Button
              variant={searchMode === "roll" ? "default" : "outline"}
              onClick={() => setSearchMode("roll")}
              className={`flex items-center hover:bg-brand-d hover:text-white text-white gap-2 ${
                searchMode === "roll"
                  ? "bg-brand-n text-white"
                  : "bg-white text-black"
              } `}
            >
              <User className="h-4 w-4" />
              By Roll Number
            </Button>
            <Button
              // variant={searchMode === "roll" ? "default" : "outline"}
              onClick={() => router.push("/green-cards")}
              className={`flex items-center bg-brand-l hover:bg-brand-d hover:text-white text-white gap-2 `}
            >
              <User className="h-4 w-4" />
              Additional ID Cards
            </Button>
            <Button
              onClick={() => {
                // setRequestIDCardData({
                //   rollNo: selectedRequest.rollNo || 0,
                //   reason: "",
                // });
                setIsRequestIDCardModalOpen(true);
              }}
              className="bg-brand-n hover:bg-brand-d text-white flex items-center gap-2"
            >
              <FileText className="h-4 w-4" />
              Request New ID Card
            </Button>
            <Button
              onClick={() => {
                // setRequestIDCardData({
                //   rollNo: selectedRequest.rollNo || 0,
                //   reason: "",
                // });
                setAllowKitModal(true);
              }}
              className="bg-brand-n hover:bg-brand-d text-white flex items-center gap-2"
            >
              <FileText className="h-4 w-4" />
              Allow Student For Kits
            </Button>
          </div>

          {/* Search Input */}
          <div className="flex flex-col md:flex-row gap-4 items-end">
            {/* {searchMode === "date" ? (
              <div className="flex-1">
                <Label
                  htmlFor="date"
                  className="text-sm font-medium text-gray-700 flex items-center gap-2"
                >
                  <Calendar className="h-4 w-4" />
                  Select Date Range
                </Label>
                <div className="flex gap-2 mt-1">
                  <Input
                    id="startDate"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="border-gray-300 focus:border-blue-500 focus:ring-blue-200"
                    placeholder="Start Date"
                  />
                  <Input
                    id="endDate"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="border-gray-300 focus:border-blue-500 focus:ring-blue-200"
                    placeholder="End Date"
                  />
                </div>
              </div>
            ) : ( */}
            <div className="flex-1">
              <Label
                htmlFor="searchValue"
                className="text-sm font-medium text-gray-700 flex items-center gap-2"
              >
                {searchMode === "form" ? (
                  <>
                    <FileText className="h-4 w-4" /> Form Number
                  </>
                ) : (
                  <>
                    <User className="h-4 w-4" /> Roll Number
                  </>
                )}
              </Label>
              <Input
                id="searchValue"
                type="text"
                placeholder={`Enter ${
                  searchMode === "form" ? "form number" : "roll number"
                }`}
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === "Enter") {
                    if (searchMode === "form") {
                      fetchByFormNumber();
                    } else {
                      fetchByRollNumber();
                    }
                  }
                }}
                className="mt-1 border-gray-300 focus:border-blue-500 focus:ring-blue-200"
              />
            </div>
            {/* )} */}

            <div className="flex gap-2">
              {searchMode === "date" ? (
                <Button
                  onClick={() => fetchStudentRequests(1)}
                  disabled={loading}
                  className="bg-brand-n hover:bg-brand-d text-white flex items-center gap-2"
                >
                  {loading ? (
                    <RefreshCw className="h-4 w-4 animate-spin" />
                  ) : (
                    <Search className="h-4 w-4" />
                  )}
                  {loading ? "Loading..." : "Search by Date"}
                </Button>
              ) : (
                <>
                  <Button
                    onClick={
                      searchMode === "form"
                        ? fetchByFormNumber
                        : fetchByRollNumber
                    }
                    disabled={searching}
                    className="bg-brand-n hover:bg-brand-d text-white flex items-center gap-2"
                  >
                    {searching ? (
                      <RefreshCw className="h-4 w-4 animate-spin" />
                    ) : (
                      <Search className="h-4 w-4" />
                    )}
                    {searching
                      ? "Searching..."
                      : `Search by ${
                          searchMode === "form" ? "Form" : "Roll"
                        } Number`}
                  </Button>
                  <Button
                    onClick={() => {
                      setSearchValue("");
                      setIndividualStudent(null);
                      setSearchMode("date");
                    }}
                    variant="outline"
                    className="flex items-center text-brand-d gap-2"
                  >
                    <RefreshCw className="h-4 w-4 text-brand-d" />
                    Clear
                  </Button>
                </>
              )}
              <Button
                onClick={() => {
                  router.push("/id-cards");
                }}
                className="bg-brand-n hover:bg-brand-d text-white flex items-center gap-2"
              >
                Bulk ID Card Export
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Individual Student Display */}
      {individualStudent && (
        <Card className="bg-white/90 backdrop-blur-sm border-0 shadow-lg">
          <CardHeader className="bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-t-lg">
            <CardTitle className="flex items-center gap-2 text-xl">
              <User className="h-5 w-5" />
              Student Details - {individualStudent.name}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Student Photo & Basic Info */}
              <div className="space-y-4">
                <div className="flex justify-center">
                  <img
                    src={
                      individualStudent?.image?.url ||
                      "https://placehold.co/150x150/png"
                    }
                    alt={individualStudent.name}
                    className="w-32 h-32 rounded-lg border-2 border-blue-300 object-cover"
                  />
                </div>
                <div className="text-center">
                  <h3 className="text-xl font-bold text-gray-800">
                    {individualStudent.name}
                  </h3>
                  <p className="text-gray-600">
                    {individualStudent.batch || "N/A"}
                  </p>
                </div>
              </div>

              {/* Details */}
              <div className="space-y-3">
                <div className="bg-blue-50 p-3 rounded-lg">
                  <label className="text-sm font-medium text-gray-600">
                    Roll Number
                  </label>
                  <p className="text-lg font-semibold text-gray-800">
                    {individualStudent.rollNo || "N/A"}
                  </p>
                </div>
                <div className="bg-green-50 p-3 rounded-lg">
                  <label className="text-sm font-medium text-gray-600">
                    Session
                  </label>
                  <p className="text-lg font-semibold text-gray-800">
                    {individualStudent.session || "N/A"}
                  </p>
                </div>
                <div className="bg-purple-50 p-3 rounded-lg">
                  <label className="text-sm font-medium text-gray-600">
                    Batch
                  </label>
                  <p className="text-lg font-semibold text-gray-800">
                    {individualStudent.batch || "N/A"}
                  </p>
                </div>
              </div>

              {/* Actions */}
              <div className="space-y-3">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="text-lg font-semibold text-gray-800 mb-3">
                    ID Card Actions
                  </h4>
                  <div className="space-y-2">
                    <Button
                      onClick={async () => {
                        // await new Promise((resolve) =>
                        //   setTimeout(resolve, 3000)
                        console.log(
                          "Clicked view & download, fetching green card status...",
                        );
                        // );
                        getGreenCardStatus(individualStudent.rollNo)
                          .then((res) => {
                            // console.log("RESPONSE HERE ", res);
                            setSelectedRequest(individualStudent);
                            setIsGreenCardAndPhase({
                              isGreenCard: res.data,
                              phase: res.phase,
                              rollNoPrefix: res.rollNoPrefix,
                            });
                            setIsDetailsOpen(true);
                          })
                          .catch((err) => {
                            toast.error("Failed to fetch green card status");
                          });
                      }}
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-2"
                    >
                      <Eye className="h-4 w-4" />
                      View & Download
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Student Requests Table */}
      <Card className="bg-white/90 backdrop-blur-sm border-0 shadow-lg">
        <CardHeader className="bg-brand-n text-white rounded-t-lg">
          <CardTitle className="flex items-center gap-2 text-xl">
            <Users className="h-5 w-5" />
            {individualStudent
              ? "Individual Student Result"
              : `Student Requests (${startDate} to ${endDate})`}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead className="font-semibold text-gray-700">
                    Roll No.
                  </TableHead>
                  <TableHead className="font-semibold text-gray-700">
                    Name
                  </TableHead>
                  <TableHead className="font-semibold text-gray-700">
                    Class
                  </TableHead>
                  {/* <TableHead className="font-semibold text-gray-700">
                    Mobile
                  </TableHead>
                  <TableHead className="font-semibold text-gray-700">
                    Course
                  </TableHead>
                  <TableHead className="font-semibold text-gray-700">
                    Father Name
                  </TableHead>
                  <TableHead className="font-semibold text-gray-700">
                    Mother Name
                  </TableHead>
                  <TableHead className="font-semibold text-gray-700">
                    Parent Contact
                  </TableHead> */}
                  <TableHead className="font-semibold text-gray-700">
                    Printed
                  </TableHead>
                  <TableHead className="font-semibold text-gray-700 text-center">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading || searching ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-8">
                      <RefreshCw className="h-6 w-6 animate-spin mx-auto text-blue-600" />
                      <p className="mt-2 text-gray-600">
                        {searching ? "Searching..." : "Loading requests..."}
                      </p>
                    </TableCell>
                  </TableRow>
                ) : individualStudent ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-8">
                      <User className="h-12 w-12 mx-auto text-green-500 mb-2" />
                      <p className="text-gray-600">
                        Individual student details are displayed above. Use the
                        date search to view multiple requests.
                      </p>
                    </TableCell>
                  </TableRow>
                ) : studentRequests.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-8">
                      <FileText className="h-12 w-12 mx-auto text-gray-400 mb-2" />
                      <p className="text-gray-600">
                        {searchMode === "date"
                          ? "No student requests found for this date."
                          : "No results found. Try a different search term."}
                      </p>
                    </TableCell>
                  </TableRow>
                ) : (
                  studentRequests.map((request) => (
                    <TableRow
                      key={request._id}
                      className="hover:bg-blue-50 transition-colors"
                    >
                      <TableCell className="font-medium text-brand-n">
                        {safeRender(request.rollNo)}
                      </TableCell>
                      <TableCell className="font-medium">
                        {safeRender(request.name)}
                      </TableCell>
                      <TableCell>{safeRender(request.class)}</TableCell>
                      <TableCell className="font-mono text-sm">
                        {safeRender(request.idCard)}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1 justify-center">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={async () => {
                              getGreenCardStatus(request.rollNo)
                                .then((res) => {
                                  handleViewDetails(request);
                                  console.log(res);

                                  setIsGreenCardAndPhase({
                                    isGreenCard: res.data,
                                    phase: res.phase,
                                    rollNoPrefix: res.rollNoPrefix,
                                  });
                                  // setIsDetailsOpen(res.data);
                                })
                                .catch((err) => {
                                  toast.error(
                                    "Failed to fetch green card status",
                                  );
                                });
                            }}
                            className="flex items-center gap-1 text-brand-n hover:text-brand-d hover:bg-blue-50"
                          >
                            <Eye className="h-3 w-3" />
                            View
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {!individualStudent && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-200 px-6 pb-6">
              <div className="text-sm text-gray-600">
                Showing {(pagination.currentPage - 1) * pagination.limit + 1} to{" "}
                {Math.min(
                  pagination.currentPage * pagination.limit,
                  pagination.totalRecords,
                )}{" "}
                of {pagination.totalRecords} results
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    fetchStudentRequests(pagination.currentPage - 1)
                  }
                  disabled={pagination.currentPage === 1 || loading}
                >
                  Previous
                </Button>
                <span className="px-3 py-1 text-sm font-medium">
                  Page {pagination.currentPage} of {pagination.totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    fetchStudentRequests(pagination.currentPage + 1)
                  }
                  disabled={
                    pagination.currentPage === pagination.totalPages || loading
                  }
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Details Modal */}
      <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl">
              <FileText className="h-5 w-5 text-brand-n" />
              Student Request Details - Form #{selectedRequest?.formNumber}
            </DialogTitle>
          </DialogHeader>

          {selectedRequest && (
            <div className="space-y-6 mt-4">
              {/* ID Card Preview */}
              <div className="flex flex-col items-center space-y-4">
                <h3 className="font-semibold text-lg text-gray-800 border-b pb-2 w-full text-center">
                  ID Card Preview
                </h3>

                <div className="flex justify-center">
                  <div
                    ref={cardRef}
                    className="id-card-element relative rounded-lg shadow border bg-cover"
                    style={{
                      width: `${selectedRequest.course === "cw-nts" ? 330 : 560}px`,
                      height: `${selectedRequest.course === "cw-nts" ? 430 : 780}px`,
                      // padding: "16px",
                      backgroundImage: "url('/logo/id_bg.png')",
                      display: "flex",
                      flexDirection: "column",
                      gap: "5px",
                    }}
                  >
                    <div
                      className={`flex w-100 ${selectedRequest.course === "cw-nts" ? "h-[45px]" : "h-[80px]"} text-white `}
                    >
                      <div className="w-[3%] bg-brand-n"></div>
                      <div className="w-[37%] flex justify-center items-center">
                        {" "}
                        <img
                          src="/logo-placeholder-wide.png"
                          style={{
                            height: `${selectedRequest.course === "cw-nts" ? "40px" : "75px"}`,
                            objectFit: "contain",
                          }}
                          alt="Logo placeholder"
                        />
                      </div>
                      <div className="w-[60%] bg-brand-n flex flex-row gap-3  justify-center items-center text-center p-2">
                        <div
                          className={`${selectedRequest.course === "cw-nts" ? "w-[100%]" : "w-[100%]"}  bg-brand-n flex flex-row gap-3  justify-center items-center text-center p-2`}
                        >
                          <div
                            className={`${selectedRequest?.course === "cw-nts" ? "text-xl" : "text-2xl"}  font-semibold`}
                          >
                            ID CARD -{" "}
                          </div>
                          <div
                            className={`${selectedRequest?.course === "cw-nts" ? "text-xl" : "text-4xl"} font-bold`}
                          >
                            {`${selectedRequest?.course === "cw-nts" ? "2026" : selectedRequest?.sessionYear}`}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div
                      className={`w-full ${selectedRequest?.course === "cw-nts" ? "text-2xl" : "text-5xl mt-4"}`}
                    >
                      <p
                        className={`${selectedRequest?.course === "cw-nts" ? "text-xl" : "text-5xl"}  text-red-600  text-center font-extrabold`}
                      >
                        {/* {`${course === "cw-nts" ? "2026" : selectedRequest.student.sessionYear}`} */}
                        PRE-MEDICAL
                      </p>
                      <p
                        className={`${selectedRequest?.course === "cw-nts" ? "text-xl" : "text-4xl mt-2"} text-black  text-center font-extrabold `}
                      >
                        {`${
                          selectedRequest?.course.toUpperCase() === "CW-NTS"
                            ? "CW-NTS 2.0"
                            : selectedRequest?.course.toUpperCase() ===
                                "ACHIEVER"
                              ? `${selectedRequest?.course.toUpperCase()} - [PHASE-${getPhaseNumber(selectedRequest?.batch?.slice(3, 4) ?? "")}]`
                              : `${selectedRequest?.course.toUpperCase()} - [PHASE-${selectedRequest?.batch?.charAt(selectedRequest?.batch?.length - 1)}]`
                        }  `}
                      </p>
                    </div>
                    {/* PHOTO */}
                    {/* PHOTO */}
                    <div
                      className={`w-full h-fit flex justify-center items-center ${selectedRequest?.course === "cw-nts" ? "text-2xl" : "text-5xl mt-2"}  `}
                      style={{ display: "flex", justifyContent: "center" }}
                    >
                      <div className="w-[30%]"></div>
                      <img
                        className="w-[40%] h-[40%]"
                        crossOrigin="anonymous"
                        src={
                          selectedRequest?.image?.url
                            ? selectedRequest?.image?.url
                            : "https://placehold.co/600x400/png"
                        }
                        style={{
                          width: `${selectedRequest?.course === "cw-nts" ? "100px" : "160px"}`,
                          height: `${selectedRequest?.course === "cw-nts" ? "100px" : "160px"}`,
                          borderRadius: "6px",
                          border: "3px solid #0499A3",
                          objectFit: "cover",
                          backgroundColor: "#f3f4f6",
                        }}
                        alt="Student Photo"
                        onError={(e) => {
                          const img = e.target as HTMLImageElement;
                          img.src = "https://placehold.co/600x400/png";
                          // setImageLoaded(true);
                        }}
                        onLoad={() => {
                          console.log("Image loaded successfully");
                          // setImageLoaded(true);
                        }}
                      />

                      <div className="w-[30%] flex justify-center items-center">
                        <div
                          className={`rounded-full w-[80px] h-[80px] ${selectedRequest?.course === "cw-nts" ? "bg-transparent" : "bg-blue-100"}  opacity-45`}
                        ></div>
                      </div>
                    </div>
                    {/* NAME */}
                    <div className="w-full flex flex-row mt-2 relative justify-center items-center">
                      {selectedRequest?.course !== "cw-nts" && (
                        <div className="absolute flex flex-col justify-center items-center gap-5 mt-2 left-2">
                          <div className="w-[20px] h-[20px] border border-black rounded-full bg-green-500"></div>
                          <div className="w-[20px] h-[20px] border border-black rounded-full bg-yellow-500"></div>
                          <div className="w-[20px] h-[20px] border border-black rounded-full bg-red-500"></div>
                        </div>
                      )}

                      <div className="flex justify-center items-center flex-col">
                        <p
                          style={{
                            textAlign: "center",
                            // fontWeight: "bold",
                            // fontSize: "1.2rem",
                            textTransform: "uppercase",
                            margin: "0",
                          }}
                          className={`${selectedRequest?.course === "cw-nts" ? "text-lg" : "text-4xl"}  text-center text-brand-n font-extrabold`}
                        >
                          {selectedRequest?.name || "N/A"}
                        </p>
                        {selectedRequest?.course !== "cw-nts" && (
                          <p
                            className={`text-xl text-center text-black  ${
                              batchColor.find(
                                (b) =>
                                  b.batchName ===
                                  selectedRequest?.batch?.toUpperCase(),
                              )?.color
                            }  mb-1 rounded-sm p-1  font-extrabold`}
                          >
                            {selectedRequest?.batch ?? "N/A"} /{" "}
                            {selectedRequest?.rollNoSuffix ?? "N/A"}
                          </p>
                        )}

                        {/* DETAILS */}
                        <div
                          className={`${isGreenCardAndPhase?.isGreenCard === true ? "bg-green-500" : "bg-red-500"} text-white px-2 py-1 rounded-md mx-4 w-fit mb-1 flex justify-center items-center text-center `}
                        >
                          <p
                            style={{
                              textAlign: "center",
                              // fontSize: "1rem",
                              margin: "0",
                            }}
                            className={`font-bold ${selectedRequest?.course === "cw-nts" ? "text-sm" : "text-2xl"} `}
                          >
                            <b>ROLL No - </b> {selectedRequest?.rollNo || "N/A"}
                          </p>
                        </div>
                      </div>
                    </div>
                    {/* BARCODE */}
                    {selectedRequest?.course !== "cw-nts" && (
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "center",
                          alignItems: "center",
                        }}
                      >
                        <svg
                          id="modal-barcode-svg"
                          style={{
                            width: "250px",
                            height: "100px",
                            margin: "0 auto",
                          }}
                        />
                      </div>
                    )}
                    {selectedRequest?.course === "cw-nts" ? (
                      <div
                        className={`${selectedRequest?.course === "cw-nts" ? "text-sm" : "text-3xl mt-2"}  text-black  text-center font-bold `}
                      >
                        MEDIUM -{" "}
                        {selectedRequest?.medium?.toUpperCase() || "N/A"}
                      </div>
                    ) : (
                      <div
                        className={`${selectedRequest?.course === "cw-nts" ? "text-xl" : "text-3xl"} text-3xl text-black  text-center font-bold mt-2`}
                      >
                        {selectedRequest?.gender?.toLowerCase()?.startsWith("m")
                          ? "S/o "
                          : selectedRequest?.gender
                                ?.toLowerCase()
                                ?.startsWith("m")
                            ? "D/o "
                            : " "}
                        {selectedRequest?.parent?.fatherName?.toUpperCase() ||
                          "N/A"}
                      </div>
                    )}{" "}
                    {/* </div>  */}
                    {/* ADDRESS */}
                    {/* <div className="text-sm text-black/90  text-center font-bold "> */}
                    {selectedRequest?.course === "cw-nts" ? (
                      <div className="text-sm text-black/90  text-center font-bold px-2 ">
                        <div>
                          <b> CENTER: </b>
                          <p>
                            {" "}
                            {selectedRequest?.examCenter?.address?.toUpperCase()}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="text-sm text-black/90  text-center font-bold ">
                        {selectedRequest?.currentAddress?.toUpperCase()}
                      </div>
                    )}
                    {/* </div> */}
                    <div>
                      {selectedRequest?.course === "cw-nts" ? (
                        <>
                          {" "}
                          <div className="text-white absolute bottom-0 w-full  py-2 flex justify-center items-center bg-blue-900 text-center text-x font-bold">
                            Helpline No. +91 92115 58168
                          </div>
                        </>
                      ) : (
                        <>
                          {" "}
                          <div
                            className={` text-white font-bold ${selectedRequest?.course === "cw-nts" ? "text-sm" : "text-xl"}  text-center py-2 border  ${
                              selectedRequest?.batch?.startsWith("MNP")
                                ? "bg-blue-500"
                                : selectedRequest?.batch?.startsWith("MEP")
                                  ? "bg-brand-n"
                                  : "bg-brand-n"
                            }`}
                          >
                            <p>
                              PLOT NO. 5 & 6 DISTRICT CENTER, JAWAHAR NAGAR,
                              KOTA (RAJASTHAN)-324005
                            </p>
                            {/* <p>KOTA, RAJASTHAN-324005</p> */}
                          </div>
                          <div className="bg-white text-black/70 text-center text-sm font-bold">
                            STUDENT WILL NOT BE ALLOWED IN INSTITUTE CAMPUS
                            WITHOUT THIS ID-CARD
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Download Buttons */}
                <div className="flex gap-3 flex-wrap">
                  <Button
                    onClick={handleOpenUpdateModal}
                    className="bg-green-600 hover:bg-green-700 text-white flex items-center gap-2"
                  >
                    <User className="h-4 w-4" />
                    Update Image & Name
                  </Button>
                  <Button
                    onClick={handleDownloadPDF}
                    className="bg-brand-l hover:bg-brand-d text-white flex items-center gap-2"
                  >
                    <CreditCard className="h-4 w-4" />
                    Download PDF
                  </Button>
                </div>
              </div>

              {/* Student Details (Collapsible) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Personal Information */}
                <div className="space-y-4">
                  <h3 className="font-semibold text-lg text-gray-800 border-b pb-2">
                    Personal Information
                  </h3>

                  <div className="space-y-3">
                    <div className="bg-blue-50 p-3 rounded-lg">
                      <label className="text-sm font-medium text-gray-600">
                        Full Name
                      </label>
                      <p className="text-lg font-semibold text-gray-800">
                        {safeRender(selectedRequest.name)}
                      </p>
                    </div>

                    <div className="bg-green-50 p-3 rounded-lg">
                      <label className="text-sm font-medium text-gray-600">
                        Class
                      </label>
                      <p className="text-lg font-semibold text-gray-800">
                        {safeRender(selectedRequest.class)}
                      </p>
                    </div>

                    <div className="bg-purple-50 p-3 rounded-lg">
                      <label className="text-sm font-medium text-gray-600">
                        Course
                      </label>
                      <p className="text-lg font-semibold text-gray-800">
                        {safeRender(selectedRequest.course)}
                      </p>
                    </div>

                    <div className="bg-orange-50 p-3 rounded-lg">
                      <label className="text-sm font-medium text-gray-600">
                        Mobile Number
                      </label>
                      <p className="text-lg font-semibold text-gray-800">
                        {safeRender(selectedRequest.mobileNumber)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Parent Information */}
                <div className="space-y-4">
                  <h3 className="font-semibold text-lg text-gray-800 border-b pb-2">
                    Parent Information
                  </h3>

                  <div className="space-y-3">
                    <div className="bg-blue-50 p-3 rounded-lg">
                      <label className="text-sm font-medium text-gray-600">
                        ID Card Printed
                      </label>
                      <p className="text-lg font-semibold text-gray-800">
                        {safeRender(
                          selectedRequest?.idCard === true ? "Yes" : "No",
                        )}
                      </p>
                    </div>
                    <div className="bg-blue-50 p-3 rounded-lg">
                      <label className="text-sm font-medium text-gray-600">
                        Father's Name
                      </label>
                      <p className="text-lg font-semibold text-gray-800">
                        {safeRender(selectedRequest.parent?.fatherName)}
                      </p>
                    </div>

                    <div className="bg-pink-50 p-3 rounded-lg">
                      <label className="text-sm font-medium text-gray-600">
                        Mother's Name
                      </label>
                      <p className="text-lg font-semibold text-gray-800">
                        {safeRender(selectedRequest.parent?.motherName)}
                      </p>
                    </div>

                    <div className="bg-green-50 p-3 rounded-lg">
                      <label className="text-sm font-medium text-gray-600">
                        Parent Contact
                      </label>
                      <p className="text-lg font-semibold text-gray-800">
                        {safeRender(selectedRequest.parent?.parentContact)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Close Button */}
              <div className="flex justify-end pt-4 border-t">
                <Button
                  variant="outline"
                  onClick={() => setIsDetailsOpen(false)}
                >
                  Close
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Update Image & Name Modal */}
      <Dialog open={isUpdateModalOpen} onOpenChange={setIsUpdateModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl">
              <User className="h-5 w-5 text-green-600" />
              Update Student Information
            </DialogTitle>
          </DialogHeader>

          {selectedRequest && (
            <div className="space-y-6 mt-4">
              {/* Current Info */}
              <div className="bg-blue-50 p-3 rounded-lg">
                <p className="text-sm text-gray-600">
                  Updating for Roll No:{" "}
                  <span className="font-semibold text-gray-800">
                    {selectedRequest.rollNo || selectedRequest.formNumber}
                  </span>
                </p>
              </div>

              {/* Image Upload */}
              <div className="space-y-2">
                <Label htmlFor="updateImage" className="text-sm font-medium">
                  Student Photo (Optional)
                </Label>
                <div className="flex flex-col items-center gap-4">
                  {imagePreview && (
                    <img
                      src={imagePreview}
                      alt="Preview"
                      className="w-32 h-32 rounded-lg border-2 border-blue-300 object-cover"
                    />
                  )}
                  <div className="flex items-center gap-2 w-full">
                    <Input
                      id="updateImage"
                      type="file"
                      accept="image/*"
                      onChange={handleImageChange}
                      className="border-gray-300 focus:border-blue-500"
                    />
                    {updateImage && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setUpdateImage(null);
                          setImagePreview(
                            typeof selectedRequest.image === "string"
                              ? selectedRequest.image
                              : (selectedRequest.image as any)?.url || null,
                          );
                        }}
                        className="text-red-600 hover:text-red-700"
                      >
                        Clear
                      </Button>
                    )}
                  </div>
                  <p className="text-xs text-gray-500">
                    Leave empty to keep current photo
                  </p>
                </div>
              </div>

              {/* Name Input */}
              <div className="space-y-2">
                <Label htmlFor="updateName" className="text-sm font-medium">
                  Student Name
                </Label>
                <Input
                  id="updateName"
                  type="text"
                  value={updateName}
                  onChange={(e) => setUpdateName(e.target.value)}
                  placeholder="Enter student name"
                  className="border-gray-300 focus:border-blue-500"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 justify-end pt-4 border-t">
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsUpdateModalOpen(false);
                    setUpdateImage(null);
                    setImagePreview(null);
                  }}
                  disabled={updating}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleUpdateSubmit}
                  disabled={updating || !updateName.trim()}
                  className="bg-green-600 hover:bg-green-700 text-white flex items-center gap-2"
                >
                  {updating ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    <>
                      <User className="h-4 w-4" />
                      Update
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Request New ID Card Modal */}
      <Dialog
        open={isRequestIDCardModalOpen}
        onOpenChange={setIsRequestIDCardModalOpen}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl">
              <FileText className="h-5 w-5 text-purple-600" />
              Request New ID Card
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-6 mt-4">
            {/* Roll Number */}
            <div className="space-y-2">
              <Label htmlFor="requestRollNo" className="text-sm font-medium">
                Roll Number
              </Label>
              <Input
                id="requestRollNo"
                type="number"
                value={requestIDCardData.rollNo || ""}
                onChange={(e) =>
                  setRequestIDCardData({
                    ...requestIDCardData,
                    rollNo: parseInt(e.target.value) || 0,
                  })
                }
                placeholder="Enter roll number"
                className="border-gray-300 focus:border-blue-500"
                disabled={!!selectedRequest}
              />
              <p className="text-xs text-gray-500">
                {selectedRequest
                  ? "Roll number is auto-filled from selected student"
                  : "Enter the student's roll number"}
              </p>
            </div>

            {/* Reason */}
            <div className="space-y-2">
              <Label htmlFor="requestReason" className="text-sm font-medium">
                Reason for Request
              </Label>
              <textarea
                id="requestReason"
                value={requestIDCardData.reason}
                onChange={(e) =>
                  setRequestIDCardData({
                    ...requestIDCardData,
                    reason: e.target.value,
                  })
                }
                placeholder="Enter reason for requesting new ID card"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:ring-blue-200 focus:outline-none resize-none"
                rows={4}
              />
              <p className="text-xs text-gray-500">
                Example: Lost ID card, Damaged ID card, Name change, etc.
              </p>
            </div>

            {/* Info Banner */}
            <div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
              <p className="text-sm text-blue-800">
                <b>Note:</b> Your request will be reviewed and processed by the
                administration. You will be notified once your new ID card is
                ready.
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 justify-end pt-4 border-t">
              <Button
                variant="outline"
                onClick={() => setIsRequestIDCardModalOpen(false)}
                disabled={requestingIDCard}
              >
                Cancel
              </Button>
              <Button
                onClick={() => handleRequestIDCard("ID_CARD")}
                disabled={requestingIDCard}
                className="bg-brand-n hover:bg-brand-d text-white flex items-center gap-2"
              >
                {requestingIDCard ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <FileText className="h-4 w-4" />
                    Submit Request
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* request ktis */}
      <Dialog open={allowKitModal} onOpenChange={setAllowKitModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl">
              <FileText className="h-5 w-5 text-brand-d" />
              Allow Student to Take Kit from Store
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-6 mt-4">
            {/* Roll Number */}
            <div className="space-y-2">
              <Label htmlFor="requestRollNo" className="text-sm font-medium">
                Roll Number
              </Label>
              <Input
                id="requestRollNo"
                type="number"
                value={requestIDCardData.rollNo || ""}
                onChange={(e) =>
                  setRequestIDCardData({
                    ...requestIDCardData,
                    rollNo: parseInt(e.target.value) || 0,
                  })
                }
                placeholder="Enter roll number"
                className="border-gray-300 focus:border-blue-500"
                disabled={!!selectedRequest}
              />
              <p className="text-xs text-gray-500">
                {selectedRequest
                  ? "Roll number is auto-filled from selected student"
                  : "Enter the student's roll number"}
              </p>
            </div>

            {/* Reason */}
            <div className="space-y-2">
              <Label htmlFor="requestReason" className="text-sm font-medium">
                Reason for Request
              </Label>
              <textarea
                id="requestReason"
                value={requestIDCardData.reason}
                onChange={(e) =>
                  setRequestIDCardData({
                    ...requestIDCardData,
                    reason: e.target.value,
                  })
                }
                placeholder="Enter reason for requesting new ID card"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:ring-blue-200 focus:outline-none resize-none"
                rows={4}
              />
              <p className="text-xs text-gray-500">
                Example: Lost ID card, Damaged ID card, Name change, etc.
              </p>
            </div>

            {/* Info Banner */}
            <div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
              <p className="text-sm text-blue-800">
                <b>Note:</b> Your request will be reviewed and processed by the
                administration.
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 justify-end pt-4 border-t">
              <Button
                variant="outline"
                onClick={() => setIsRequestIDCardModalOpen(false)}
                disabled={requestingIDCard}
              >
                Cancel
              </Button>
              <Button
                onClick={() => handleRequestIDCard("KITS")}
                disabled={requestingIDCard}
                className="bg-brand-n hover:bg-brand-d text-white flex items-center gap-2"
              >
                {requestingIDCard ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <FileText className="h-4 w-4" />
                    Submit Request
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default StudentRequests;
