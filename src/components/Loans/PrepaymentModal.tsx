import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Calculator, DollarSign, CreditCard, TrendingDown, AlertTriangle } from "lucide-react";
import { apiClient } from "@/api";

interface PrepaymentDetails {
  loanId: string;
  customerName: string;
  principal: number;
  remainingBalance: number;
  interestRate: number;
  termMonths: number;
  monthlyEMI: number;
  totalAmount: number;
  disbursedDate: string;
}

interface PrepaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  loanId: string;
  onSuccess?: () => void;
}

export const PrepaymentModal = ({ isOpen, onClose, loanId, onSuccess }: PrepaymentModalProps) => {
  const [loanDetails, setLoanDetails] = useState<PrepaymentDetails | null>(null);
  const [paymentMode, setPaymentMode] = useState("Cash");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen && loanId) {
      fetchLoanDetails();
    }
  }, [isOpen, loanId]);

  const fetchLoanDetails = async () => {
    try {
      setLoading(true);

      // Fetch loan details
      const response = await apiClient.getEmiLoans({ loanId });
      if (response.success && response.data?.data?.length > 0) {
        const loan = response.data.data[0];
        setLoanDetails({
          loanId: loan.loanId,
          customerName: loan.customerName,
          principal: loan.principal,
          remainingBalance: loan.remainingBalance,
          interestRate: loan.interestRate,
          termMonths: loan.termMonths,
          monthlyEMI: loan.monthlyEMI,
          totalAmount: loan.totalAmount,
          disbursedDate: loan.disbursedDate
        });
      }
    } catch (error) {
      console.error("Error fetching loan details:", error);
      toast({
        title: "Error",
        description: "Failed to load loan details",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const calculatePrepaymentAmount = () => {
    if (!loanDetails) return { principal: 0, interest: 0, total: 0 };

    const remainingBalance = loanDetails.remainingBalance;
    const monthlyRate = loanDetails.interestRate / 100 / 12;

    // Calculate interest for current month
    const currentMonthInterest = remainingBalance * monthlyRate;

    return {
      principal: remainingBalance,
      interest: currentMonthInterest,
      total: remainingBalance + currentMonthInterest
    };
  };

  const handleSubmitPrepayment = async () => {
    if (!loanDetails) return;

    const prepaymentAmount = calculatePrepaymentAmount();

    try {
      setLoading(true);

      const prepaymentData = {
        loanId: loanDetails.loanId,
        amount: prepaymentAmount.total,
        paymentMode: paymentMode,
        principalPaid: prepaymentAmount.principal,
        interestPaid: prepaymentAmount.interest
      };

      // Call API to process prepayment
      const response = await apiClient.makeEmiPayment(loanDetails.loanId, prepaymentData);

      if (response.success) {
        toast({
          title: "Prepayment Successful",
          description: `Loan ${loanDetails.loanId} has been successfully prepaid and closed`,
        });

        onSuccess?.();
        onClose();
      } else {
        throw new Error(response.error || "Failed to process prepayment");
      }
    } catch (error) {
      console.error("Error processing prepayment:", error);
      toast({
        title: "Prepayment Failed",
        description: "Failed to process the prepayment. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const prepaymentAmount = calculatePrepaymentAmount();

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calculator className="h-5 w-5" />
            Prepay & Close EMI Loan
          </DialogTitle>
          <DialogDescription>
            Close the loan by paying the remaining balance plus current month interest
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {loading ? (
            <Card>
              <CardContent className="p-8 text-center">
                <p>Loading loan details...</p>
              </CardContent>
            </Card>
          ) : loanDetails ? (
            <>
              {/* Loan Details */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Loan Details</CardTitle>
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
                      <p className="font-medium">₹{loanDetails.monthlyEMI.toLocaleString('en-IN')}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Disbursed</p>
                      <p className="font-medium">
                        {new Date(loanDetails.disbursedDate).toLocaleDateString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Remaining Balance</p>
                      <p className="font-medium text-warning">
                        ₹{loanDetails.remainingBalance.toLocaleString('en-IN')}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Prepayment Calculation */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calculator className="h-5 w-5" />
                    Prepayment Calculation
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                      <span className="text-sm font-medium">Remaining Principal:</span>
                      <span className="font-semibold">₹{prepaymentAmount.principal.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                      <span className="text-sm font-medium">Current Month Interest:</span>
                      <span className="font-semibold">₹{prepaymentAmount.interest.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-primary/10 border border-primary/20 rounded-lg">
                      <span className="text-sm font-medium">Total Amount:</span>
                      <span className="text-2xl font-bold text-primary">
                        ₹{prepaymentAmount.total.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>

                  {/* Payment Mode Selection */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Payment Mode</label>
                    <Select value={paymentMode} onValueChange={setPaymentMode}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Cash">
                          <div className="flex items-center gap-2">
                            <CreditCard className="h-4 w-4" />
                            Cash
                          </div>
                        </SelectItem>
                        <SelectItem value="Bank Transfer">
                          <div className="flex items-center gap-2">
                            <CreditCard className="h-4 w-4" />
                            Bank Transfer
                          </div>
                        </SelectItem>
                        <SelectItem value="UPI">
                          <div className="flex items-center gap-2">
                            <CreditCard className="h-4 w-4" />
                            UPI
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Warning */}
                  <div className="bg-warning/10 border border-warning/20 rounded-lg p-4">
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="h-5 w-5 text-warning mt-0.5" />
                      <div>
                        <p className="font-medium text-warning mb-1">Prepayment Notice</p>
                        <p className="text-sm text-muted-foreground">
                          This will close the loan permanently. The customer will receive a No Objection Certificate (NOC) after successful prepayment.
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Actions */}
              <div className="flex justify-end gap-3 pt-4 border-t">
                <Button variant="outline" onClick={onClose}>
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  onClick={handleSubmitPrepayment}
                  disabled={loading}
                  className="gap-2"
                >
                  {loading ? (
                    <>Processing...</>
                  ) : (
                    <>
                      <TrendingDown className="h-4 w-4" />
                      Confirm Prepayment & Close Loan
                    </>
                  )}
                </Button>
              </div>
            </>
          ) : (
            <Card>
              <CardContent className="p-8 text-center">
                <p className="text-muted-foreground">No loan details available</p>
              </CardContent>
            </Card>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

