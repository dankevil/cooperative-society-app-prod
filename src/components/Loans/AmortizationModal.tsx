import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Printer, Calculator, Calendar, DollarSign } from "lucide-react";
import { apiClient } from "@/api";

interface AmortizationSchedule {
  installmentNumber: number;
  dueDate: string;
  principalAmount: number;
  interestAmount: number;
  totalAmount: number;
  remainingBalance: number;
}

interface LoanDetails {
  loanId: string;
  customerName: string;
  principal: number;
  interestRate: number;
  termMonths: number;
  disbursedDate: string;
  status: string;
}

interface AmortizationModalProps {
  isOpen: boolean;
  onClose: () => void;
  loanId: string;
}

export const AmortizationModal = ({ isOpen, onClose, loanId }: AmortizationModalProps) => {
  const [loanDetails, setLoanDetails] = useState<LoanDetails | null>(null);
  const [schedule, setSchedule] = useState<AmortizationSchedule[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen && loanId) {
      fetchAmortizationData();
    }
  }, [isOpen, loanId]);

  const fetchAmortizationData = async () => {
    try {
      setLoading(true);

      // Fetch loan details
      const loanResponse = await apiClient.getEmiLoans({ loanId });
      if (loanResponse.success && loanResponse.data?.data?.length > 0) {
        const loan = loanResponse.data.data[0];
        setLoanDetails({
          loanId: loan.loanId,
          customerName: loan.customerName,
          principal: loan.principal,
          interestRate: loan.interestRate,
          termMonths: loan.termMonths,
          disbursedDate: loan.disbursedDate,
          status: loan.status
        });

        // Generate amortization schedule
        generateAmortizationSchedule(loan);
      }
    } catch (error) {
      console.error("Error fetching amortization data:", error);
      toast({
        title: "Error",
        description: "Failed to load amortization schedule",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const generateAmortizationSchedule = (loan: any) => {
    const monthlyRate = loan.interestRate / 100 / 12;
    const emi = loan.principal * monthlyRate * Math.pow(1 + monthlyRate, loan.termMonths) /
                (Math.pow(1 + monthlyRate, loan.termMonths) - 1);

    let balance = loan.principal;
    const scheduleData: AmortizationSchedule[] = [];

    for (let i = 1; i <= loan.termMonths; i++) {
      const interest = balance * monthlyRate;
      const principal = emi - interest;
      balance -= principal;

      const dueDate = new Date(loan.disbursedDate);
      dueDate.setMonth(dueDate.getMonth() + i);

      scheduleData.push({
        installmentNumber: i,
        dueDate: dueDate.toISOString(),
        principalAmount: principal,
        interestAmount: interest,
        totalAmount: emi,
        remainingBalance: Math.max(0, balance)
      });
    }

    setSchedule(scheduleData);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calculator className="h-5 w-5" />
            Amortization Schedule
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {loading ? (
            <Card>
              <CardContent className="p-8 text-center">
                <p>Loading amortization schedule...</p>
              </CardContent>
            </Card>
          ) : loanDetails && schedule.length > 0 ? (
            <>
              {/* Loan Summary */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Loan Summary</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Loan ID</p>
                      <p className="font-medium">{loanDetails.loanId}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Customer</p>
                      <p className="font-medium">{loanDetails.customerName}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Principal</p>
                      <p className="font-medium">₹{loanDetails.principal.toLocaleString('en-IN')}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Term</p>
                      <p className="font-medium">{loanDetails.termMonths} months</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Interest Rate</p>
                      <p className="font-medium">{loanDetails.interestRate}% p.a.</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Monthly EMI</p>
                      <p className="font-medium">₹{schedule[0]?.totalAmount.toLocaleString('en-IN')}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Disbursed</p>
                      <p className="font-medium">
                        {new Date(loanDetails.disbursedDate).toLocaleDateString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Status</p>
                      <Badge variant={loanDetails.status === 'Active' ? 'default' : 'secondary'}>
                        {loanDetails.status}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Amortization Schedule Table */}
              <Card>
                <CardHeader>
                  <CardTitle>Payment Schedule</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-border">
                          <th className="text-left py-3 px-4 font-medium text-muted-foreground">Month</th>
                          <th className="text-left py-3 px-4 font-medium text-muted-foreground">Due Date</th>
                          <th className="text-right py-3 px-4 font-medium text-muted-foreground">EMI</th>
                          <th className="text-right py-3 px-4 font-medium text-muted-foreground">Principal</th>
                          <th className="text-right py-3 px-4 font-medium text-muted-foreground">Interest</th>
                          <th className="text-right py-3 px-4 font-medium text-muted-foreground">Balance</th>
                        </tr>
                      </thead>
                      <tbody>
                        {schedule.map((item) => (
                          <tr key={item.installmentNumber} className="border-b border-border hover:bg-muted/50">
                            <td className="py-4 px-4 font-medium">{item.installmentNumber}</td>
                            <td className="py-4 px-4">
                              {new Date(item.dueDate).toLocaleDateString()}
                            </td>
                            <td className="py-4 px-4 text-right font-semibold">
                              ₹{item.totalAmount.toLocaleString('en-IN')}
                            </td>
                            <td className="py-4 px-4 text-right text-success">
                              ₹{item.principalAmount.toLocaleString('en-IN')}
                            </td>
                            <td className="py-4 px-4 text-right text-danger">
                              ₹{item.interestAmount.toLocaleString('en-IN')}
                            </td>
                            <td className="py-4 px-4 text-right">
                              ₹{item.remainingBalance.toLocaleString('en-IN')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>

              <div className="flex justify-end gap-3">
                <Button variant="outline" onClick={onClose}>
                  Close
                </Button>
                <Button onClick={handlePrint} className="gap-2">
                  <Printer className="h-4 w-4" />
                  Print Schedule
                </Button>
              </div>
            </>
          ) : (
            <Card>
              <CardContent className="p-8 text-center">
                <p className="text-muted-foreground">No amortization data available</p>
              </CardContent>
            </Card>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

