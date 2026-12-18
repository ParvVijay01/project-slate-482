import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  CreditCard,
  DollarSign,
  FileText,
  TrendingUp,
  Users,
} from "lucide-react";
import { Statistics } from "./types";

interface StatisticsCardsProps {
  statistics: Statistics;
  filterApplied: string;
}

export const StatisticsCards = ({
  statistics,
  filterApplied,
}: StatisticsCardsProps) => {
  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div>
      <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
        <FileText className="h-5 w-5" />
        Overview Statistics
        {filterApplied && (
          <span className="text-sm font-normal text-gray-500">
            ({filterApplied})
          </span>
        )}
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-2 border-blue-200 bg-blue-50/50">
          <CardHeader className="pb-3">
            <CardDescription className="flex items-center gap-1">
              <Users className="h-4 w-4" />
              Total Students
            </CardDescription>
            <CardTitle className="text-3xl text-blue-700">
              {statistics.totalStudents.toLocaleString()}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card className="border-2 border-green-200 bg-green-50/50">
          <CardHeader className="pb-3">
            <CardDescription className="flex items-center gap-1">
              <CreditCard className="h-4 w-4" />
              Total Submissions
            </CardDescription>
            <CardTitle className="text-3xl text-green-700">
              {statistics.totalSubmissions.toLocaleString()}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card className="border-2 border-purple-200 bg-purple-50/50">
          <CardHeader className="pb-3">
            <CardDescription className="flex items-center gap-1">
              <DollarSign className="h-4 w-4" />
              Total Amount Collected
            </CardDescription>
            <CardTitle className="text-3xl text-purple-700">
              {formatAmount(statistics.totalAmountCollected)}
            </CardTitle>
          </CardHeader>
        </Card>

        {/* <Card className="border-2 border-orange-200 bg-orange-50/50">
          <CardHeader className="pb-3">
            <CardDescription className="flex items-center gap-1">
              <TrendingUp className="h-4 w-4" />
              Avg. per Student
            </CardDescription>
            <CardTitle className="text-3xl text-orange-700">
              {formatAmount(
                statistics.totalAmountCollected / statistics.totalStudents
              )}
            </CardTitle>
          </CardHeader>
        </Card> */}
      </div>
    </div>
  );
};
