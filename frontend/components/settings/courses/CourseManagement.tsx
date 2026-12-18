"use client";
import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Course } from "@/types/Course";
import { getAllCourses, deleteCourse } from "@/server/courses";
import { Button } from "@/components/ui/button";
import {
  BookOpen,
  Edit3,
  Trash2,
  Plus,
  Users,
  GraduationCap,
  CalendarDays,
  Loader2,
} from "lucide-react";
import CreateCourseModal from "./CreateCourseModal";
import UpdateCourseModal from "./UpdateCourseModal";
import AlertSubmitter from "@/server/confirmAlert";

const CourseManagement = () => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [showUpdateModal, setShowUpdateModal] = useState<boolean>(false);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState<number>(0);

  // Fetch all courses
  useEffect(() => {
    const fetchCourses = async () => {
      try {
        setLoading(true);
        const response = await getAllCourses();
        setCourses(response);
      } catch (err: any) {
        // console.log(err);

        const errorMsg =
          err?.response?.data?.message ||
          "Unable to fetch courses. Please try again.";
        toast.error(errorMsg);
      } finally {
        setLoading(false);
      }
    };
    fetchCourses();
  }, [refreshTrigger]);

  // Handle delete
  const handleDelete = (course: Course) => {
    AlertSubmitter(
      "Delete Course",
      `Are you sure you want to delete "${course.name}"? This action cannot be undone.`,
      async () => {
        try {
          await deleteCourse(course._id!);
          toast.success("Course deleted successfully!");
          setRefreshTrigger((prev) => prev + 1);
        } catch (err: any) {
          const errorMsg =
            err?.response?.data?.message ||
            "Failed to delete course. Please try again.";
          toast.error(errorMsg);
        }
      },
    );
  };

  // Handle edit
  const handleEdit = (course: Course) => {
    setSelectedCourse(course);
    setShowUpdateModal(true);
  };

  // Handle success callbacks
  const handleCreateSuccess = () => {
    setShowCreateModal(false);
    setRefreshTrigger((prev) => prev + 1);
  };

  const handleUpdateSuccess = () => {
    setShowUpdateModal(false);
    setSelectedCourse(null);
    setRefreshTrigger((prev) => prev + 1);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl border border-[#139bab]/20 p-6">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-[#139bab] to-[#0d7a87] flex items-center justify-center">
              <GraduationCap className="h-6 w-6 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-bold bg-gradient-to-r from-[#139bab] to-[#0d7a87] bg-clip-text text-transparent">
                Course Management
              </h2>
              <p className="text-sm text-gray-600">
                Create and manage courses for your institution
              </p>
            </div>
          </div>
          <Button
            onClick={() => setShowCreateModal(true)}
            className="bg-brand-n hover:bg-brand-d text-white rounded-xl transition-all duration-300 flex items-center gap-2"
          >
            <Plus className="h-5 w-5" />
            Create New Course
          </Button>
        </div>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="flex justify-center items-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-[#139bab]" />
        </div>
      )}

      {/* Courses Grid */}
      {!loading && courses.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {courses.map((course) => (
            <div
              key={course._id}
              className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl border border-[#139bab]/20 p-6 hover:shadow-2xl transition-all duration-300"
            >
              {/* Course Header */}
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-[#139bab]/20 to-blue-100 flex items-center justify-center">
                    <BookOpen className="h-5 w-5 text-[#139bab]" />
                  </div>
                  <h3 className="text-lg font-bold text-gray-800 capitalize">
                    {course.name}
                  </h3>
                </div>
                <div className="flex gap-2">
                  <Button
                    onClick={() => handleEdit(course)}
                    size="sm"
                    variant="outline"
                    className="h-8 w-8 p-0 border-[#139bab]/30 hover:bg-[#139bab]/10"
                  >
                    <Edit3 className="h-4 w-4 text-[#139bab]" />
                  </Button>
                  <Button
                    onClick={() => handleDelete(course)}
                    size="sm"
                    variant="outline"
                    className="h-8 w-8 p-0 border-red-300 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4 text-red-600" />
                  </Button>
                </div>
              </div>

              {/* Course Details */}
              <div className="space-y-3">
                {course.description && (
                  <p className="text-sm text-gray-600 line-clamp-2">
                    {course.description}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-3 pt-3 border-t border-gray-200">
                  <div className="flex items-center gap-2">
                    <CalendarDays className="h-4 w-4 text-[#139bab]" />
                    <div>
                      <p className="text-xs text-gray-500">Enrollment Year</p>
                      <p className="text-sm font-semibold text-gray-800">
                        {typeof course.enrollmentYear === "object" &&
                        course.enrollmentYear !== null
                          ? (course.enrollmentYear as any).sessionYear
                          : "N/A"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-[#139bab]" />
                    <div>
                      <p className="text-xs text-gray-500">Batches</p>
                      <p className="text-sm font-semibold text-gray-800">
                        {course.batches?.length || 0}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-2">
                  <span className="px-3 py-1 bg-[#139bab]/10 text-[#139bab] rounded-full text-xs font-medium capitalize">
                    {course.medium || "N/A"}
                  </span>
                  <span className="px-3 py-1 bg-blue-50 text-blue-600 rounded-full text-xs font-medium">
                    Roll: {course.rollNoStart || "N/A"}
                  </span>
                  {course.isMediumSpecific && (
                    <span className="px-3 py-1 bg-green-50 text-green-600 rounded-full text-xs font-medium">
                      Medium Specific
                    </span>
                  )}
                  {course.boardSpecific && (
                    <span className="px-3 py-1 bg-purple-50 text-purple-600 rounded-full text-xs font-medium">
                      Board Specific
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && courses.length === 0 && (
        <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl border border-[#139bab]/20 p-12 text-center">
          <div className="h-20 w-20 rounded-full bg-[#139bab]/10 flex items-center justify-center mx-auto mb-4">
            <BookOpen className="h-10 w-10 text-[#139bab]" />
          </div>
          <h3 className="text-xl font-bold text-gray-800 mb-2">
            No Courses Found
          </h3>
          <p className="text-gray-600 mb-6">
            Get started by creating your first course
          </p>
          <Button
            onClick={() => setShowCreateModal(true)}
            className="bg-brand-n hover:bg-brand-d text-white rounded-xl transition-all duration-300"
          >
            <Plus className="h-5 w-5 mr-2" />
            Create Course
          </Button>
        </div>
      )}

      {/* Modals */}
      {showCreateModal && (
        <CreateCourseModal
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          onSuccess={handleCreateSuccess}
        />
      )}

      {showUpdateModal && selectedCourse && (
        <UpdateCourseModal
          isOpen={showUpdateModal}
          onClose={() => {
            setShowUpdateModal(false);
            setSelectedCourse(null);
          }}
          onSuccess={handleUpdateSuccess}
          course={selectedCourse}
        />
      )}
    </div>
  );
};

export default CourseManagement;
