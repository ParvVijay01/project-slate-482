"use client";

import React, { useState } from "react";
import { AddEmployee } from "@/components/teacher/AddTeacher";
import { EmployeeList } from "@/components/teacher/EmployeeList";
import { Users, UserPlus, ChevronRight } from "lucide-react";

export default function EmployeeManagementPage() {
  const [activeTab, setActiveTab] = useState("list"); // 'list' or 'add'
  const [refreshKey, setRefreshKey] = useState(0);

  const handleEmployeeAdded = () => {
    // Refresh the employee list and switch back to list view
    setRefreshKey((prev) => prev + 1);
    setActiveTab("list");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50">
      {/* Navigation Tabs */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-40 shadow-sm">
        <div className=" mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between py-4">
            <div className="flex items-center gap-3">
              <div className="bg-brand-n p-2 rounded-xl">
                <Users className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-brand-n bg-clip-text text-transparent">
                  User Management
                </h1>
                <div className="flex items-center gap-2 text-sm text-gray-500 mt-0.5">
                  <span>Dashboard</span>
                  <ChevronRight className="w-3 h-3" />
                  <span className="text-indigo-600 font-medium">
                    {activeTab === "list" ? "Employee List" : "Add Employee"}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setActiveTab("list")}
                className={`px-6 py-2.5 rounded-xl font-semibold transition-all duration-200 flex items-center gap-2 ${
                  activeTab === "list"
                    ? "bg-brand-n text-white shadow-lg"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                <Users className="w-4 h-4" />
                View User
              </button>
              <button
                onClick={() => setActiveTab("add")}
                className={`px-6 py-2.5 rounded-xl font-semibold transition-all duration-200 flex items-center gap-2 ${
                  activeTab === "add"
                    ? "bg-brand-n text-white shadow-lg"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                <UserPlus className="w-4 h-4" />
                Add User
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Content Area */}
      <div className="mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === "list" ? (
          <EmployeeList key={refreshKey} />
        ) : (
          <AddEmployee onComplete={handleEmployeeAdded} />
        )}
      </div>
    </div>
  );
}
