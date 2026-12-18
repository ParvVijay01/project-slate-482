"use client";
import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Phase } from "@/types/Phase";
import { Course } from "@/types/Course";
import { getAllPhases, deletePhase } from "@/server/phases";
import { getAllCourses } from "@/server/courses";
import { Button } from "@/components/ui/button";
import {
  Layers,
  Edit3,
  Trash2,
  Plus,
  Users,
  BookOpen,
  Loader2,
  CheckCircle2,
  Circle,
} from "lucide-react";
import CreatePhaseModal from "./CreatePhaseModal";
import UpdatePhaseModal from "./UpdatePhaseModal";
import AlertSubmitter from "@/server/confirmAlert";

const PhaseManagement = () => {
  const [phases, setPhases] = useState<Phase[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [showUpdateModal, setShowUpdateModal] = useState<boolean>(false);
  const [selectedPhase, setSelectedPhase] = useState<Phase | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState<number>(0);
  const [filterCourse, setFilterCourse] = useState<string>("");

  // Fetch courses for filter
  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const response = await getAllCourses();
        setCourses(response);
      } catch (err: any) {
        console.error("Failed to fetch courses:", err);
      }
    };
    fetchCourses();
  }, []);

  // Fetch all phases
  useEffect(() => {
    const fetchPhases = async () => {
      try {
        setLoading(true);
        const response = await getAllPhases(filterCourse || undefined);
        setPhases(response);
      } catch (err: any) {
        const errorMsg =
          err?.response?.data?.message ||
          "Unable to fetch phases. Please try again.";
        toast.error(errorMsg);
      } finally {
        setLoading(false);
      }
    };
    fetchPhases();
  }, [refreshTrigger, filterCourse]);

  // Handle delete
  const handleDelete = (phase: Phase) => {
    AlertSubmitter(
      "Delete Phase",
      `Are you sure you want to delete "${phase.name}"? This action cannot be undone.`,
      async () => {
        try {
          await deletePhase(phase._id!);
          toast.success("Phase deleted successfully!");
          setRefreshTrigger((prev) => prev + 1);
        } catch (err: any) {
          const errorMsg =
            err?.response?.data?.message ||
            "Failed to delete phase. Please try again.";
          toast.error(errorMsg);
        }
      },
    );
  };

  // Handle edit
  const handleEdit = (phase: Phase) => {
    setSelectedPhase(phase);
    setShowUpdateModal(true);
  };

  // Handle success callbacks
  const handleCreateSuccess = () => {
    setShowCreateModal(false);
    setRefreshTrigger((prev) => prev + 1);
  };

  const handleUpdateSuccess = () => {
    setShowUpdateModal(false);
    setSelectedPhase(null);
    setRefreshTrigger((prev) => prev + 1);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl border border-[#139bab]/20 p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-[#139bab] to-[#0d7a87] flex items-center justify-center">
              <Layers className="h-6 w-6 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-bold bg-gradient-to-r from-[#139bab] to-[#0d7a87] bg-clip-text text-transparent">
                Phase Management
              </h2>
              <p className="text-sm text-gray-600">
                Create and manage course phases
              </p>
            </div>
          </div>
          <div className="flex gap-3">
            <select
              value={filterCourse}
              onChange={(e) => setFilterCourse(e.target.value)}
              className="px-4 py-2 rounded-xl border-2 border-[#139bab]/20 focus:border-[#139bab] focus:ring-4 focus:ring-[#139bab]/20 outline-none transition-all"
            >
              <option value="">All Courses</option>
              {courses.map((course) => (
                <option key={course._id} value={course._id}>
                  {course.name.toUpperCase()}
                </option>
              ))}
            </select>
            <Button
              onClick={() => setShowCreateModal(true)}
              className="bg-brand-n hover:bg-brand-d text-white rounded-xl transition-all duration-300 flex items-center gap-2"
            >
              <Plus className="h-5 w-5" />
              Create Phase
            </Button>
          </div>
        </div>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="flex justify-center items-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-[#139bab]" />
        </div>
      )}

      {/* Phases Grid */}
      {!loading && phases.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {phases.map((phase) => (
            <div
              key={phase._id}
              className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl border border-[#139bab]/20 p-6 hover:shadow-2xl transition-all duration-300"
            >
              {/* Phase Header */}
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-3 flex-1">
                  <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-[#139bab]/20 to-blue-100 flex items-center justify-center">
                    <Layers className="h-5 w-5 text-[#139bab]" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-bold text-gray-800 capitalize">
                      {phase.name}
                    </h3>
                    {phase.isActive && (
                      <div className="flex items-center gap-1 text-xs text-green-600 font-medium mt-1">
                        <CheckCircle2 className="h-3 w-3" />
                        Active
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    onClick={() => handleEdit(phase)}
                    size="sm"
                    variant="outline"
                    className="h-8 w-8 p-0 border-[#139bab]/30 hover:bg-[#139bab]/10"
                  >
                    <Edit3 className="h-4 w-4 text-[#139bab]" />
                  </Button>
                  <Button
                    onClick={() => handleDelete(phase)}
                    size="sm"
                    variant="outline"
                    className="h-8 w-8 p-0 border-red-300 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4 text-red-600" />
                  </Button>
                </div>
              </div>

              {/* Phase Details */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 p-3 bg-blue-50 rounded-lg">
                  <BookOpen className="h-4 w-4 text-blue-600" />
                  <div>
                    <p className="text-xs text-gray-500">Course</p>
                    <p className="text-sm font-semibold text-gray-800 capitalize">
                      {typeof phase.course === "object" && phase.course !== null
                        ? (phase.course as any).name
                        : "N/A"}
                    </p>
                  </div>
                </div>

                {/* Batches Section */}
                <div className="p-3 bg-purple-50 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Users className="h-4 w-4 text-purple-600" />
                    <p className="text-xs text-gray-500">
                      Batches ({phase.batches?.length || 0})
                    </p>
                  </div>
                  {phase.batches && phase.batches.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {phase.batches.map((batch, idx) => {
                        if (typeof batch === "object" && batch !== null) {
                          const batchObj = batch as any;
                          const isActive =
                            batchObj.endDate &&
                            new Date(batchObj.endDate) > new Date();
                          return (
                            <div
                              key={idx}
                              className="bg-white border border-purple-200 rounded-lg p-2 space-y-1"
                            >
                              <p className="text-xs font-semibold text-gray-800 capitalize">
                                {batchObj.name}
                              </p>
                              <div className="flex flex-wrap gap-1">
                                {batchObj.timing && (
                                  <span className="px-2 py-0.5 bg-orange-100 text-orange-700 rounded text-[10px] font-medium">
                                    {batchObj.timing}
                                  </span>
                                )}
                                {batchObj.medium && (
                                  <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded text-[10px] font-medium">
                                    {batchObj.medium}
                                  </span>
                                )}
                                {batchObj.gender && (
                                  <span className="px-2 py-0.5 bg-purple-100 text-purple-700 rounded text-[10px] font-medium">
                                    {batchObj.gender}
                                  </span>
                                )}
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                                    isActive
                                      ? "bg-green-100 text-green-700"
                                      : "bg-gray-100 text-gray-600"
                                  }`}
                                >
                                  {isActive ? "Active" : "Inactive"}
                                </span>
                              </div>
                            </div>
                          );
                        }
                        return null;
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-500 italic">
                      No batches assigned
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 pt-2">
                  {phase.isActive ? (
                    <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" />
                      Active Phase
                    </span>
                  ) : (
                    <span className="px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-xs font-medium flex items-center gap-1">
                      <Circle className="h-3 w-3" />
                      Inactive
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && phases.length === 0 && (
        <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl border border-[#139bab]/20 p-12 text-center">
          <div className="h-20 w-20 rounded-full bg-[#139bab]/10 flex items-center justify-center mx-auto mb-4">
            <Layers className="h-10 w-10 text-[#139bab]" />
          </div>
          <h3 className="text-xl font-bold text-gray-800 mb-2">
            No Phases Found
          </h3>
          <p className="text-gray-600 mb-6">
            {filterCourse
              ? "No phases found for the selected course"
              : "Get started by creating your first phase"}
          </p>
          <Button
            onClick={() => setShowCreateModal(true)}
            className="bg-brand-n hover:bg-brand-d text-white rounded-xl transition-all duration-300"
          >
            <Plus className="h-5 w-5 mr-2" />
            Create Phase
          </Button>
        </div>
      )}

      {/* Modals */}
      {showCreateModal && (
        <CreatePhaseModal
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          onSuccess={handleCreateSuccess}
        />
      )}

      {showUpdateModal && selectedPhase && (
        <UpdatePhaseModal
          isOpen={showUpdateModal}
          onClose={() => {
            setShowUpdateModal(false);
            setSelectedPhase(null);
          }}
          onSuccess={handleUpdateSuccess}
          phase={selectedPhase}
        />
      )}
    </div>
  );
};

export default PhaseManagement;
