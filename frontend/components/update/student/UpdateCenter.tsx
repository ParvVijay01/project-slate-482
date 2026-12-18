"use client";

import React, { useState, useEffect } from "react";
import { MapPin, Save, X, Edit } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { updateStudentCenter } from "@/server/update-students";
import toast from "react-hot-toast";
import { WebSettings } from "@/types/SessionDatabaseManager";
import { useAppSelector } from "@/components/redux/hooks";
import { RootState } from "@/components/redux/store";

interface UpdateCenterProps {
  rollNumber: number;
  currentCenter: string;
  onUpdateSuccess?: () => void;
}

const AVAILABLE_CENTERS = [
  "Emmanuel Mission School,Talwandi, Kota",
  "Sophian Kids School, Kunhadi, Kota",
  "Shree Krisha Education Campus, Near New Look School, Naya Nohra, Coral Park, Kota",
  "Vidyashram Public School, Vidya Vihar, Naya Nohra, Kota",
  "Carrerwill Neet Division, Road No 2 Vibrant Tower, Gate No 2, Kota",
  "Patna",
];

const UpdateCenter: React.FC<UpdateCenterProps> = ({
  rollNumber,
  currentCenter,
  onUpdateSuccess,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [selectedCenter, setSelectedCenter] = useState(currentCenter || "");
  const [loading, setLoading] = useState(false);
  const EXAM_CENTERS: WebSettings = useAppSelector(
    (state: RootState) => state.webSettings,
  );

  // Update selectedCenter when currentCenter prop changes (after refetch)
  useEffect(() => {
    setSelectedCenter(currentCenter || "");
  }, [currentCenter]);

  const handleSave = async () => {
    if (!selectedCenter) {
      toast.error("Please select a center");
      return;
    }

    setLoading(true);
    try {
      const CENTER = EXAM_CENTERS.exam_centers.find(
        (center) => center.address === selectedCenter,
      );

      const response = await updateStudentCenter({
        rollNo: rollNumber,
        centerAddress: selectedCenter,
        city: CENTER?.city?.toLowerCase() || "kota",
      });

      toast.success("Center updated successfully");
      setIsEditing(false);

      // Trigger refetch of student data
      if (onUpdateSuccess) {
        onUpdateSuccess();
      }
    } catch (error: any) {
      console.error("Error updating center:", error);
      toast.error(error?.response?.data?.message || "Failed to update center");
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setSelectedCenter(currentCenter || "");
    setIsEditing(false);
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            Exam Center Information
          </h2>
          <p className="text-gray-600 mt-1">
            Update the exam center for this student
          </p>
        </div>

        <div className="flex space-x-2">
          {!isEditing ? (
            <Button
              onClick={() => setIsEditing(true)}
              className="flex items-center space-x-2"
            >
              <Edit className="h-4 w-4" />
              <span>Edit</span>
            </Button>
          ) : (
            <div className="flex space-x-2">
              <Button
                onClick={handleSave}
                disabled={loading || selectedCenter === currentCenter}
                className="flex items-center space-x-2"
              >
                <Save className="h-4 w-4" />
                <span>{loading ? "Saving..." : "Save"}</span>
              </Button>
              <Button
                variant="outline"
                onClick={handleCancel}
                className="flex items-center space-x-2"
              >
                <X className="h-4 w-4" />
                <span>Cancel</span>
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2 text-lg">
            <MapPin className="h-5 w-5" />
            <span>Center Address</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <Label htmlFor="centerAddress" className="text-sm font-medium">
              Select Exam Center
            </Label>

            {!isEditing ? (
              <div className="p-3 bg-gray-50 rounded-md min-h-[40px] flex items-center">
                <span className="text-sm">
                  {currentCenter || "Not assigned"}
                </span>
              </div>
            ) : (
              <Select value={selectedCenter} onValueChange={setSelectedCenter}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select exam center" />
                </SelectTrigger>
                <SelectContent>
                  {EXAM_CENTERS.exam_centers &&
                    EXAM_CENTERS.exam_centers.map((center, index) => (
                      <SelectItem
                        key={index}
                        value={center.address}
                        disabled={center.address === ""}
                      >
                        {center.address === ""
                          ? "-- Select Center --"
                          : center.address?.toUpperCase()}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Info Message */}
          {isEditing && (
            <div className="mt-4 bg-blue-50 border border-blue-200 rounded-md p-4">
              <div className="flex items-start">
                <div className="flex-shrink-0">
                  <MapPin className="h-5 w-5 text-blue-400" />
                </div>
                <div className="ml-3">
                  <p className="text-sm text-blue-800">
                    Select the appropriate exam center for the student. This
                    will be used for exam-related communications and logistics.
                  </p>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default UpdateCenter;
