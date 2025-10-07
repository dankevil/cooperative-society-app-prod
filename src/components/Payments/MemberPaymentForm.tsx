import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CalendarIcon, Upload, ArrowRightCircle } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { apiClient } from "@/api";

interface PaymentData {
  member_id: string;
  account_number: string;
  amount: number;
  payment_method: string;
  transaction_date: Date | undefined;
  reference_number: string;
  description: string;
  proof_image_url?: string; // For future implementation, currently not used
}

export const MemberPaymentForm = () => {
  const { toast } = useToast();
  const [paymentData, setPaymentData] = useState<PaymentData>({
    member_id: "", // This would typically be pre-filled from auth context
    account_number: "",
    amount: 0,
    payment_method: "Cash",
    transaction_date: undefined,
    reference_number: "",
    description: "",
  });
  const [loading, setLoading] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { id, value } = e.target;
    setPaymentData((prev) => ({ ...prev, [id]: value }));
  };

  const handleSelectChange = (id: keyof PaymentData, value: string) => {
    setPaymentData((prev) => ({ ...prev, [id]: value }));
  };

  const handleDateSelect = (date: Date | undefined) => {
    setPaymentData((prev) => ({ ...prev, transaction_date: date }));
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (!file.type.startsWith('image/') && !file.type === 'application/pdf') {
        toast({
          title: "Invalid File",
          description: "Only images and PDFs are allowed.",
          variant: "destructive",
        });
        return;
      }
      if (file.size > 5 * 1024 * 1024) { // 5MB
        toast({
          title: "File Too Large",
          description: "File size must be less than 5MB.",
          variant: "destructive",
        });
        return;
      }

      setImageFile(file);
      setLoading(true);
      try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('type', 'proof');
        formData.append('entityType', 'payment_submission');
        formData.append('entityId', paymentData.member_id || 'temp'); // Use member_id or temp
        formData.append('description', 'Payment proof');

        const uploadRes = await apiClient.uploadFile(formData);
        if (uploadRes.success) {
          setPaymentData(prev => ({ ...prev, proof_image_url: uploadRes.data.url }));
          toast({
            title: "Upload Success",
            description: "Payment proof uploaded successfully.",
          });
        } else {
          throw new Error(uploadRes.error);
        }
      } catch (error) {
        toast({
          title: "Upload Failed",
          description: "Failed to upload payment proof.",
          variant: "destructive",
        });
        setImageFile(null);
      } finally {
        setLoading(false);
      }
    }
  };

  const validateForm = () => {
    if (!paymentData.member_id || !paymentData.account_number || !paymentData.amount || paymentData.amount <= 0 || !paymentData.payment_method || !paymentData.transaction_date || !paymentData.reference_number) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields and ensure amount is positive.",
        variant: "destructive",
      });
      return false;
    }
    return true;
  };

  const handleSubmitPayment = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      // In a real scenario, you'd upload the image first and get its URL
      // For now, `proof_image_url` is optional and not used in `recordManualPayment` backend call

      const response = await apiClient.recordManualPayment({
        member_id: paymentData.member_id,
        account_number: paymentData.account_number,
        amount: parseFloat(paymentData.amount.toString()),
        payment_method: paymentData.payment_method,
        transaction_date: format(paymentData.transaction_date!, "yyyy-MM-dd"),
        reference_number: paymentData.reference_number,
        description: paymentData.description,
        proof_image_url: paymentData.proof_image_url || undefined, // Include proof_image_url if available
      });

      if (response.success) {
        toast({
          title: "Payment Submitted",
          description: "Your manual payment has been recorded for verification.",
          variant: "success",
        });
        // Reset form
        setPaymentData({
          member_id: "",
          account_number: "",
          amount: 0,
          payment_method: "Cash",
          transaction_date: undefined,
          reference_number: "",
          description: "",
        });
        setImageFile(null);
      } else {
        toast({
          title: "Error",
          description: response.message || "Failed to record payment",
          variant: "destructive",
        });
      }
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message || "An unexpected error occurred while submitting payment.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Make a Payment</h1>
          <p className="text-muted-foreground mt-1">
            Submit details of your manual payments for verification and record keeping.
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Payment Submission Form</CardTitle>
          <CardDescription>Fill out the form below to record your payment.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <Label htmlFor="member_id">Your Member ID</Label>
                <Input
                  id="member_id"
                  placeholder="e.g., MEM-1012"
                  value={paymentData.member_id}
                  onChange={handleInputChange}
                />
              </div>
              <div>
                <Label htmlFor="account_number">Account Number (RD/Loan)</Label>
                <Input
                  id="account_number"
                  placeholder="e.g., RD/2023/001, LN/EMI/2023/001"
                  value={paymentData.account_number}
                  onChange={handleInputChange}
                />
              </div>
              <div>
                <Label htmlFor="amount">Amount Paid</Label>
                <Input
                  id="amount"
                  type="number"
                  placeholder="e.g., 5000"
                  value={paymentData.amount === 0 ? "" : paymentData.amount}
                  onChange={handleInputChange}
                />
              </div>
              <div>
                <Label htmlFor="payment_method">Payment Method</Label>
                <Select value={paymentData.payment_method} onValueChange={(value) => handleSelectChange("payment_method", value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select payment method" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Cash">Cash</SelectItem>
                    <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                    <SelectItem value="UPI">UPI</SelectItem>
                    <SelectItem value="Cheque">Cheque</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <Label htmlFor="transaction_date">Date of Transaction</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant={"outline"}
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !paymentData.transaction_date && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {paymentData.transaction_date ? format(paymentData.transaction_date, "PPP") : <span className="text-muted-foreground">Pick a date</span>}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={paymentData.transaction_date}
                      onSelect={handleDateSelect}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>
              <div>
                <Label htmlFor="reference_number">Transaction Reference Number</Label>
                <Input
                  id="reference_number"
                  placeholder="e.g., UTR, Cheque No., Receipt No."
                  value={paymentData.reference_number}
                  onChange={handleInputChange}
                />
              </div>
              <div>
                <Label htmlFor="description">Description (Optional)</Label>
                <Textarea
                  id="description"
                  placeholder="Any additional notes about this payment"
                  value={paymentData.description}
                  onChange={handleInputChange}
                  rows={3}
                />
              </div>
              {/* Future: File upload for proof */}
              <div>
                <Label htmlFor="payment_proof">Payment Proof (Optional)</Label>
                <Input
                  id="payment_proof"
                  type="file"
                  onChange={handleFileChange}
                  accept="image/*,application/pdf"
                />
                {imageFile && <p className="text-sm text-muted-foreground mt-1">Selected: {imageFile.name} ({(imageFile.size / 1024).toFixed(1)} KB)</p>}
                {paymentData.proof_image_url && <p className="text-sm text-success mt-1">Uploaded: Ready</p>}
              </div>
            </div>
          </div>
          <div className="flex justify-end mt-6">
            <Button onClick={handleSubmitPayment} disabled={loading} className="gap-2">
              {loading ? (
                <span className="flex items-center"><ArrowRightCircle className="mr-2 h-4 w-4 animate-spin" /> Submitting...</span>
              ) : (
                "Submit Payment"
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
