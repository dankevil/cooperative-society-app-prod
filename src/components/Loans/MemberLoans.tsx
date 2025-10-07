import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiClient } from "@/api";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { CalendarIcon, Download } from "lucide-react";

interface Loan {
  loan_number: string;
  loan_type: "EMI" | "Postpaid";
  principal_amount: number;
  outstanding_balance: number;
  monthly_emi?: number;
  interest_rate: number;
  term_months: number;
  disbursement_date: string;
  status: "active" | "completed" | "defaulted";
  next_due_date?: string;
  last_payment_date?: string;
  emi_schedule?: EMIScheduleItem[];
}

interface EMIScheduleItem {
  due_date: string;
  principal_amount: number;
  interest_amount: number;
  total_emi: number;
  status: "Paid" | "Pending" | "Overdue";
}

export const MemberLoans = () => {
  const { toast } = useToast();
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedLoan, setSelectedLoan] = useState<Loan | null>(null);

  const fetchMemberLoans = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiClient.getMemberLoans(); // Assuming this endpoint exists
      if (response.success) {
        setLoans(response.data.loans);
      } else {
        setError(response.message || "Failed to fetch loan details");
        toast({
          title: "Error",
          description: response.message || "Failed to fetch loan details",
          variant: "destructive",
        });
      }
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred");
      toast({
        title: "Error",
        description: err.message || "An unexpected error occurred",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMemberLoans();
  }, []);

  if (loading) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-bold text-muted-foreground">Loading Loan Details...</h2>
        <p className="text-muted-foreground mt-2">Please wait while we fetch your loan information.</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-bold text-destructive">Error Loading Loans</h2>
        <p className="text-destructive mt-2">{error}</p>
        <p className="text-muted-foreground mt-2">Please try again later or contact support.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">My Loans</h1>
          <p className="text-muted-foreground mt-1">
            View details of your active and past loans, including payment schedules.
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>My Loans Overview</CardTitle>
          <CardDescription>All your loan accounts at a glance.</CardDescription>
        </CardHeader>
        <CardContent>
          {loans.length === 0 ? (
            <p className="text-muted-foreground">You do not have any active or past loans with us.</p>
          ) : (
            <div className="rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Loan #</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Principal</TableHead>
                    <TableHead>Outstanding</TableHead>
                    <TableHead>Monthly EMI</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Next Due</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loans.map((loan) => (
                    <TableRow key={loan.loan_number}>
                      <TableCell className="font-medium">{loan.loan_number}</TableCell>
                      <TableCell>{loan.loan_type}</TableCell>
                      <TableCell>₹{loan.principal_amount.toLocaleString()}</TableCell>
                      <TableCell>₹{loan.outstanding_balance.toLocaleString()}</TableCell>
                      <TableCell>{loan.monthly_emi ? `₹${loan.monthly_emi.toLocaleString()}` : "N/A"}</TableCell>
                      <TableCell>
                        <Badge className={loan.status === "active" ? "bg-blue-500/10 text-blue-600" : loan.status === "completed" ? "bg-emerald-500/10 text-emerald-600" : "bg-rose-500/10 text-rose-600"}>
                          {loan.status}
                        </Badge>
                      </TableCell>
                      <TableCell>{loan.next_due_date ? format(new Date(loan.next_due_date), "PPP") : "N/A"}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="outline" size="sm" onClick={() => setSelectedLoan(loan)}>
                          View Schedule
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {selectedLoan && (
        <Card>
          <CardHeader>
            <CardTitle>EMI Schedule for Loan #{selectedLoan.loan_number}</CardTitle>
            <CardDescription>Detailed payment schedule for your EMI loan.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex justify-end mb-4">
              <Button variant="outline" className="gap-2" disabled>
                <Download className="h-4 w-4" /> Download Schedule
              </Button>
            </div>
            {selectedLoan.emi_schedule && selectedLoan.emi_schedule.length > 0 ? (
              <div className="rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Due Date</TableHead>
                      <TableHead>Principal</TableHead>
                      <TableHead>Interest</TableHead>
                      <TableHead>Total EMI</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {selectedLoan.emi_schedule.map((emi, index) => (
                      <TableRow key={index}>
                        <TableCell>{format(new Date(emi.due_date), "PPP")}</TableCell>
                        <TableCell>₹{emi.principal_amount.toLocaleString()}</TableCell>
                        <TableCell>₹{emi.interest_amount.toLocaleString()}</TableCell>
                        <TableCell>₹{emi.total_emi.toLocaleString()}</TableCell>
                        <TableCell>
                          <Badge className={emi.status === "Paid" ? "bg-emerald-500/10 text-emerald-600" : emi.status === "Overdue" ? "bg-rose-500/10 text-rose-600" : "bg-amber-500/10 text-amber-600"}>
                            {emi.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <p className="text-muted-foreground">No EMI schedule available for this loan.</p>
            )}
            <Button variant="outline" onClick={() => setSelectedLoan(null)} className="mt-4">Close Schedule</Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
