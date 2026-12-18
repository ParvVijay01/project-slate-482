"use client";

import React, { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Package, Users, ChevronLeft, ChevronRight } from "lucide-react";
import toast from "react-hot-toast";
import { getStudentKitsBySessionYear } from "@/server/update-students";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { SessionDetailsResponse, SessionYear } from "@/types/cwsat";
import { getCwsatSessionDetails } from "@/server/sessions";
// import { getStudentKitsBySessionYear } from "@/server/students";

/* ======================
   TYPES
====================== */
interface Subkit {
  _id: {
    _id: string;
    name: string;
    totalQty: number;
  };
  qty: number;
}

interface Kit {
  _id: {
    _id: string;
    name: string;
    totalQty: number;
  };
  qty: number;
  SUBKITS: Subkit[];
}

interface StudentKitResponse {
  name: string;
  rollNo: number;
  batch: string;
  course: string;
  kits: Kit[];
}

interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/* ======================
   COMPONENT
====================== */
const StudentKitsBySessionYear = () => {
  const [loading, setLoading] = useState(false);
  const [students, setStudents] = useState<StudentKitResponse[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [page, setPage] = useState(1);
  const [sessionYear, setSessionYear] = useState("");
  const pageJumpRef = React.useRef<HTMLInputElement>(null);
  const [sessionYears, setSessionYears] = useState<string[]>([]);
  const [selectedSessionYear, setSelectedSessionYear] = useState<string>("");
  const limit = 10;

  /* ======================
     AUTO SESSION YEAR
  ====================== */
  useEffect(() => {
    const fetchSessionYears = async () => {
      try {
        const response: SessionDetailsResponse = await getCwsatSessionDetails();
        // console.log(response);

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

  /* ======================
     FETCH DATA
  ====================== */
  const fetchData = async () => {
    if (!selectedSessionYear) return;

    try {
      setLoading(true);

      const res = await getStudentKitsBySessionYear(
        selectedSessionYear,
        page,
        limit,
      );
      if (!res.data) {
        setStudents([]);
        setPagination(null);
        return;
      }
      // const filterdData = res.data.filter(
      //   (student: any) => student?.kits && student?.kits.length > 0
      // );

      setStudents(res.data || []);
      // console.log(filterdData);

      setPagination(res.pagination);
    } catch {
      toast.error("Failed to fetch student kits");
    } finally {
      setLoading(false);
    }
  };

  // useEffect(() => {
  //   const timeOut = setTimeout(() => {
  //     fetchData();
  //   }, 500);

  //   return () => clearTimeout(timeOut);
  // }, [page, selectedSessionYear]);

  // console.log(selectedSessionYear);

  useEffect(() => {
    console.log("fetching");

    fetchData();
  }, [page, selectedSessionYear]);
  /* ======================
     LOADING
  ====================== */
  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin h-10 w-10 border-b-2 border-teal-600 rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <Card className="flex flex-row gap-4 justify-start items-center">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users />
            Student Kits – Session{" "}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <select
            className="px-2 py-1 border-2 border-brand-d outline-brand-d"
            value={selectedSessionYear}
            onChange={(e) => {
              if (!e.target.value) return;
              setSelectedSessionYear(e.target.value);
            }}
            // onValueChange={setSelectedSessionYear}
          >
            {/* <SelectTrigger> */}
            <option value="">Select session year</option>
            {/* <SelectContent> */}
            {sessionYears.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
            {/* </SelectContent> */}
          </select>
        </CardContent>
      </Card>

      {/* STUDENT LIST */}
      {students.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center text-gray-500">
            No students found for this session year.
          </CardContent>
        </Card>
      ) : (
        students.map((student, index) => (
          <Card key={index} className="border-2">
            <CardContent className="p-5 space-y-4">
              {/* STUDENT INFO */}
              <div className="flex flex-wrap justify-between border-b pb-3">
                <div>
                  <p className="text-lg font-semibold text-gray-800">
                    {student.name}
                  </p>
                  <p className="text-sm text-gray-500">
                    Roll No: {student.rollNo} | Batch: {student.batch} | Course:{" "}
                    {student.course}
                  </p>
                </div>
              </div>

              {/* KITS */}
              <div className="space-y-4">
                {student?.kits && student.kits.length >= 0 ? (
                  <>
                    {student.kits.map((kit, kitIndex) => (
                      <div
                        key={kitIndex}
                        className="bg-gray-50 border rounded-lg p-4"
                      >
                        {/* KIT HEADER */}
                        <div className="flex justify-between items-center mb-2">
                          <div className="flex items-center gap-2">
                            <Package size={16} className="text-teal-600" />
                            <span className="font-semibold">
                              {kit?._id?.name}
                            </span>
                          </div>

                          <span className="text-xs bg-teal-100 text-teal-700 px-2 py-1 rounded-full">
                            Qty Issued: {kit.qty}
                          </span>
                        </div>

                        {/* SUBKITS */}
                        {kit.SUBKITS && kit.SUBKITS.length > 0 ? (
                          <div className="border-t pt-3 mt-3">
                            <p className="text-xs font-medium text-gray-500 mb-2">
                              Subkits
                            </p>

                            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                              {kit.SUBKITS.map((sub, subIndex) => (
                                <div
                                  key={subIndex}
                                  className="bg-white border rounded-md px-3 py-2 text-sm flex justify-between"
                                >
                                  <span>{sub?._id?.name}</span>
                                  <span className="font-semibold">
                                    {sub.qty}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <p className="text-xs text-gray-400 mt-2">
                            No subkits issued
                          </p>
                        )}
                      </div>
                    ))}
                  </>
                ) : (
                  <></>
                )}
              </div>
            </CardContent>
          </Card>
        ))
      )}

      {/* PAGINATION */}
      {pagination && pagination.totalPages > 1 && (
        <div className="flex justify-between items-center">
          <button
            disabled={page === 1}
            onClick={() => setPage((p) => p - 1)}
            className="flex items-center gap-1 px-3 py-2 border rounded disabled:opacity-50"
          >
            <ChevronLeft size={16} /> Prev
          </button>

          <p className="text-sm text-gray-600">
            Page {pagination.page} of {pagination.totalPages}
          </p>

          <div className="flex flex-row gap-3">
            <label htmlFor="jump-to-page">Go To</label>
            <Input
              id="jump-to-page"
              type="number"
              ref={pageJumpRef}
              min={1}
              max={pagination.totalPages}
              // value={pageJumpRef.current?.value || ""}
              className="w-24 border-brand-n outline-brand-n border-2 px-2 py-1 rounded ml-2"
              // onChange={(e) => setSessionYear(e.target.value)}
            />
            <Button
              onClick={() => {
                if (pageJumpRef?.current) {
                  if (
                    pageJumpRef?.current.valueAsNumber > 0 &&
                    pageJumpRef?.current.valueAsNumber <= pagination.totalPages
                  ) {
                    setPage(pageJumpRef?.current.valueAsNumber);
                  } else {
                    toast.error("Invalid page number");
                  }
                }
              }}
            >
              Go
            </Button>
          </div>

          <button
            disabled={page === pagination.totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="flex items-center gap-1 px-3 py-2 border rounded disabled:opacity-50"
          >
            Next <ChevronRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
};

export default StudentKitsBySessionYear;
