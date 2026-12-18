import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { fetchPaymentByUTRAndDate } from "@/server/payments";
import { FetchedPayment, FetchUsingQRID, FetchUsingUTR } from "@/types/payment";
import { SelectValue } from "@radix-ui/react-select";
import { CalendarRange, ContactRound } from "lucide-react";
import React, { useState } from "react";
import toast from "react-hot-toast";

const FetchPaymentByUTRAndDate = () => {
  const [searchFilter, setSearchFilter] = useState<FetchUsingUTR>({
    //  amount: 0,
    status: "",
    utr: "",
    date: "",
  });

  const [searching, setSearching] = useState<boolean>(false);
  const [paymentDetails, setPaymentDetails] = useState<FetchedPayment>();

  const handleFetchPayment = async () => {
    setSearching(true);
    try {
      if (searchFilter?.utr?.length < 12 || !searchFilter.date) {
        toast.error("Please enter a valid UTR number/Date");
        return;
      }

      const response = await fetchPaymentByUTRAndDate(searchFilter);
      console.log(response);
      setPaymentDetails({
        amount: response.data?.amount / 100,
        id: response.data?.id,
        firstname: response.data?.notes?.firstname,
        rollNo: response.data?.notes?.rollNo,
        generatedBy: response.data?.notes?.generatedBy,
        generatedFor: response.data?.notes?.generatedFor,
        productinfo: response.data?.notes?.productinfo ?? "",
        status: response.data?.status ?? "",
        utr:
          response.data?.acquirer_data?.upi_transaction_id ??
          response.data?.acquirer_data?.bank_transaction_id ??
          response.data?.acquirer_data?.transaction_id ??
          response.data?.acquirer_data?.rrn ??
          "",
      });

      toast.success("Data fetched successfully");
    } catch (error: any) {
      toast.error(error?.response?.data?.message ?? "Something went wrong");
    } finally {
      setSearching(false);
    }
  };

  // console.log(paymentDetails);

  return (
    <div>
      <div>
        {/* filter section */}
        <div className="grid gap-4 lg:grid-cols-4 grid-cols-3">
          {/* roll number */}
          <div className="px-4 py-2 rounded-lg bg-gray-100">
            <div className="flex flex-row gap-2 my-2 items-center justify-start">
              <ContactRound size={20} />

              <Label className="font-semi-bold text-lg">
                {" "}
                Enter UTR Number
              </Label>
            </div>
            <Input
              type="text"
              value={searchFilter.utr}
              onChange={(e) =>
                setSearchFilter({
                  ...searchFilter,
                  utr: e.target.value,
                })
              }
              placeholder="UTR Number"
            />
          </div>

          {/* date */}

          <div className="px-4 py-2 rounded-lg bg-gray-100">
            <div className="flex flex-row gap-2 my-2 items-center justify-start">
              <CalendarRange size={20} /> <Label>Select Date</Label>
            </div>
            <Input
              type="date"
              value={searchFilter.date}
              onChange={(e) =>
                setSearchFilter({
                  ...searchFilter,
                  date: e.target.value,
                })
              }
              placeholder="Amount"
            />
          </div>
          <div className="px-4 py-2 rounded-lg bg-gray-100">
            <div className="flex flex-row gap-2 my-2 items-center justify-start">
              <CalendarRange size={20} /> <Label>Select Status</Label>
            </div>
            <Select
              value={searchFilter.status}
              onValueChange={(e) => {
                setSearchFilter({
                  ...searchFilter,
                  status: e,
                });
              }}
            >
              <SelectTrigger className="border-teal-200 focus:border-teal-500 focus:ring-teal-200">
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="captured">SUCCESS</SelectItem>
                <SelectItem value="authorized">INITIATED</SelectItem>
                <SelectItem value="failed">FAILED</SelectItem>
              </SelectContent>
            </Select>
            {/* </Select> */}
          </div>

          <div className="grid gap-4 lg:grid-cols-1 grid-cols-2">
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
                setSearchFilter({
                  date: "",
                  status: "",
                  utr: "",
                });

                setPaymentDetails(undefined);
              }}
              className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white"
            >
              Reset
            </Button>
          </div>
        </div>
      </div>
      {/* PAYMENT DATA */}
      {paymentDetails && (
        <Table className="my-4">
          <TableHeader>
            <TableRow>
              <TableHead>S.R.</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Payment ID</TableHead>
              <TableHead>UTR</TableHead>
              <TableHead>Product Info</TableHead>
              <TableHead>Generated By</TableHead>
              <TableHead>Generated For</TableHead>
              <TableHead>Roll No</TableHead>
              {/* <TableHead>QR Code ID</TableHead> */}
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell>{1}</TableCell>
              <TableCell>{paymentDetails?.amount / 100 || "-"}</TableCell>
              <TableCell>
                <span
                  className={`px-2 py-1 border-2 border-black rounded-full ${paymentDetails?.status === "captured" ? "bg-green-600 text-white font-bold" : paymentDetails?.status === "failed" ? "bg-red-600 text-white font-bold" : "bg-yellow-600 text-white font-bold"}`}
                >
                  {paymentDetails?.status}
                </span>
              </TableCell>
              <TableCell>{paymentDetails?.id}</TableCell>
              <TableCell>{paymentDetails?.utr}</TableCell>
              <TableCell>{paymentDetails?.productinfo}</TableCell>
              <TableCell>{paymentDetails?.generatedBy}</TableCell>
              <TableCell>{paymentDetails?.generatedFor}</TableCell>
              <TableCell>{paymentDetails?.rollNo}</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      )}
    </div>
  );
};

export default FetchPaymentByUTRAndDate;
