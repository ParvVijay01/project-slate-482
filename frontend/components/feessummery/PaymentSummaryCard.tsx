import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Statistics } from "./types";

interface PaymentSummaryCardProps {
  statistics: Statistics;
}

export const PaymentSummaryCard = ({ statistics }: PaymentSummaryCardProps) => {
  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <Card className="border-2 border-primary">
      <CardHeader>
        <CardTitle>Payment Summary</CardTitle>
        <CardDescription>Overview of payment distribution</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <h4 className="font-semibold mb-3 text-muted-foreground">
              Submission Metrics
            </h4>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm">Submissions per Student:</span>
                <span className="font-semibold">
                  {(
                    statistics.totalSubmissions / statistics.totalStudents
                  ).toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">Payment Methods:</span>
                <span className="font-semibold">
                  {statistics.paymentModes.length}
                </span>
              </div>
            </div>
          </div>
          <div>
            <h4 className="font-semibold mb-3 text-muted-foreground">
              Average Amounts
            </h4>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm">Per Submission:</span>
                <span className="font-semibold text-green-600">
                  {formatAmount(
                    statistics.totalAmountCollected /
                      statistics.totalSubmissions
                  )}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">Per Student:</span>
                <span className="font-semibold text-blue-600">
                  {formatAmount(
                    statistics.totalAmountCollected / statistics.totalStudents
                  )}
                </span>
              </div>
            </div>
          </div>
          <div>
            <h4 className="font-semibold mb-3 text-muted-foreground">
              Collection Status
            </h4>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm">Total Collected:</span>
                <span className="font-semibold text-purple-600 text-lg">
                  {formatAmount(statistics.totalAmountCollected)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
