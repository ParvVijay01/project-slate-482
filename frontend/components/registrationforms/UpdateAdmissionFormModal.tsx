"use client";

import React, { useState, useEffect } from "react";
import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import toast from "react-hot-toast";
import { IAdmissionRequests } from "@/types/payment";
import {
  updateAdmissionRequestByFormNumber,
  uploadStudentImageFile,
} from "@/server/server";
import { Checkbox } from "@/components/ui/checkbox";
import { useAppSelector } from "../redux/hooks";
import { RootState } from "../redux/store";
import { WebSettings } from "@/types/SessionDatabaseManager";

const CLASS_COURSE_MAPPER: Record<string, string> = {
  "10th-to-11th-moving": "nurture",
  "11th-to-12th-moving": "enthuse",
  "11-plus-12": "nurture",
  Achiever: "achiever",
  "offline-test-series": "cw-nts",
  "study-material": "study-material",
};

const EXAM_CENTER_OPTIONS = [
  "Emmanuel Mission School,Talwandi, Kota",
  "Sophian Kids School, Kunhadi, Kota",
  "Shree Krisha Education Campus, Near New Look School, Naya Nohra, Coral Park, Kota",
  "Vidyashram Public School, Vidya Vihar, Naya Nohra, Kota",
  "Carrerwill Neet Division, Road No 2 Vibrant Tower, Gate No 2, Kota",
  "Patna",
];

type FormData = {
  formNumber: number;
  name: string;
  class: string;
  course: string;
  previousSchoolName: string;
  medium: string;
  DOB: string;
  board: string;
  gender: string;
  category: string;
  state: string;
  city: string;
  district: string;
  pinCode: string;
  permanentAddress: string;
  currentAddress: string;
  mobileNumber: string;
  whatsAppNumber: string;
  email: string;
  tShirtSize: string;
  howDidYouHearAboutUs: string;
  programmeName: string;
  emergencyContact: string;
  sessionYear: string;
  parent: {
    occupation: string;
    fatherName: string;
    motherName: string;
    parentContact: string;
    email: string;
    parentWhatsapp: string;
  };
  image: { public_id?: string; url?: string };
  examCenter: { address: string; city: string };
  CWSAT: {
    isGiven: boolean;
    percentage: number;
    scholarship: number;
  };
};

const buildFormData = (request: IAdmissionRequests): FormData => ({
  formNumber: request.formNumber,
  name: request.name || "",
  class: request.class || "",
  course: request.course || "",
  previousSchoolName: request.previousSchoolName || "",
  medium: request.medium || "english",
  DOB: request.DOB || "",
  board: request.board || "",
  gender: request.gender || "MALE",
  category: request.category || "",
  state: request.state || "",
  city: request.city || "",
  district: request.district || "",
  pinCode: request.pinCode || "",
  permanentAddress: request.permanentAddress || "",
  currentAddress: request.currentAddress || "",
  mobileNumber: request.mobileNumber || "",
  whatsAppNumber: request.whatsAppNumber || "",
  email: request.email || "",
  tShirtSize: request.tShirtSize || "",
  howDidYouHearAboutUs: request.howDidYouHearAboutUs || "",
  programmeName: request.programmeName || "",
  emergencyContact: request.emergencyContact || "",
  sessionYear:
    typeof request.sessionYear === "object"
      ? request.sessionYear?._id || ""
      : request.sessionYear || "",
  parent: {
    occupation: request.parent?.occupation || "",
    fatherName: request.parent?.fatherName || "",
    motherName: request.parent?.motherName || "",
    parentContact: request.parent?.parentContact || "",
    email: request.parent?.email || "",
    parentWhatsapp: request.parent?.parentWhatsapp || "",
  },
  image: {
    public_id: request.image?.public_id,
    url: request.image?.url,
  },
  examCenter: {
    address: request.examCenter?.address || "",
    city: request.examCenter?.city || "",
  },
  CWSAT: {
    isGiven: request.CWSAT?.isGiven || false,
    percentage: request.CWSAT?.percentage || 0,
    scholarship: request.CWSAT?.scholarship || 0,
  },
});

interface UpdateAdmissionFormModalProps {
  isOpen: boolean;
  onClose: (open: boolean) => void;
  request: IAdmissionRequests | null;
  onSuccess: () => void;
}

const UpdateAdmissionFormModal: React.FC<UpdateAdmissionFormModalProps> = ({
  isOpen,
  onClose,
  request,
  onSuccess,
}) => {
  const [formData, setFormData] = useState<FormData | null>(null);
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [selectedImagePreview, setSelectedImagePreview] = useState<
    string | null
  >(null);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    if (request) {
      setFormData(buildFormData(request));
      setSelectedImageFile(null);
      setSelectedImagePreview(null);
    }
  }, [request]);

  const handleClose = (open: boolean) => {
    if (!open) {
      setSelectedImageFile(null);
      setSelectedImagePreview(null);
    }
    onClose(open);
  };

  const setField = <K extends keyof FormData>(key: K, value: FormData[K]) =>
    setFormData((prev) => (prev ? { ...prev, [key]: value } : prev));

  const handleClassChange = (selectedClass: string) => {
    const course = CLASS_COURSE_MAPPER[selectedClass] || "";
    setFormData((prev) =>
      prev ? { ...prev, class: selectedClass, course } : prev,
    );
  };

  const EXAM_CENTERS: WebSettings = useAppSelector(
    (state: RootState) => state.webSettings,
  );

  // console.log("EXAM-CENTERS", EXAM_CENTERS);

  const handleExamCenterChange = (address: string) => {
    // const city = address === "Patna" ? "patna" : "kota";
    const CENTER = EXAM_CENTERS.exam_centers.find(
      (center) => center.address === address,
    );

    setFormData((prev) =>
      prev
        ? {
            ...prev,
            examCenter: { address, city: CENTER?.city || "kota" },
            city: CENTER?.city || "kota",
          }
        : prev,
    );
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setSelectedImageFile(file);
    if (!file) {
      setSelectedImagePreview(null);
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => setSelectedImagePreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleUpdate = async () => {
    if (!formData) return;

    if (
      formData.class === "offline-test-series" &&
      formData.course === "cw-nts" &&
      formData.examCenter.address &&
      !EXAM_CENTER_OPTIONS.includes(formData.examCenter.address)
    ) {
      toast.error("Please select a valid exam center");
      return;
    }

    setUpdating(true);
    try {
      let image = formData.image;
      if (selectedImageFile) {
        const imageUploadResponse =
          await uploadStudentImageFile(selectedImageFile);
        if (!imageUploadResponse?.image) throw new Error("Image upload failed");
        image = imageUploadResponse.image;
      }

      const payload: any = {
        name: formData.name,
        class: formData.class,
        course: formData.course,
        previousSchoolName: formData.previousSchoolName,
        medium: formData.medium,
        DOB: formData.DOB,
        board: formData.board,
        gender: formData.gender,
        category: formData.category,
        state: formData.state,
        city: formData.city,
        district: formData.district,
        pinCode: formData.pinCode,
        permanentAddress: formData.permanentAddress,
        currentAddress: formData.currentAddress,
        whatsAppNumber: formData.whatsAppNumber,
        email: formData.email,
        tShirtSize: formData.tShirtSize,
        howDidYouHearAboutUs: formData.howDidYouHearAboutUs,
        programmeName: formData.programmeName,
        emergencyContact: formData.emergencyContact,
        parent: formData.parent,
        CWSAT: formData.CWSAT,
        image,
        sessionYear: formData.sessionYear,
      };

      if (
        formData.class === "offline-test-series" &&
        formData.course === "cw-nts"
      ) {
        payload.examCenter = {
          address: formData.examCenter.address,
          city: formData.examCenter.address === "Patna" ? "patna" : "kota",
        };
      }

      await updateAdmissionRequestByFormNumber(formData.formNumber, payload);
      toast.success("Admission form updated successfully");
      onClose(false);
      onSuccess();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Failed to update form");
    } finally {
      setUpdating(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-white">
        <DialogHeader>
          <DialogTitle>Update Admission Form</DialogTitle>
          <DialogDescription>
            Editable fields only. Admission status, fees status, payment, date,
            and counselor code are not updated from this form.
          </DialogDescription>
        </DialogHeader>

        {formData && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-2">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input
                value={formData.name}
                onChange={(e) => setField("name", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Class</Label>
              <Select value={formData.class} onValueChange={handleClassChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Select class" />
                </SelectTrigger>
                <SelectContent>
                  {Object.keys(CLASS_COURSE_MAPPER).map((cls) => (
                    <SelectItem key={cls} value={cls}>
                      {cls}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Course (Auto-filled)</Label>
              <Input value={formData.course} disabled />
            </div>
            <div className="space-y-2">
              <Label>Mobile Number</Label>
              <Input value={formData.mobileNumber} disabled />
            </div>
            <div className="space-y-2">
              <Label>WhatsApp Number</Label>
              <Input
                value={formData.whatsAppNumber}
                onChange={(e) => setField("whatsAppNumber", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input
                value={formData.email}
                onChange={(e) => setField("email", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Previous School</Label>
              <Input
                value={formData.previousSchoolName}
                onChange={(e) => setField("previousSchoolName", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>DOB</Label>
              <Input
                type="date"
                value={formData.DOB ? formData.DOB.slice(0, 10) : ""}
                onChange={(e) => setField("DOB", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Board</Label>
              <Input
                value={formData.board}
                onChange={(e) => setField("board", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Medium</Label>
              <Select
                value={formData.medium}
                onValueChange={(v) => setField("medium", v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select medium" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="english">English</SelectItem>
                  <SelectItem value="hindi">Hindi</SelectItem>
                  <SelectItem value="combined">Combined</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Gender</Label>
              <Select
                value={formData.gender}
                onValueChange={(v) => setField("gender", v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select gender" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MALE">Male</SelectItem>
                  <SelectItem value="FEMALE">Female</SelectItem>
                  <SelectItem value="OTHER">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Category</Label>
              <Input
                value={formData.category}
                onChange={(e) => setField("category", e.target.value)}
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>Exam Center</Label>
              <Select
                value={formData.examCenter.address}
                onValueChange={handleExamCenterChange}
                disabled={formData.course !== "cw-nts"}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select exam center" />
                </SelectTrigger>
                <SelectContent>
                  {EXAM_CENTERS.exam_centers &&
                    EXAM_CENTERS.exam_centers.map((center) => (
                      <SelectItem key={center.address} value={center.address}>
                        {center.address}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
              {formData.class !== "offline-test-series" && (
                <p className="text-xs text-gray-500">
                  Exam center can only be updated for offline-test-series
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label>State</Label>
              <Input
                value={formData.state}
                onChange={(e) => setField("state", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>City</Label>
              <Input
                value={formData.city}
                onChange={(e) => setField("city", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>District</Label>
              <Input
                value={formData.district}
                onChange={(e) => setField("district", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Pin Code</Label>
              <Input
                value={formData.pinCode}
                onChange={(e) => setField("pinCode", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>T-Shirt Size</Label>
              <Input
                value={formData.tShirtSize}
                onChange={(e) => setField("tShirtSize", e.target.value)}
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>Permanent Address</Label>
              <Input
                value={formData.permanentAddress}
                onChange={(e) => setField("permanentAddress", e.target.value)}
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>Current Address</Label>
              <Input
                value={formData.currentAddress}
                onChange={(e) => setField("currentAddress", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>How Did You Hear About Us</Label>
              <Input
                value={formData.howDidYouHearAboutUs}
                onChange={(e) =>
                  setField("howDidYouHearAboutUs", e.target.value)
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Programme Name</Label>
              <Input
                value={formData.programmeName}
                onChange={(e) => setField("programmeName", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Emergency Contact</Label>
              <Input
                value={formData.emergencyContact}
                onChange={(e) => setField("emergencyContact", e.target.value)}
              />
            </div>

            {/* Parent Details */}
            <div className="col-span-1 md:col-span-2 pt-4 pb-2">
              <h3 className="font-semibold text-lg border-b pb-2">
                Parent Details
              </h3>
            </div>
            <div className="space-y-2">
              <Label>Father's Name</Label>
              <Input
                value={formData.parent.fatherName}
                onChange={(e) =>
                  setField("parent", {
                    ...formData.parent,
                    fatherName: e.target.value,
                  })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Mother's Name</Label>
              <Input
                value={formData.parent.motherName}
                onChange={(e) =>
                  setField("parent", {
                    ...formData.parent,
                    motherName: e.target.value,
                  })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Parent Contact</Label>
              <Input
                value={formData.parent.parentContact}
                onChange={(e) =>
                  setField("parent", {
                    ...formData.parent,
                    parentContact: e.target.value,
                  })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Parent WhatsApp</Label>
              <Input
                value={formData.parent.parentWhatsapp}
                onChange={(e) =>
                  setField("parent", {
                    ...formData.parent,
                    parentWhatsapp: e.target.value,
                  })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Parent Email</Label>
              <Input
                value={formData.parent.email}
                onChange={(e) =>
                  setField("parent", {
                    ...formData.parent,
                    email: e.target.value,
                  })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Parent Occupation</Label>
              <Input
                value={formData.parent.occupation}
                onChange={(e) =>
                  setField("parent", {
                    ...formData.parent,
                    occupation: e.target.value,
                  })
                }
              />
            </div>

            {/* CWSAT Details */}
            <div className="col-span-1 md:col-span-2 pt-4 pb-2">
              <h3 className="font-semibold text-lg border-b pb-2">
                CWSAT Details
              </h3>
            </div>
            <div className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4 shadow-sm md:col-span-2">
              <Checkbox
                checked={formData.CWSAT.isGiven}
                onCheckedChange={(checked) =>
                  setField("CWSAT", {
                    ...formData.CWSAT,
                    isGiven: checked as boolean,
                  })
                }
              />
              <div className="space-y-1 leading-none">
                <Label>CWSAT Given</Label>
                <p className="text-sm text-muted-foreground">
                  Check this if the student has given the CWSAT exam
                </p>
              </div>
            </div>
            {formData.CWSAT.isGiven && (
              <>
                <div className="space-y-2">
                  <Label>Percentage</Label>
                  <Input
                    type="number"
                    value={formData.CWSAT.percentage}
                    onChange={(e) =>
                      setField("CWSAT", {
                        ...formData.CWSAT,
                        percentage: Number(e.target.value),
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Scholarship (%)</Label>
                  <Input
                    type="number"
                    value={formData.CWSAT.scholarship}
                    onChange={(e) =>
                      setField("CWSAT", {
                        ...formData.CWSAT,
                        scholarship: Number(e.target.value),
                      })
                    }
                  />
                </div>
              </>
            )}

            {/* Image Upload */}
            <div className="space-y-2 md:col-span-2">
              <Label>Upload Image</Label>
              <Input
                type="file"
                accept="image/*"
                onChange={handleImageSelect}
              />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                <div className="border border-gray-200 rounded-lg p-3">
                  <p className="text-xs font-semibold text-gray-600 mb-2">
                    Existing Image
                  </p>
                  {formData.image?.url ? (
                    <img
                      src={formData.image.url}
                      alt="Existing student"
                      className="w-full h-44 object-contain rounded-md bg-gray-50"
                    />
                  ) : (
                    <p className="text-xs text-gray-500">No existing image</p>
                  )}
                </div>
                <div className="border border-gray-200 rounded-lg p-3">
                  <p className="text-xs font-semibold text-gray-600 mb-2">
                    New Selected Image
                  </p>
                  {selectedImagePreview ? (
                    <img
                      src={selectedImagePreview}
                      alt="New selected"
                      className="w-full h-44 object-contain rounded-md bg-gray-50"
                    />
                  ) : (
                    <p className="text-xs text-gray-500">
                      No new image selected
                    </p>
                  )}
                  {selectedImageFile && (
                    <p className="text-xs text-gray-500 mt-2 break-all">
                      {selectedImageFile.name}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="md:col-span-2 pt-2">
              <Button
                className="w-full bg-brand-n hover:bg-brand-d"
                onClick={handleUpdate}
                disabled={updating}
              >
                {updating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Updating...
                  </>
                ) : (
                  "Update Form"
                )}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default UpdateAdmissionFormModal;
