"use client";

import React, { useEffect, useRef, useState } from "react";
import { Button } from "@heroui/react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  fetStudentKitInfoByRollNumber,
  updateStudentKitDetails,
} from "@/server/sessions";
import toast from "react-hot-toast";
import { KitAssignment, KitItem } from "@/types/kits";
import { Box, Users, ChevronUp } from "lucide-react";
import { getAllKits } from "@/server/server";
import {
  StudentInfo,
  ColorLegend,
  KitSelector,
  SelectAllSubkits,
  ParentKitItem,
  SubkitItem,
  Student,
} from "./student-kit";
import { useAppSelector } from "./redux/hooks";

export default function StudentKitManager() {
  const [rollNo, setRollNo] = useState("");
  const EMAIL = useAppSelector((state) => state.auth.email);
  const [student, setStudent] = useState<Student | null>(null);
  const [selectedKits, setSelectedKits] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [assignedKits, setAssignedKits] = useState<KitAssignment[]>();
  const [initiallyAssignedKits, setInitiallyAssignedKits] = useState<
    KitAssignment[]
  >([]);
  const rollNoCursorRef = useRef<HTMLInputElement>(null);
  const [kits, setKitItems] = useState<KitItem[]>([]);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Go to top button state
  const [showGoToTop, setShowGoToTop] = useState(false);

  // Use the custom hook for utility functions
  const kitManagementUtils = {
    getIsNeedToDisable: (kitID: string, subkitId: string) => {
      const assignedKit = assignedKits?.find((kit) => kit._id === kitID);
      if (!assignedKit) return false;

      if (
        Array.isArray(assignedKit?.SUBKITS) &&
        assignedKit.SUBKITS?.length > 0
      ) {
        const assignedSubkit = assignedKit.SUBKITS.find(
          (subkit) => subkit._id === subkitId,
        );
        if (assignedSubkit) {
          return true;
        }
      }
      return false;
    },

    getValue: (kitId: string, subkitId: string) => {
      const KIT = assignedKits?.find((kit) => kit._id === kitId);
      return Number(KIT?.SUBKITS?.find((s) => s._id === subkitId)?.qty ?? 0);
    },

    areAllSubkitsSelected: (kit: KitItem): boolean => {
      if (!kit.subkits || kit.subkits.length === 0) return false;

      const assignedKit = assignedKits?.find((k) => k._id === kit._id);
      if (!assignedKit || !assignedKit.SUBKITS) return false;

      return kit.subkits.every((subkit) =>
        assignedKit.SUBKITS?.some((s) => s._id === subkit._id),
      );
    },

    areSomeSubkitsSelected: (kit: KitItem): boolean => {
      if (!kit.subkits || kit.subkits.length === 0) return false;

      const assignedKit = assignedKits?.find((k) => k._id === kit._id);
      if (!assignedKit || !assignedKit.SUBKITS) return false;

      const selectedCount = kit.subkits.filter((subkit) =>
        assignedKit.SUBKITS?.some((s) => s._id === subkit._id),
      ).length;

      return selectedCount > 0 && selectedCount < kit.subkits.length;
    },

    canSelectAllSubkits: (kit: KitItem): boolean => {
      if (!kit.subkits || kit.subkits.length === 0) return false;

      // Check if all subkits have enough stock
      const hasStock = kit.subkits.every(
        (subkit) => subkit.totalQty != null && subkit.totalQty >= 1,
      );

      if (!hasStock) return false;

      // For distribution 1 or 2, check if we can assign all subkits within the limit
      if (kit.distribution === 1 || kit.distribution === 2) {
        const totalAssignedQty = kitManagementUtils.getTotalAssignedQty(
          kit._id,
        );
        // Only allow select all if no subkits are currently assigned
        return totalAssignedQty === 0;
      }

      // For distribution 0, allow select all
      return true;
    },

    isSubkitInitiallyAssigned: (kitId: string, subkitId: string): boolean => {
      const initialKit = initiallyAssignedKits.find((kit) => kit._id === kitId);
      if (!initialKit || !initialKit.SUBKITS) return false;
      return initialKit.SUBKITS.some((subkit) => subkit._id === subkitId);
    },

    isKitInitiallyAssigned: (kitId: string): boolean => {
      return initiallyAssignedKits.some((kit) => kit._id === kitId);
    },

    // New function: Check if subkit should be disabled based on distribution rules
    shouldDisableSubkit: (kitId: string, subkitId: string) => {
      const kit = kits.find((k) => k._id === kitId);
      if (!kit || kit.distribution === 0) return false; // Distribution 0 means all subkits can be assigned

      const assignedKit = assignedKits?.find((k) => k._id === kitId);
      if (
        !assignedKit ||
        !assignedKit.SUBKITS ||
        assignedKit.SUBKITS.length === 0
      ) {
        return false; // No subkits assigned yet
      }

      const currentSubkitAssigned = assignedKit.SUBKITS.find(
        (s) => s._id === subkitId,
      );
      const totalAssignedQty = assignedKit.SUBKITS.reduce(
        (sum, subkit) => sum + subkit.qty,
        0,
      );
      const assignedSubkitCount = assignedKit.SUBKITS.length;

      // If the total assigned quantity equals the distribution, disable all subkits
      if (totalAssignedQty >= kit.distribution) {
        return !currentSubkitAssigned; // Only allow currently assigned subkits to remain enabled
      }

      // If quantity is less than distribution but we already have assigned subkits
      if (totalAssignedQty < kit.distribution && assignedSubkitCount > 0) {
        // Only allow the currently assigned subkit(s) and prevent new selections
        return !currentSubkitAssigned;
      }

      return false;
    },

    // Check if we can select more subkits for a kit
    canSelectMoreSubkits: (kitId: string) => {
      const kit = kits.find((k) => k._id === kitId);
      if (!kit || kit.distribution === 0) return true; // Distribution 0 means all subkits can be assigned

      const assignedKit = assignedKits?.find((k) => k._id === kitId);
      if (!assignedKit || !assignedKit.SUBKITS) {
        return true; // No subkits assigned yet
      }

      const totalAssignedQty = assignedKit.SUBKITS.reduce(
        (sum, subkit) => sum + subkit.qty,
        0,
      );
      return totalAssignedQty < kit.distribution;
    },

    // Get the total assigned quantity for a kit
    getTotalAssignedQty: (kitId: string) => {
      const assignedKit = assignedKits?.find((k) => k._id === kitId);
      if (!assignedKit || !assignedKit.SUBKITS) return 0;
      return assignedKit.SUBKITS.reduce((sum, subkit) => sum + subkit.qty, 0);
    },

    disableCheckBoxes: (kitId: string, subkitId: string, isSubkit: boolean) => {
      const returnObj = {
        isAssigned: false,
        isOutOfStock: false,
        isDistributionRestricted: false,
      };

      const KIT = kits.find((kit) => kit._id === kitId);
      if (!isSubkit) {
        if (KIT?.totalQty != null && KIT.totalQty < 1) {
          returnObj.isOutOfStock = true;
        }
        const isAssignedAlready = assignedKits?.find(
          (kit) => kit._id === kitId,
        );
        if (isAssignedAlready) {
          returnObj.isAssigned = true;
        }
      } else {
        const SUBKIT = KIT?.subkits?.find((subkit) => subkit._id === subkitId);

        if (SUBKIT?.totalQty != null && SUBKIT.totalQty < 1) {
          returnObj.isOutOfStock = true;
        }

        const assignedKit = assignedKits?.find((kit) => kit._id === kitId);
        const isAssignedAlready = assignedKit?.SUBKITS?.find(
          (subkit) => subkit._id === subkitId,
        );
        if (isAssignedAlready) {
          returnObj.isAssigned = true;
        }

        // Add distribution-based restriction logic as separate flag
        if (kitManagementUtils.shouldDisableSubkit(kitId, subkitId)) {
          returnObj.isDistributionRestricted = true;
        }
      }

      return returnObj;
    },

    getKitColorClasses: (
      kitId: string,
      subkitId: string,
      isSubkit: boolean,
    ) => {
      const status = kitManagementUtils.disableCheckBoxes(
        kitId,
        subkitId,
        isSubkit,
      );
      const isAssigned = isSubkit
        ? kitManagementUtils.getIsNeedToDisable(kitId, subkitId)
        : assignedKits?.some((kit) => kit._id === kitId);

      // Green: Assigned and in stock
      if (
        isAssigned &&
        !status.isOutOfStock &&
        !status.isDistributionRestricted
      ) {
        return "bg-green-100 border-green-500";
      }
      // Orange: Assigned but out of stock
      if (isAssigned && status.isOutOfStock) {
        return "bg-orange-100 border-orange-500";
      }
      // Gray: Not assigned but restricted due to distribution rules
      if (!isAssigned && status.isDistributionRestricted) {
        return "bg-gray-100 border-gray-400";
      }
      // Red: Not assigned and out of stock
      if (!isAssigned && status.isOutOfStock) {
        return "bg-red-100 border-red-500";
      }
      // Default: Not assigned and available
      return "bg-white border-gray-300";
    },

    disableCheckNumber: (
      kitId: string,
      subkitId: string,
      isSubkit: boolean,
      type: number,
    ) => {
      const KIT = kits.find((kit) => kit._id === kitId);
      if (!isSubkit) {
        if (KIT?.totalQty != null && KIT.totalQty < 1) return true;
        const isAssignedAlready = assignedKits?.find(
          (kit) => kit._id === kitId,
        );
        if (isAssignedAlready) return isAssignedAlready.qty >= type;
        return false;
      }

      const assignedKit = assignedKits?.find((kit) => kit._id === kitId);

      if (assignedKit?.SUBKITS) {
        for (const subkit of assignedKit.SUBKITS) {
          if (subkit.qty >= type) {
            return true;
          } else if (subkit.qty <= type) {
            if (subkit._id === subkitId) {
              return false;
            } else {
              return true;
            }
          }
        }
      }
      return false;
    },
  };

  // Override hook methods with setAssignedKits
  const handleParentKitAdd = (kitId: string) => {
    const kit = kits.find((kit) => kit._id === kitId);
    if (!kit) return;
    setAssignedKits((prev) => {
      if (!prev) return [{ _id: kit._id, qty: kit.distribution }];
      return [...prev, { _id: kit._id, qty: kit.distribution }];
    });
  };

  const handleKitAssignmentNumber = (
    kitId: string,
    value: string,
    subkitId: string,
  ) => {
    const kit = kits.find((kit) => kit._id === kitId);
    if (!kit) return;

    setAssignedKits((prev = []) => {
      const existingKit = prev.find((k) => k._id === kitId);

      if (subkitId === "") {
        if (existingKit) {
          return prev.map((k) =>
            k._id === kitId ? { ...k, qty: Number(value) } : k,
          );
        } else {
          return [...prev, { _id: kit._id, qty: Number(value) }];
        }
      }

      if (!existingKit) {
        return [
          ...prev,
          {
            _id: kit._id,
            qty: Number(value),
            SUBKITS: [{ _id: subkitId, qty: Number(value) }],
          },
        ];
      }

      const updatedKits = prev.map((k) => {
        if (k._id !== kitId) return k;

        const existingSubkit = k.SUBKITS?.find((s) => s._id === subkitId);
        let updatedSubkits;

        if (existingSubkit) {
          updatedSubkits = k.SUBKITS!.map((s) =>
            s._id === subkitId ? { ...s, qty: Number(value) } : s,
          );
        } else {
          updatedSubkits = [
            ...(k.SUBKITS ?? []),
            { _id: subkitId, qty: Number(value) },
          ];
        }

        return {
          ...k,
          qty: Number(value),
          SUBKITS: updatedSubkits,
        };
      });

      return updatedKits;
    });
  };

  const handleSelectAllSubkits = (kit: KitItem, checked: boolean) => {
    // Only allow select all for distribution 0 or when no subkits are assigned
    if (kit.distribution !== 0) {
      const totalAssignedQty = kitManagementUtils.getTotalAssignedQty(kit._id);
      if (totalAssignedQty > 0 && checked) {
        toast.error(
          "Cannot select all subkits when distribution limit is active and subkits are already assigned",
        );
        return;
      }
    }

    setAssignedKits((prev = []) => {
      const existingKit = prev.find((k) => k._id === kit._id);

      if (checked) {
        // For distribution 1 or 2, limit the quantity
        const qtyPerSubkit =
          kit.distribution === 0 ? 1 : Math.min(1, kit.distribution);
        const allSubkits =
          kit.subkits
            ?.filter((subkit) => subkit._id)
            .map((subkit) => ({ _id: subkit._id!, qty: qtyPerSubkit })) || [];

        if (!existingKit) {
          return [
            ...prev,
            {
              _id: kit._id,
              qty: kit.distribution === 0 ? 1 : kit.distribution,
              SUBKITS: allSubkits,
            },
          ];
        } else {
          return prev.map((k) => {
            if (k._id !== kit._id) return k;
            return {
              ...k,
              qty: kit.distribution === 0 ? 1 : kit.distribution,
              SUBKITS: allSubkits,
            };
          });
        }
      } else {
        if (!existingKit) return prev;

        return prev
          .map((k) => {
            if (k._id !== kit._id) return k;

            const initialKit = initiallyAssignedKits.find(
              (ik) => ik._id === kit._id,
            );
            const subkitsToKeep =
              k.SUBKITS?.filter((subkit) =>
                initialKit?.SUBKITS?.some((is) => is._id === subkit._id),
              ) || [];

            return {
              ...k,
              SUBKITS: subkitsToKeep,
            };
          })
          .filter((k) => k.SUBKITS && k.SUBKITS.length > 0);
      }
    });
  };
  async function fetchKits() {
    try {
      setLoading(true);
      const kits = await getAllKits();
      // console.log(kits);
      //   const kits = await getAllKitsNoModule();

      kits.sort(
        (a: KitItem, b: KitItem) =>
          (b.subkits?.length ?? 0) - (a.subkits?.length ?? 0),
      );

      setKitItems(kits);
      if (rollNoCursorRef.current) {
        rollNoCursorRef?.current?.focus();
      }
    } catch (err) {
      console.error("Error fetching kits:", err);
      toast.error("Failed to fetch kits");
      setKitItems([]);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    fetchKits();
  }, []);

  const searchStudent = async () => {
    if (!rollNo) return toast.error("Enter roll number");

    try {
      setLoading(true);

      const res = await fetStudentKitInfoByRollNumber(rollNo);
      const found = res.student;
      setStudent(found);
      setAssignedKits(found.kits || []);
      setInitiallyAssignedKits(found.kits || []);

      if (Array.isArray(found.kit)) {
        if (found.kit.length > 0) {
          const ids = found.kit.map((kit: KitItem) => kit._id);
          setSelectedKits(ids);
        } else {
          setSelectedKits([]);
        }
      }
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message || "unable to fetch student details",
      );
      setStudent(null);
      setSelectedKits([]);
      setInitiallyAssignedKits([]);
    } finally {
      setLoading(false);
      setRollNo("");
    }
  };

  useEffect(() => {
    const timeout = setTimeout(async () => {
      if (String(rollNo).length >= 7) {
        await searchStudent();
      }
    }, 850);

    return () => clearTimeout(timeout);
  }, [rollNo]);

  // Scroll detection for Go To Top button
  useEffect(() => {
    // Only run on client side
    if (typeof window === "undefined") return;

    const handleScroll = () => {
      const scrollTop =
        window.pageYOffset || document.documentElement.scrollTop;
      const windowHeight = window.innerHeight;
      const documentHeight = document.documentElement.scrollHeight;

      // Show button when user has scrolled down significantly OR is near bottom
      const hasScrolledDown = scrollTop > 300; // Show after scrolling 300px
      const nearBottom = scrollTop + windowHeight >= documentHeight - 400; // Within 400px of bottom

      // Debug logging
      console.log("Scroll Debug:", {
        scrollTop,
        windowHeight,
        documentHeight,
        hasScrolledDown,
        nearBottom,
        shouldShow: hasScrolledDown || nearBottom,
      });

      setShowGoToTop(hasScrolledDown || nearBottom);
    };

    // Initial check
    handleScroll();

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToTop = () => {
    console.log("ScrollToTop clicked!");
    // Only run on client side
    if (typeof window !== "undefined") {
      console.log("Window available, scrolling to top");
      try {
        window.scrollTo({
          top: 0,
          behavior: "smooth",
        });
        // Fallback for older browsers
        document.documentElement.scrollTop = 0;
        document.body.scrollTop = 0;
      } catch (error) {
        console.error("Scroll error:", error);
        // Fallback scroll
        document.documentElement.scrollTop = 0;
        document.body.scrollTop = 0;
      }
    } else {
      console.log("Window not available");
    }
  };

  const downloadKitAssignmentPDF = () => {
    if (!student || !assignedKits || assignedKits.length === 0) {
      toast.error("No kit assignments to download");
      return;
    }

    try {
      // Create HTML content for single-page PDF
      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>Kit Assignment Report - ${student.name}</title>
          <style>
            @page {
              margin: 0.5in;
              size: A4;
            }
            body { 
              font-family: Arial, sans-serif; 
              margin: 0;
              padding: 0;
              color: #333;
              font-size: 11px;
              line-height: 1.3;
            }
            .header { 
              text-align: center; 
              margin-bottom: 15px;
              border-bottom: 1px solid #139bab;
              padding-bottom: 8px;
            }
            .header h1 { 
              margin: 0 0 5px 0;
              font-size: 16px;
              color: #139bab;
            }
            .header p { 
              margin: 0;
              font-size: 10px;
            }
            .content-container {
              display: flex;
              gap: 15px;
            }
            .student-info { 
              background: #f8f9fa; 
              padding: 10px; 
              border-radius: 4px; 
              flex: 1;
              max-width: 40%;
            }
            .student-info h3 { 
              margin: 0 0 8px 0; 
              color: #139bab;
              font-size: 12px;
            }
            .student-info p { 
              margin: 3px 0; 
              font-size: 10px;
            }
            .kits-section { 
              flex: 1;
              max-width: 58%;
            }
            .kits-section h3 { 
              margin: 0 0 10px 0; 
              color: #139bab;
              font-size: 12px;
            }
            .kit-item { 
              margin-bottom: 8px; 
              border: 1px solid #ddd; 
              border-radius: 3px; 
              padding: 6px;
              background: white;
            }
            .kit-title { 
              color: #139bab; 
              font-weight: bold; 
              font-size: 11px; 
              margin-bottom: 5px;
            }
            .subkit-grid {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 3px;
            }
            .subkit-item { 
              font-size: 9px;
              padding: 3px 5px;
              background: #f5f5f5; 
              border-radius: 2px;
              display: flex;
              justify-content: space-between;
              align-items: center;
            }
            .qty-badge { 
              background: #139bab; 
              color: white; 
              padding: 1px 4px; 
              border-radius: 8px; 
              font-size: 8px; 
              font-weight: bold;
            }
            .generated-time {
              text-align: center;
              margin-top: 15px;
              font-size: 8px;
              color: #666;
            }
            .summary-table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 10px;
              font-size: 9px;
            }
            .summary-table th,
            .summary-table td {
              border: 1px solid #ddd;
              padding: 3px 5px;
              text-align: left;
            }
            .summary-table th {
              background: #139bab;
              color: white;
              font-size: 9px;
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Kit Assignment Report</h1>
            <p>Student Kit Distribution Details</p>
          </div>
          
          <div class="content-container">
            <div class="student-info">
              <h3>Student Information</h3>
              <p><strong>Name:</strong> ${student?.name?.toUpperCase() || "N/A"}</p>
              <p><strong>Roll No:</strong> ${student.rollNo || "N/A"}</p>
              <p><strong>Course:</strong> ${student.course?.toUpperCase() || "N/A"}</p>
              <p><strong>Batch:</strong> ${student.batch?.toUpperCase() || "N/A"}</p>
              
              <h3 style="margin-top: 15px;">Summary</h3>
              <table class="summary-table">
                <tr>
                  <th>Total Kits</th>
                  <td>${assignedKits.length}</td>
                </tr>
                <tr>
                  <th>Total Items</th>
                  <td>${assignedKits.reduce(
                    (total, kit) => total + (kit.SUBKITS?.length || 1),
                    0,
                  )}</td>
                </tr>
                <tr>
                  <th>Generated</th>
                  <td>${new Date().toDateString()}</td>
                </tr>
              </table>
            </div>
            
            <div class="kits-section">
              <h3>Assigned Kits & Items</h3>
              ${assignedKits
                .map((assignedKit) => {
                  const kitInfo = kits.find((k) => k._id === assignedKit._id);
                  return `
                  <div class="kit-item">
                    <div class="kit-title">${kitInfo?.name?.toUpperCase() || "Unknown Kit"}</div>
                    ${
                      assignedKit.SUBKITS && assignedKit.SUBKITS.length > 0
                        ? `<div class="subkit-grid">${assignedKit.SUBKITS.map(
                            (subkit) => {
                              const subkitInfo = kitInfo?.subkits?.find(
                                (s) => s._id === subkit._id,
                              );
                              return `
                            <div class="subkit-item">
                              <span>${subkitInfo?.name?.toUpperCase() || "Unknown"}</span>
                              <span class="qty-badge">${subkit.qty}</span>
                            </div>
                          `;
                            },
                          ).join("")}</div>`
                        : `
                        <div class="subkit-item">
                          <span>MAIN KIT</span>
                          <span class="qty-badge">${assignedKit.qty}</span>
                        </div>
                      `
                    }
                  </div>
                `;
                })
                .join("")}
            </div>
          </div>
          
          <div class="generated-time">
            <p>Generated on: ${new Date().toLocaleDateString("en-IN", {
              day: "2-digit",
              month: "2-digit",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            })} | Student Kit Management System</p>
          </div>
        </body>
        </html>
      `;

      // Create a new window and print
      const printWindow = window.open("", "_blank");
      if (printWindow) {
        printWindow.document.write(htmlContent);
        printWindow.document.close();
        printWindow.focus();

        // Wait for content to load then print
        printWindow.onload = () => {
          printWindow.print();
        };
      } else {
        toast.error("Please allow popups to download PDF");
      }
    } catch (error) {
      console.error("PDF generation error:", error);
      toast.error("Failed to generate PDF");
    }
  };

  const assignKitToStudent = async () => {
    if (!student || !assignedKits || assignedKits.length === 0) {
      toast.error("Please select at least one kit to assign");
      return;
    }

    try {
      setLoading(true);
      await updateStudentKitDetails(student._id, EMAIL, { kits: assignedKits });
      toast.success("Kit assigned successfully!");
      fetchKits();
      setStudent(null);
      setAssignedKits([]);
      setInitiallyAssignedKits([]);
      setSelectedKits([]);
      if (rollNoCursorRef.current) {
        rollNoCursorRef?.current?.focus();
      }
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message || "Failed to assign kit to student",
      );
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-500 text-lg">Loading...</p>
      </div>
    );
  }

  return (
    <Card className="bg-white border border-teal-100 transition-shadow duration-300">
      <CardHeader className="bg-gradient-to-r from-teal-50 to-cyan-50 border-b border-teal-100 flex flex-row gap-5 items-center justify-between p-2">
        <CardTitle className="flex text-lg items-center gap-3 text-teal-800">
          <div className="p-2 bg-teal-100 rounded-lg">
            <Users size={20} className="h-6 w-6 text-teal-600" />
          </div>
          Student Kit Assignment
        </CardTitle>
        <div className="flex gap-3">
          <input
            type="number"
            placeholder="Enter Roll Number"
            value={rollNo}
            ref={rollNoCursorRef}
            onChange={(e) => setRollNo(e.target.value)}
            onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
              if (e.key === "Enter") {
                searchStudent();
              }
            }}
            className="flex-1 py-2 px-4 text-xl ps-3 border border-brand-n rounded-xl outline-brand-n"
          />
          <Button
            color="primary"
            className="rounded-2xl bg-brand-n text-white"
            onPress={searchStudent}
            isLoading={loading}
          >
            Search
          </Button>
        </div>
      </CardHeader>

      <CardContent className="p-4">
        <StudentInfo student={student} />

        {/* {student && <ColorLegend />} */}

        {student && (
          <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl border border-[#139bab]/20 overflow-hidden">
            <div className="flex flex-row gap-5 justify-between items-center bg-gradient-to-r from-[#139bab]/10 to-blue-50 p-4 border-b border-[#139bab]/20">
              <h3 className="text-xl font-bold text-[#139bab] flex items-center gap-2">
                <Box className="h-5 w-5" />
                Kit Items for "{student?.name ?? ""}"
              </h3>
              <div className="flex gap-3">
                <button
                  onClick={downloadKitAssignmentPDF}
                  className="px-3 py-2 bg-blue-600 border shadow-md rounded-full hover:bg-blue-500 text-white flex items-center gap-2 hover:shadow-lg transition-all duration-200"
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                  PDF
                </button>
                <button
                  onClick={assignKitToStudent}
                  className="px-3 py-2 bg-green-600 border shadow-md rounded-full hover:bg-green-500 text-white flex items-center gap-2 hover:shadow-lg transition-all duration-200"
                >
                  Save
                </button>
              </div>
            </div>

            {/* <ColorLegend /> */}

            <div className="p-4 space-y-6">
              {(() => {
                const isKitEligible = (kit: KitItem) => {
                  // If targetCourse is empty or not set, show to all
                  if (!kit.targetCourse || kit.targetCourse.length === 0)
                    return true;
                  // Check if the student's course is in the kit's targetCourse array
                  const studentCourse = student?.course?.toLowerCase() ?? "";
                  return kit.targetCourse.some(
                    (course) => course.toLowerCase() === studentCourse,
                  );
                };

                const sortedKits = kits
                  .filter(isKitEligible)
                  .sort((a, b) => (a.priority ?? 1) - (b.priority ?? 1));

                return sortedKits.map((kit) => (
                  <div
                    key={kit._id}
                    className="border border-gray-200 rounded-lg p-4 bg-white shadow-sm"
                  >
                    <div className="mb-4">
                      <h4 className="text-lg font-semibold text-[#139bab] mb-2">
                        {kit.name?.toUpperCase() || "N/A"}
                      </h4>

                      <SelectAllSubkits
                        selectedKit={kit}
                        canSelectAllSubkits={kitManagementUtils.canSelectAllSubkits(
                          kit,
                        )}
                        areAllSubkitsSelected={kitManagementUtils.areAllSubkitsSelected(
                          kit,
                        )}
                        areSomeSubkitsSelected={kitManagementUtils.areSomeSubkitsSelected(
                          kit,
                        )}
                        onSelectAllSubkits={handleSelectAllSubkits}
                      />
                    </div>

                    {kit.isModule ? (
                      /* ── MODULE KIT: stacked subject groups ── */
                      (() => {
                        const SUBJECT_GROUPS = [
                          { key: "p", label: "Physics", color: "#427AB5" },
                          { key: "c", label: "Chemistry", color: "#F08D39" },
                          { key: "b", label: "Biology", color: "#67C090" },
                        ];

                        const sortSubkits = (list: typeof kit.subkits) =>
                          [...(list ?? [])].sort((a, b) => {
                            const aStock = (a.totalQty ?? 0) > 0 ? 0 : 1;
                            const bStock = (b.totalQty ?? 0) > 0 ? 0 : 1;
                            if (aStock !== bStock) return aStock - bStock;
                            return (a.priority ?? 0) - (b.priority ?? 0);
                          });

                        return (
                          <div className="space-y-4">
                            {SUBJECT_GROUPS.map(({ key, label, color }) => {
                              const groupSubkits = sortSubkits(
                                kit.subkits?.filter((s) =>
                                  s.name.trim().toLowerCase().startsWith(key),
                                ),
                              );
                              if (groupSubkits.length === 0) return null;

                              // Show "select all" only when every subkit in this group is in stock
                              const allInStock = groupSubkits.every(
                                (s) => (s.totalQty ?? 0) > 0,
                              );

                              const assignedKit = assignedKits?.find(
                                (k) => k._id === kit._id,
                              );
                              const assignedSubkitIds = new Set(
                                assignedKit?.SUBKITS?.map((s) => s._id) ?? [],
                              );
                              const allSelected = groupSubkits.every((s) =>
                                assignedSubkitIds.has(s._id ?? ""),
                              );
                              const someSelected =
                                !allSelected &&
                                groupSubkits.some((s) =>
                                  assignedSubkitIds.has(s._id ?? ""),
                                );

                              const handleSelectGroup = (checked: boolean) => {
                                setAssignedKits((prev = []) => {
                                  const existing = prev.find(
                                    (k) => k._id === kit._id,
                                  );
                                  if (checked) {
                                    const newSubkits = groupSubkits
                                      .filter((s) => s._id)
                                      .map((s) => ({ _id: s._id!, qty: 1 }));
                                    if (!existing) {
                                      return [
                                        ...prev,
                                        {
                                          _id: kit._id,
                                          qty:
                                            kit.distribution === 0
                                              ? 1
                                              : kit.distribution,
                                          SUBKITS: newSubkits,
                                        },
                                      ];
                                    }
                                    const otherSubkits = (
                                      existing.SUBKITS ?? []
                                    ).filter(
                                      (s) =>
                                        !groupSubkits.some(
                                          (g) => g._id === s._id,
                                        ),
                                    );
                                    return prev.map((k) =>
                                      k._id !== kit._id
                                        ? k
                                        : {
                                            ...k,
                                            SUBKITS: [
                                              ...otherSubkits,
                                              ...newSubkits,
                                            ],
                                          },
                                    );
                                  } else {
                                    if (!existing) return prev;
                                    const updatedSubkits = (
                                      existing.SUBKITS ?? []
                                    ).filter((s) => {
                                      const inGroup = groupSubkits.some(
                                        (g) => g._id === s._id,
                                      );
                                      if (!inGroup) return true;
                                      return kitManagementUtils.isSubkitInitiallyAssigned(
                                        kit._id,
                                        s._id,
                                      );
                                    });
                                    return prev
                                      .map((k) =>
                                        k._id !== kit._id
                                          ? k
                                          : { ...k, SUBKITS: updatedSubkits },
                                      )
                                      .filter(
                                        (k) =>
                                          k.SUBKITS === undefined ||
                                          k.SUBKITS.length > 0,
                                      );
                                  }
                                });
                              };

                              return (
                                <div
                                  key={key}
                                  className="rounded-xl overflow-hidden border-2"
                                  style={{ borderColor: color }}
                                >
                                  {/* Subject header */}
                                  <div
                                    className="flex items-center gap-2 px-4 py-2 text-white font-semibold text-sm"
                                    style={{ backgroundColor: color }}
                                  >
                                    <span className="w-6 h-6 bg-white/25 rounded-full flex items-center justify-center text-xs font-bold uppercase">
                                      {key}
                                    </span>
                                    {label}
                                    <span className="ml-auto flex items-center gap-3 text-xs opacity-90">
                                      {groupSubkits.length} item
                                      {groupSubkits.length !== 1 ? "s" : ""}
                                      {allInStock && (
                                        <label
                                          className="flex items-center gap-1.5 cursor-pointer select-none font-normal"
                                          onClick={(e) => e.stopPropagation()}
                                        >
                                          <input
                                            type="checkbox"
                                            checked={allSelected}
                                            ref={(el) => {
                                              if (el)
                                                el.indeterminate = someSelected;
                                            }}
                                            onChange={(e) => {
                                              e.stopPropagation();
                                              handleSelectGroup(
                                                e.target.checked,
                                              );
                                            }}
                                            className="w-4 h-4 cursor-pointer"
                                          />
                                          Select all
                                        </label>
                                      )}
                                    </span>
                                  </div>
                                  {/* Subkit grid for this subject */}
                                  <div className="p-3 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-8 2xl:grid-cols-8 gap-3 bg-white">
                                    {groupSubkits.map((subkit, index) => (
                                      <SubkitItem
                                        key={subkit._id}
                                        subkit={subkit}
                                        index={index}
                                        selectedKit={kit}
                                        getKitColorClasses={
                                          kitManagementUtils.getKitColorClasses
                                        }
                                        disableCheckBoxes={
                                          kitManagementUtils.disableCheckBoxes
                                        }
                                        getIsNeedToDisable={
                                          kitManagementUtils.getIsNeedToDisable
                                        }
                                        isSubkitInitiallyAssigned={
                                          kitManagementUtils.isSubkitInitiallyAssigned
                                        }
                                        handleKitAssignmentNumber={
                                          handleKitAssignmentNumber
                                        }
                                        getValue={kitManagementUtils.getValue}
                                        disableCheckNumber={
                                          kitManagementUtils.disableCheckNumber
                                        }
                                        setAssignedKits={setAssignedKits}
                                        shouldDisableSubkit={
                                          kitManagementUtils.shouldDisableSubkit
                                        }
                                        canSelectMoreSubkits={
                                          kitManagementUtils.canSelectMoreSubkits
                                        }
                                        getTotalAssignedQty={
                                          kitManagementUtils.getTotalAssignedQty
                                        }
                                      />
                                    ))}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        );
                      })()
                    ) : (
                      /* ── NORMAL KIT: flat grid ── */
                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 2xl:grid-cols-8 gap-3">
                        <ParentKitItem
                          selectedKit={kit}
                          assignedKits={assignedKits}
                          getKitColorClasses={
                            kitManagementUtils.getKitColorClasses
                          }
                          disableCheckBoxes={
                            kitManagementUtils.disableCheckBoxes
                          }
                          isKitInitiallyAssigned={
                            kitManagementUtils.isKitInitiallyAssigned
                          }
                          handleParentKitAdd={handleParentKitAdd}
                          handleKitAssignmentNumber={handleKitAssignmentNumber}
                          disableCheckNumber={
                            kitManagementUtils.disableCheckNumber
                          }
                        />

                        {kit.subkits && kit.subkits.length > 0 ? (
                          [...kit.subkits]
                            .sort((a, b) => {
                              const aStock = (a.totalQty ?? 0) > 0 ? 0 : 1;
                              const bStock = (b.totalQty ?? 0) > 0 ? 0 : 1;
                              if (aStock !== bStock) return aStock - bStock;
                              return (a.priority ?? 0) - (b.priority ?? 0);
                            })
                            .map((subkit, index) => (
                              <SubkitItem
                                key={subkit._id}
                                subkit={subkit}
                                index={index}
                                selectedKit={kit}
                                getKitColorClasses={
                                  kitManagementUtils.getKitColorClasses
                                }
                                disableCheckBoxes={
                                  kitManagementUtils.disableCheckBoxes
                                }
                                getIsNeedToDisable={
                                  kitManagementUtils.getIsNeedToDisable
                                }
                                isSubkitInitiallyAssigned={
                                  kitManagementUtils.isSubkitInitiallyAssigned
                                }
                                handleKitAssignmentNumber={
                                  handleKitAssignmentNumber
                                }
                                getValue={kitManagementUtils.getValue}
                                disableCheckNumber={
                                  kitManagementUtils.disableCheckNumber
                                }
                                setAssignedKits={setAssignedKits}
                                shouldDisableSubkit={
                                  kitManagementUtils.shouldDisableSubkit
                                }
                                canSelectMoreSubkits={
                                  kitManagementUtils.canSelectMoreSubkits
                                }
                                getTotalAssignedQty={
                                  kitManagementUtils.getTotalAssignedQty
                                }
                              />
                            ))
                        ) : (
                          <div className="col-span-full px-6 py-8 text-center">
                            <div className="flex flex-col items-center gap-2">
                              <Box className="h-8 w-8 text-gray-300" />
                              <p className="text-gray-400 text-sm">
                                No subkits available for this kit.
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ));
              })()}
            </div>
          </div>
        )}
      </CardContent>

      {/* Go To Top Button */}
      {(showGoToTop || true) && (
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            console.log("Button clicked!");
            scrollToTop();
          }}
          onMouseDown={(e) => {
            console.log("Button mouse down!");
          }}
          className="fixed bottom-6 right-6 z-[9999] p-3 bg-[#139bab] hover:bg-[#0f7f8c] text-white rounded-full shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-110 group border-2 border-white cursor-pointer"
          aria-label="Go to top"
          type="button"
        >
          <ChevronUp className="h-6 w-6 group-hover:animate-bounce pointer-events-none" />
        </button>
      )}
    </Card>
  );
}
