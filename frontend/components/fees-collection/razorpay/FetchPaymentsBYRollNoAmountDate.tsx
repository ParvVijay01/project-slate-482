import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { fetchPaymentsRollAmountAndDate } from "@/server/payments";
import { FetchedPayment, FetchUsingRollNoAmountDates } from "@/types/payment";
import { CalendarRange, ContactRound } from "lucide-react";
import React, { useState } from "react";
import toast from "react-hot-toast";

const FetchPaymentsBYRollNoAmountDate = () => {
  const [searchFilter, setSearchFilter] = useState<FetchUsingRollNoAmountDates>(
    {
      amount: 0,
      rollNumber: 0,
      startDate: "",
      endDate: "",
      status: "",
    },
  );

  const handleFetchPayment = async () => {
    setSearching(true);
    try {
      if (!searchFilter?.startDate || !searchFilter.endDate) {
        toast.error("Please enter a valid Dates");
        return;
      }

      if (!searchFilter.amount || !searchFilter.rollNumber) {
        toast.error("Please enter a valid amount and roll number");
        return;
      }

      if (!searchFilter.status) {
        toast.error("Please enter a valid status");
        return;
      }

      const response = await fetchPaymentsRollAmountAndDate(searchFilter);
      console.log(response);
      setPaymentDetails([
        ...response.data.map((item: any) => ({
          amount: item?.amount / 100,
          id: item?.id,
          firstname: item?.notes?.firstname,
          rollNo: item?.notes?.rollNo,
          generatedBy: item?.notes?.generatedBy,
          generatedFor: item?.notes?.generatedFor,
          productinfo: item?.notes?.productinfo ?? "",
          status: item?.status ?? "",
          utr:
            item?.acquirer_data?.upi_transaction_id ??
            item?.acquirer_data?.bank_transaction_id ??
            item?.acquirer_data?.transaction_id ??
            item?.acquirer_data?.rrn ??
            "",
        })),
      ]);

      toast.success("Data fetched successfully");
    } catch (error: any) {
      toast.error(error?.response?.data?.message ?? "Something went wrong");
    } finally {
      setSearching(false);
    }
  };

  const [searching, setSearching] = useState<boolean>(false);
  const [paymentDetails, setPaymentDetails] = useState<FetchedPayment[]>();
  return (
    <div>
      <div className="grid gap-4 lg:grid-cols-3 grid-cols-3">
        {/* amount number */}
        <div className="px-4 py-2 rounded-lg bg-gray-100">
          <div className="flex flex-row gap-2 my-2 items-center justify-start">
            <ContactRound size={20} />

            <Label className="font-semi-bold text-lg"> Enter Amount</Label>
          </div>
          <Input
            type="number"
            value={searchFilter.amount}
            onChange={(e) =>
              setSearchFilter({
                ...searchFilter,
                amount: e.target.valueAsNumber,
              })
            }
            placeholder="Amount"
          />
        </div>
        {/* roll number */}
        <div className="px-4 py-2 rounded-lg bg-gray-100">
          <div className="flex flex-row gap-2 my-2 items-center justify-start">
            <ContactRound size={20} />

            <Label className="font-semi-bold text-lg"> Enter Roll Number</Label>
          </div>
          <Input
            type="number"
            value={searchFilter.rollNumber}
            onChange={(e) =>
              setSearchFilter({
                ...searchFilter,
                rollNumber: e.target.valueAsNumber,
              })
            }
            placeholder="Roll Number"
          />
        </div>

        {/* start date */}

        <div className="px-4 py-2 rounded-lg bg-gray-100">
          <div className="flex flex-row gap-2 my-2 items-center justify-start">
            <CalendarRange size={20} /> <Label>Select Start Date</Label>
          </div>
          <Input
            type="date"
            value={searchFilter.startDate}
            onChange={(e) =>
              setSearchFilter({
                ...searchFilter,
                startDate: e.target.value,
              })
            }
            placeholder="Amount"
          />
        </div>

        {/* end date */}

        <div className="px-4 py-2 rounded-lg bg-gray-100">
          <div className="flex flex-row gap-2 my-2 items-center justify-start">
            <CalendarRange size={20} /> <Label>Select End Date</Label>
          </div>
          <Input
            type="date"
            value={searchFilter.endDate}
            onChange={(e) =>
              setSearchFilter({
                ...searchFilter,
                endDate: e.target.value,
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
                amount: 0,
                rollNumber: 0,
                startDate: "",
                endDate: "",
                status: "",
              });

              setPaymentDetails(undefined);
            }}
            className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white"
          >
            Reset
          </Button>
        </div>
      </div>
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
            {Array.isArray(paymentDetails) &&
              paymentDetails?.length > 0 &&
              paymentDetails.map((item, index) => (
                <TableRow key={item.id}>
                  <TableCell>{index + 1}</TableCell>
                  <TableCell>{item?.amount ?? 0}</TableCell>
                  <TableCell>
                    {" "}
                    <span
                      className={`px-2 py-1 border-2 border-black rounded-full ${item?.status === "captured" ? "bg-green-600 text-white font-bold" : item?.status === "failed" ? "bg-red-600 text-white font-bold" : "bg-yellow-600 text-white font-bold"}`}
                    >
                      {item?.status}
                    </span>
                  </TableCell>
                  <TableCell>{item?.id ?? "-"}</TableCell>
                  <TableCell>{item?.utr ?? "-"}</TableCell>
                  <TableCell>{item?.productinfo ?? "-"}</TableCell>
                  <TableCell>{item?.generatedBy ?? "-"}</TableCell>
                  <TableCell>{item?.generatedFor ?? "-"}</TableCell>
                  <TableCell>{item?.rollNo ?? "-"}</TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
};

export default FetchPaymentsBYRollNoAmountDate;
