"use client";

import { useEffect, useState } from "react";
import { StudentForm } from "./StudentForm";
import { StudentList } from "./StudentList";
import { useStudentData } from "./useStudentData";
import BulkUploadButton from "./BulkUpload";
import BulkKitUploadButton from "./BulkKitUpload";
import BulkFeeUploadButton from "./BulkFeeUpload";
import { ExportDetailsButton } from "./ExportDetailsButton";
import BulkFirstInstallmentUpload from "../fee/bulk-first-installment-upload";
import { useSelector } from "react-redux";
import { RootState } from "../redux/store";
import { useAppSelector } from "../redux/hooks";
const ALLOWED_MAILS = [
  "careerwillneet@gmail.com",
  "cwparasjain@gmail.com",
  "priyank.vijay@gmail.com",
  "paraskota1991@gmail.com",
  "careerwilitteam@gmail.com",
  "cwdelhiaccounts@gmail.com",
];

export function StudentManagement() {
  const [searchTerm, setSearchTerm] = useState("");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isBulkUploadOpen, setIsBulkUploadOpen] = useState(false);
  // const [isBulkKitUploadOpen, setIsBulkKitUploadOpen] = useState(false);
  const [isBulkFeeUploadOpen, setIsBulkFeeUploadOpen] = useState(false);
  const [isBulkFirstFeeUploadOpen, setIsBulkFirstFeeUploadOpen] =
    useState(false);

  const {
    students,
    currentPage,
    totalPages,
    setTotalPages,
    pageSize,
    kits,
    batches,
    batchNames,
    setCurrentPage,
    refreshStudents,
  } = useStudentData();

  const handleStudentAdded = () => {
    refreshStudents();
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handleExportSuccess = () => {
    // Optional: You can add any post-export logic here
    // console.log("Export completed successfully");
  };

  const [email, setEmail] = useState("");
  const EMAIL = useSelector((state: RootState) => state.auth.email);
  const ROLE = useAppSelector((state: RootState) => state.auth.role);

  useEffect(() => {
    // const DATA = useSelec
    setEmail(EMAIL);
  }, [email, EMAIL]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Student Management
          </h1>
          <p className="text-gray-600">
            Manage NEET students and their information
          </p>
        </div>

        {ALLOWED_MAILS.includes(email) && (
          <div className="flex gap-3 flex-wrap justify-center items-center">
            <BulkUploadButton
              viewModal={isBulkUploadOpen}
              setModal={setIsBulkUploadOpen}
              onUploadSuccess={handleStudentAdded}
            />
            {/* <BulkKitUploadButton
              viewModal={isBulkKitUploadOpen}
              setModal={setIsBulkKitUploadOpen}
              onUploadSuccess={handleStudentAdded}
            /> */}
            <BulkFirstInstallmentUpload
              viewModal={isBulkFirstFeeUploadOpen}
              setModal={setIsBulkFirstFeeUploadOpen}
              onUploadSuccess={handleStudentAdded}
            />
            <BulkFeeUploadButton
              viewModal={isBulkFeeUploadOpen}
              setModal={setIsBulkFeeUploadOpen}
              onUploadSuccess={handleStudentAdded}
            />
            <ExportDetailsButton onExportSuccess={handleExportSuccess} />
            <StudentForm
              isOpen={isAddDialogOpen}
              onClose={() => setIsAddDialogOpen(false)}
              kits={kits}
              batches={batches}
              onStudentAdded={handleStudentAdded}
            />
          </div>
        )}
      </div>

      <StudentList
        students={students}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        currentPage={currentPage}
        totalPages={totalPages}
        pageSize={pageSize}
        onPageChange={handlePageChange}
        batchNames={batchNames}
        kits={kits}
        batches={batches}
        onStudentUpdated={handleStudentAdded}
      />
    </div>
  );
}
