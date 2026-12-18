"use client";
import { ReceiptManager } from "@/types/payment";
import React, { useState } from "react";
import toast from "react-hot-toast";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { fetchReceiptData } from "@/server/payments";
import { ContactRound } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const ReceiptTracker = () => {
  const [searchFilter, setSearchFilter] = useState<string>("");

  const [searching, setSearching] = useState<boolean>(false);
  const [paymentDetails, setPaymentDetails] = useState<ReceiptManager>();

  const handleFetchPayment = async () => {
    setSearching(true);
    try {
      if (!searchFilter) {
        toast.error("Please enter a valid roll number and amount");
        return;
      }
      // fetch the data
      const response = await fetchReceiptData(searchFilter);
      console.log(response);
      setPaymentDetails(response.data);

      toast.success("Data fetched successfully");
    } catch (error: any) {
      toast.error(error?.response?.data?.message ?? "Something went wrong");
    } finally {
      setSearching(false);
    }
  };
  return (
    <div>
      <div>
        {/* filter section */}
        <div className=" gap-4 flex flex-row  w-full justify-center items-center ">
          {/* roll number */}
          <div className="px-4 flex w-full flex-row justify-center items-center gap-3 py-2 rounded-lg bg-gray-100">
            <div className="flex w-full flex-row gap-2 my-2 items-center justify-center">
              <ContactRound size={20} />

              <Label className="font-semi-bold text-lg">
                {" "}
                Enter Receipt Number
              </Label>
            </div>
            <Input
              type="text"
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              placeholder="Enter Receipt Number"
            />
          </div>

          <div className="flex flex-row gap-4">
            {/* <Label>Actions</Label> */}
            {searching ? (
              <Button
                disabled
                className="px-4 py-2 bg-blue-600 hover:bg-blue-600 text-white"
              >
                Searching...
              </Button>
            ) : (
              <Button
                onClick={handleFetchPayment}
                className="px-4 py-2 bg-brand-n hover:bg-brand-d text-white"
              >
                Search
              </Button>
            )}
            <Button
              onClick={() => {
                setSearchFilter("");

                setPaymentDetails(undefined);
              }}
              className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white"
            >
              Reset
            </Button>
          </div>
        </div>
      </div>
      {paymentDetails && (
        <Table className="my-4">
          <TableHeader>
            <TableRow>
              {/* <TableHead>S.N.</TableHead> */}
              <TableHead>Form Number</TableHead>
              <TableHead>Form Type </TableHead>
              <TableHead>Receipt Number</TableHead>
              <TableHead>Generated For</TableHead>
              <TableHead>Generated in</TableHead>
              <TableHead>Notes</TableHead>
              <TableHead>Created At</TableHead>
              {/* <TableHead>QR Code ID</TableHead> */}
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              {/* <TableCell>{1}</TableCell> */}
              <TableCell>{paymentDetails?.formNumber ?? "-"}</TableCell>
              <TableCell>
                {paymentDetails?.formType ?? "-"}
                {/* </span> */}
              </TableCell>
              <TableCell>{paymentDetails?.receiptNumber ?? "-"}</TableCell>
              <TableCell>{paymentDetails?.generatedFor ?? "-"}</TableCell>
              <TableCell>{paymentDetails?.generatedIn ?? "-"}</TableCell>
              <TableCell>{paymentDetails?.notes ?? "-"}</TableCell>
              {/* <TableCell>{paymentDetails?.generatedFor}</TableCell> */}
              <TableCell>
                {new Date(paymentDetails?.createdAt).toLocaleDateString()}
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      )}
    </div>
  );
};

export default ReceiptTracker;
