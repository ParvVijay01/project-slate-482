import { getFormDetailsForVerification } from "@/server/sessions";
import { ConfirmAdmission } from "@/types/ConfirmAdmission";
import React, { useRef, useState } from "react";
import toast from "react-hot-toast";
import { dummyAdmission } from "./dummy";
import EditAndSaveFormDetails from "./EditAndSaveFormDetails";
import { Search } from "lucide-react";

const ConfirmAdmissionWrapper = () => {
  const formRef = useRef<HTMLInputElement>(null);
  const [formDetails, setFormDetails] =
    useState<ConfirmAdmission>(dummyAdmission);
  const [searching, setSearching] = useState<boolean>(false);
  const [found, setFound] = useState<boolean>(false);

  const fetchFormDetailsByNumber = async () => {
    try {
      if (!formRef.current?.value.trim()) {
        toast.error("Please enter form number");
        return;
      } else {
        setSearching(true);
        setFormDetails(dummyAdmission);
        setFound(false);
        const response = await getFormDetailsForVerification(
          formRef.current.value,
        );
        setFormDetails({ ...response.data });
        setFound(true);
      }
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message || "Error in searching form number",
      );
      setFound(false);
    } finally {
      setSearching(false);
    }
  };

  return (
    <div>
      {/* Search Bar */}
      <section className="w-full flex justify-center py-10 bg-brand-l/5">
        <div className="w-full max-w-md bg-white shadow-sm rounded-2xl p-6 border border-brand-l flex flex-col gap-4">
          {/* Heading */}
          <div className="flex items-center gap-2">
            <div className="w-1 h-6 rounded-full bg-brand-n" />
            <h2 className="text-base font-bold text-brand-d">
              Confirm Admission
            </h2>
          </div>

          <div className="flex gap-3 items-end">
            <div className="flex-1 flex flex-col gap-1">
              <label
                htmlFor="form-number"
                className="text-xs font-semibold text-gray-500 uppercase tracking-wide"
              >
                Form Number
              </label>
              <input
                type="number"
                id="form-number"
                ref={formRef}
                disabled={searching}
                placeholder="Enter form number..."
                className="w-full border border-brand-l rounded-xl px-3 py-2 text-gray-700 text-sm focus:outline-none focus:border-brand-n focus:ring-1 focus:ring-brand-n disabled:bg-gray-50 disabled:text-gray-400"
              />
            </div>

            <button
              onClick={fetchFormDetailsByNumber}
              disabled={searching}
              className="flex items-center gap-2 bg-brand-n hover:bg-brand-d disabled:opacity-60 text-white px-5 py-2 rounded-xl font-semibold transition active:scale-95 text-sm"
            >
              <Search size={15} />
              {searching ? "Searching..." : "Search"}
            </button>
          </div>
        </div>
      </section>

      {/* Results */}
      <section className="py-6">
        {found && (
          <EditAndSaveFormDetails
            setFormDetails={setFormDetails}
            setFound={setFound}
            data={formDetails}
          />
        )}
      </section>
    </div>
  );
};

export default ConfirmAdmissionWrapper;
