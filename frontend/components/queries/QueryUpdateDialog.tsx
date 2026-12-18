import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";
import { Button } from "../ui/button";
import { GrDocumentUpdate } from "react-icons/gr";
import { Enquiry } from "@/types/common";
import { Phone, User, NotebookTabs } from "lucide-react";
import { MdClass } from "react-icons/md";
type Props = {
  viewModal: boolean;
  setModal: React.Dispatch<React.SetStateAction<boolean>>;
  onUploadSuccess?: () => void;
  queryToUpdate: Enquiry | undefined;
  setQueryToUpdate: React.Dispatch<React.SetStateAction<Enquiry | undefined>>;
};

const QueryUpdateDialog: React.FC<Props> = ({
  viewModal,
  setModal,
  queryToUpdate,
  setQueryToUpdate,
}) => {
  return (
    <Dialog open={viewModal} onOpenChange={setModal}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className="bg-transparent text-black border-green-600 "
          color="blue"
          onClick={() => setModal(true)}
        >
          {/* <Upload className="h-4 w-4 mr-2" /> */}
          <GrDocumentUpdate className="h-4 w-4 mr-2" />
          Update Query Status
        </Button>
      </DialogTrigger>
      <DialogContent aria-describedby={undefined} className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl font-bold">
            Enquiry Details
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="p-4 bg-white border rounded-lg shadow-sm hover:shadow-md transition">
            {/* Name */}
            <div className="flex items-center gap-2 mb-2">
              <User className="w-5 h-5 text-blue-600" />
              <p className="font-semibold text-gray-800">
                {queryToUpdate?.name || "N/A"}
              </p>
            </div>

            {/* Mobile */}
            <div className="flex items-center gap-2 text-gray-700 mb-2">
              <Phone className="w-5 h-5 text-green-600" />
              <span>{queryToUpdate?.mobileNumber}</span>
            </div>

            {/* Query */}
            <div className="flex items-center gap-2 text-gray-700 mb-2">
              <NotebookTabs className="w-5 h-5 text-purple-600" />
              <span>{queryToUpdate?.query}</span>
            </div>

            {/* Class */}
            <div className="flex items-center gap-2 text-gray-700 mb-2">
              <MdClass className="w-5 h-5 text-orange-600" />
              <span>{queryToUpdate?.targetClass}</span>
            </div>

            {/* Created At */}
            <p className="text-sm text-gray-500 mt-2">
              {new Date(
                queryToUpdate?.createdAt || new Date()
              ).toLocaleString()}
            </p>
          </div>
        </div>
        <div className="flex justify-end gap-3">
          <Button
            variant="outline"
            className="border-green-600 bg-green-200 hover:bg-green-400"
            color="cyan"
          >
            Update Status
          </Button>
          <Button
            className="bg-blue-600 hover:bg-blue-700"
            onClick={() => {
              setModal(false);
            }}
          >
            {" "}
            Cancel{" "}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default QueryUpdateDialog;
