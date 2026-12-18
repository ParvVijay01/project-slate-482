import { useEffect, useState } from "react";
import {
  Pencil,
  Save,
  User,
  Phone,
  Mail,
  MapPin,
  School,
  FileText,
  CircleArrowOutUpRight,
  BookCheck,
  Percent,
} from "lucide-react";
import { ConfirmAdmission } from "@/types/ConfirmAdmission";
import toast from "react-hot-toast";
import { updateCWSAT } from "@/server/confirmadmission";
import FeesForm from "./ConfirmAdmissionPayment";

interface Props {
  data: ConfirmAdmission;
  setFormDetails: React.Dispatch<React.SetStateAction<ConfirmAdmission>>;
  setFound: React.Dispatch<React.SetStateAction<boolean>>;
}

const EditAndSaveFormDetails: React.FC<Props> = ({
  setFormDetails,
  setFound,
  data,
}) => {
  const [edit, setEdit] = useState(false);
  const [updatingCWSAT, setUpdatingCWSAT] = useState(false);
  const [form, setForm] = useState<ConfirmAdmission>(data);
  const [confirmAdmission, setConfirmAdmission] = useState<boolean>(true);

  useEffect(() => {
    setForm(data);
    return () => {
      setEdit(false);
    };
  }, [data]);

  const handleChange = (key: keyof ConfirmAdmission, value: any) => {
    setForm({ ...form, [key]: value });
  };

  const saveChanges = async () => {
    if (
      form?.CWSAT?.isGiven &&
      !(form?.CWSAT?.percentage || form?.CWSAT?.scholarship)
    ) {
      toast.error(
        "CWSAT is marked as given, but Percentage and Scholarship is empty",
      );
    }
    try {
      setUpdatingCWSAT(true);
      const response = await updateCWSAT(form.formNumber, form.CWSAT);
      setForm(response.data);
      toast.success("CWSAT Details Updated");
      setEdit(false);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Error in updating CWSAT");
      setEdit(false);
    } finally {
      setUpdatingCWSAT(false);
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto bg-white shadow-sm rounded-2xl p-6 border border-brand-l">
      {/* Header */}
      <div className="flex justify-between items-center pb-4 border-b border-brand-l">
        <div className="flex items-center gap-2">
          <div className="w-1 h-6 rounded-full bg-brand-n" />
          <h2 className="text-lg font-bold text-brand-d">
            Student Admission Details{" "}
            <span className="text-brand-n font-extrabold">
              #{data?.formNumber}
            </span>
          </h2>
        </div>

        {!confirmAdmission &&
          (edit ? (
            <button
              onClick={saveChanges}
              className="flex items-center gap-2 px-4 py-1.5 rounded-xl text-white font-semibold bg-brand-n hover:bg-brand-d transition active:scale-95 text-sm"
            >
              <Save size={15} />
              {updatingCWSAT ? "Saving..." : "Save CWSAT"}
            </button>
          ) : (
            <div className="flex flex-row justify-center items-center gap-3">
              <button
                onClick={() => setEdit(true)}
                className="flex items-center gap-2 px-4 py-1.5 rounded-xl text-white font-semibold bg-brand-n hover:bg-brand-d transition active:scale-95 text-sm"
              >
                <Pencil size={15} /> Edit CWSAT
              </button>
              <button
                onClick={() => setConfirmAdmission(true)}
                className="flex items-center gap-2 px-4 py-1.5 rounded-xl text-white font-semibold bg-brand-d hover:opacity-90 transition active:scale-95 text-sm"
              >
                <CircleArrowOutUpRight size={15} />
                Confirm Admission
              </button>
            </div>
          ))}
      </div>

      {confirmAdmission ? (
        <>
          <FeesForm
            setFormDetails={setFormDetails}
            setFound={setFound}
            data={form}
          />
        </>
      ) : (
        <>
          {edit && <EditCWSAT form={form} setForm={setForm} />}

          {/* Personal Info */}
          <SectionHeading>Personal Details</SectionHeading>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-4">
            {/* Course badge */}
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                Course
              </label>
              <div className="flex items-center gap-2 px-3 py-2 bg-brand-n rounded-xl">
                <FileText size={16} className="text-white/70" />
                <span className="text-white font-bold text-sm">
                  {form?.course?.toUpperCase() || "—"}
                </span>
              </div>
            </div>

            {form?.course?.toUpperCase() === "CW-NTS" && (
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  Exam Center
                </label>
                <div className="flex items-center gap-2 px-3 py-2 bg-brand-l/20 border border-brand-l rounded-xl">
                  <FileText size={16} className="text-brand-n" />
                  <span className="text-brand-d font-semibold text-sm">
                    {form?.examCenter?.address?.toUpperCase() || "—"}
                  </span>
                </div>
              </div>
            )}

            <Field
              icon={<User size={16} />}
              label="Name"
              value={form?.name || "N/A"}
              editable={false}
              onChange={(v) => handleChange("name", v)}
            />
            <Field
              icon={<School size={16} />}
              label="Class"
              value={form?.class || "N/A"}
              editable={false}
            />
            <Field
              icon={<Phone size={16} />}
              label="Mobile Number"
              value={form?.mobileNumber || "N/A"}
              editable={false}
              onChange={(v) => handleChange("mobileNumber", v)}
            />
            <Field
              icon={<Phone size={16} />}
              label="WhatsApp Number"
              value={form?.whatsAppNumber || "N/A"}
              editable={false}
              onChange={(v) => handleChange("whatsAppNumber", v)}
            />
            <Field
              icon={<Mail size={16} />}
              label="Email"
              value={form?.email || "N/A"}
              editable={false}
              onChange={(v) => handleChange("email", v)}
            />
            <Field
              icon={<FileText size={16} />}
              label="Previous School"
              value={form?.previousSchoolName || "N/A"}
              editable={false}
              onChange={(v) => handleChange("previousSchoolName", v)}
            />
            <Field
              icon={<FileText size={16} />}
              label="Medium"
              value={form?.medium || "N/A"}
              editable={false}
              onChange={(v) => handleChange("medium", v)}
            />
            <Field
              icon={<FileText size={16} />}
              label="Board"
              value={form?.board || "N/A"}
              editable={false}
              onChange={(v) => handleChange("board", v)}
            />
            <Field
              icon={<FileText size={16} />}
              label="DOB"
              value={form?.DOB || "N/A"}
              editable={false}
            />
            <Field
              icon={<FileText size={16} />}
              label="Emergency Contact"
              value={form?.emergencyContact || "N/A"}
              editable={false}
              onChange={(v) => handleChange("emergencyContact", v)}
            />
            <Field
              icon={<FileText size={16} />}
              label="T-Shirt Size"
              value={form?.tShirtSize || "N/A"}
              editable={false}
              onChange={(v) => handleChange("tShirtSize", v)}
            />
            <Field
              label="Gender"
              value={form?.gender || "N/A"}
              editable={false}
              onChange={(v) => handleChange("gender", v as any)}
            />
            <Field
              label="Category"
              value={form?.category || "N/A"}
              editable={false}
              onChange={(v) => handleChange("category", v)}
            />
          </div>

          {/* Address */}
          <SectionHeading>Address Details</SectionHeading>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-4">
            <Field
              label="State"
              value={form?.state || "N/A"}
              editable={false}
              onChange={(v) => handleChange("state", v as any)}
            />
            <Field
              label="District"
              value={form?.district || "N/A"}
              editable={false}
              onChange={(v) => handleChange("district", v)}
            />
            <Field
              label="City"
              value={form?.city || "N/A"}
              editable={false}
              onChange={(v) => handleChange("city", v)}
            />
            <Field
              label="Pincode"
              value={form?.pinCode || "N/A"}
              editable={false}
              onChange={(v) => handleChange("pinCode", v)}
            />
            <Field
              icon={<MapPin size={16} />}
              label="Current Address"
              value={form?.currentAddress || "N/A"}
              editable={false}
              onChange={(v) => handleChange("currentAddress", v)}
            />
            <Field
              icon={<MapPin size={16} />}
              label="Permanent Address"
              value={form?.permanentAddress || "N/A"}
              editable={false}
              onChange={(v) => handleChange("permanentAddress", v)}
            />
          </div>

          {/* Parents */}
          <SectionHeading>Parental Details</SectionHeading>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-4">
            <Field
              label="Father Name"
              value={form?.parent.fatherName || "N/A"}
              editable={false}
              onChange={(v) =>
                setForm((p) => ({
                  ...p,
                  parent: { ...p.parent, fatherName: v },
                }))
              }
            />
            <Field
              label="Mother Name"
              value={form?.parent.motherName || "N/A"}
              editable={false}
              onChange={(v) =>
                setForm((p) => ({
                  ...p,
                  parent: { ...p.parent, motherName: v },
                }))
              }
            />
            <Field
              label="Parent Email"
              value={form?.parent.email || "N/A"}
              editable={false}
              onChange={(v) =>
                setForm((p) => ({ ...p, parent: { ...p.parent, email: v } }))
              }
            />
            <Field
              label="Parent Contact"
              value={form?.parent.parentContact || "N/A"}
              editable={false}
              onChange={(v) =>
                setForm((p) => ({
                  ...p,
                  parent: { ...p.parent, parentContact: v },
                }))
              }
            />
            <Field
              label="Parent WhatsApp"
              value={form?.parent.parentWhatsapp || "N/A"}
              editable={false}
              onChange={(v) =>
                setForm((p) => ({
                  ...p,
                  parent: { ...p.parent, parentWhatsapp: v },
                }))
              }
            />
            <Field
              label="Occupation"
              value={form?.parent.occupation || "N/A"}
              editable={false}
              onChange={(v) =>
                setForm((p) => ({
                  ...p,
                  parent: { ...p.parent, occupation: v },
                }))
              }
            />
          </div>

          {/* Additional */}
          <SectionHeading>Additional Information</SectionHeading>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-4">
            <Field
              label="Fees Status"
              value={form?.feesStatus || "N/A"}
              editable={false}
            />
            <Field
              label="How Did You Hear About Us"
              value={form?.howDidYouHearAboutUs || "N/A"}
              editable={false}
            />
          </div>
        </>
      )}
    </div>
  );
};

/* ── Section Heading ───────────────────────────────────────────────── */
function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 mt-8 mb-1">
      <div className="w-1 h-5 rounded-full bg-brand-n" />
      <h3 className="text-sm font-bold text-brand-d uppercase tracking-wide">
        {children}
      </h3>
    </div>
  );
}

/* ── Field ─────────────────────────────────────────────────────────── */
interface FieldProps {
  label: string;
  value: string;
  icon?: React.ReactNode;
  editable: boolean;
  onChange?: (v: string) => void;
}

function Field({ label, value, icon, editable, onChange }: FieldProps) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
        {label}
      </label>
      <div className="flex items-center gap-2">
        {icon && <span className="text-brand-n">{icon}</span>}
        {editable ? (
          <input
            className="flex-1 border border-brand-l rounded-xl px-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-brand-n focus:ring-1 focus:ring-brand-n"
            value={value}
            onChange={(e) => onChange && onChange(e.target.value)}
          />
        ) : (
          <span className="text-gray-800 text-sm font-medium">
            {value || "—"}
          </span>
        )}
      </div>
    </div>
  );
}

/* ── EditCWSAT ─────────────────────────────────────────────────────── */
interface CWSATProps {
  form: ConfirmAdmission | undefined;
  setForm: React.Dispatch<React.SetStateAction<ConfirmAdmission>>;
}

function EditCWSAT({ form, setForm }: CWSATProps) {
  return (
    <div className="mt-4 flex flex-wrap items-end gap-6 p-4 border border-brand-l rounded-xl bg-brand-l/10">
      {/* Is Given */}
      <div className="flex flex-col gap-1">
        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
          CWSAT Given
        </label>
        <div className="flex items-center gap-2 mt-1">
          <BookCheck size={18} className="text-brand-n" />
          <input
            type="checkbox"
            className="h-4 w-4 accent-brand-n cursor-pointer"
            checked={form?.CWSAT?.isGiven ?? false}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                CWSAT: { ...prev.CWSAT, isGiven: e.target.checked },
              }))
            }
          />
          <span className="text-sm text-gray-600">
            {form?.CWSAT?.isGiven ? "Yes" : "No"}
          </span>
        </div>
      </div>

      {/* Marks */}
      <div className="flex flex-col gap-1">
        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
          Marks (%)
        </label>
        <div className="flex items-center gap-2">
          <Percent size={16} className="text-brand-n" />
          <input
            type="number"
            className="w-28 border border-brand-l rounded-xl px-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-brand-n focus:ring-1 focus:ring-brand-n"
            value={form?.CWSAT?.percentage || 0}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                CWSAT: { ...prev.CWSAT, percentage: Number(e.target.value) },
              }))
            }
          />
        </div>
      </div>

      {/* Scholarship */}
      <div className="flex flex-col gap-1">
        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
          Scholarship (₹)
        </label>
        <input
          type="number"
          className="w-36 border border-brand-l rounded-xl px-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-brand-n focus:ring-1 focus:ring-brand-n"
          value={form?.CWSAT?.scholarship || 0}
          placeholder="amount in ₹"
          onChange={(e) =>
            setForm((prev) => ({
              ...prev,
              CWSAT: { ...prev.CWSAT, scholarship: Number(e.target.value) },
            }))
          }
        />
      </div>
    </div>
  );
}

export default EditAndSaveFormDetails;
