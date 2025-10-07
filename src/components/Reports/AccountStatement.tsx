import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { CalendarIcon, Download, Printer, Search, ArrowDownUp } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { apiClient } from "@/api";

interface MemberSummary {
    id: string;
    customer_name: string;
    account_number: string;
    rd_balance: number;
    monthly_installment: number;
    total_deposited: number;
  }
  
  interface Transaction {
    transaction_number: string;
    reference_type: string;
    transaction_type: "CREDIT" | "DEBIT";
    amount: number;
    description: string;
    payment_method: string;
    transaction_date: string;
    status: string;
  }
  
  interface Loan {
    loan_type: "EMI" | "Postpaid";
    loan_number: string;
    principal_amount: number;
    outstanding_balance: number;
    monthly_emi: number;
    status: string;
  }
  
  interface StatementSummary {
    total_credits: number;
    total_debits: number;
    net_balance: number;
    loan_outstanding: number;
  }
  
  interface AccountStatementData {
    member: MemberSummary;
    transactions: Transaction[];
    loans: Loan[];
    summary: StatementSummary;
  }
  
  const transactionTypeBadge = (type: "CREDIT" | "DEBIT") => {
    if (type === "CREDIT") {
      return <Badge className="bg-emerald-500/10 text-emerald-600">Credit</Badge>;
    } else {
      return <Badge variant="destructive">Debit</Badge>;
    }
  };

const AccountStatement = () => {
    const { toast } = useToast();
  const [statementData, setStatementData] = useState<AccountStatementData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [memberId, setMemberId] = useState("");
  const [startDate, setStartDate] = useState<Date | undefined>(undefined);
  const [endDate, setEndDate] = useState<Date | undefined>(undefined);

  const fetchAccountStatement = async () => {
    if (!memberId) {
      toast({
        title: "Info",
        description: "Please enter a Member ID to generate statement.",
        variant: "default",
      });
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await apiClient.getMemberStatement(
        memberId,
        startDate ? format(startDate, "yyyy-MM-dd") : undefined,
        endDate ? format(endDate, "yyyy-MM-dd") : undefined
      );
      if (response.success) {
        setStatementData(response.data);
      } else {
        setError(response.message || "Failed to fetch account statement");
        toast({
          title: "Error",
          description: response.message || "Failed to fetch account statement",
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

  const handlePrint = () => {
    if (!statementData) {
      toast({
        title: "Info",
        description: "Generate a statement first before printing.",
        variant: "default",
      });
      return;
    }
    window.print();
  };

  const handleExport = () => {
    if (!statementData) {
      toast({
        title: "Info",
        description: "Generate a statement first before exporting.",
        variant: "default",
      });
      return;
    }
    toast({
      title: "Exporting Statement",
      description: "Account statement is being prepared for download.",
    });
    console.log("Exporting account statement:", statementData);

    const memberDetailsHeaders = ["Member Name", "Account Number", "RD Balance", "Monthly RD Installment", "Total Deposited"];
    const memberDetailsRow = [
      statementData.member.customer_name,
      statementData.member.account_number,
      statementData.member.rd_balance,
      statementData.member.monthly_installment,
      statementData.member.total_deposited,
    ].map(item => `"${item}"`).join(",");

    const transactionHeaders = ["Date", "Type", "Reference", "Description", "Method", "Amount"];
    const transactionRows = statementData.transactions.map(tx => [
      format(new Date(tx.transaction_date), "yyyy-MM-dd"),
      tx.transaction_type,
      tx.reference_type,
      tx.description,
      tx.payment_method,
      tx.amount,
    ].map(item => `"${item}"`).join(","));

    const loanHeaders = ["Loan Type", "Loan Number", "Principal Amount", "Outstanding Balance", "Monthly EMI", "Status"];
    const loanRows = statementData.loans.map(loan => [
      loan.loan_type,
      loan.loan_number,
      loan.principal_amount,
      loan.outstanding_balance,
      loan.monthly_emi || "N/A",
      loan.status,
    ].map(item => `"${item}"`).join(","));

    const summaryHeaders = ["Total Credits", "Total Debits", "Net Balance", "Total Loan Outstanding"];
    const summaryRow = [
      statementData.summary.total_credits,
      statementData.summary.total_debits,
      statementData.summary.net_balance,
      statementData.summary.loan_outstanding,
    ].map(item => `"${item}"`).join(",");

    const csvContent = [
      "Member Details",
      memberDetailsHeaders.join(","),
      memberDetailsRow,
      "\nTransaction History",
      transactionHeaders.join(","),
      ...transactionRows,
      "\nLoan Details",
      loanHeaders.join(","),
      ...loanRows,
      "\nStatement Summary",
      summaryHeaders.join(","),
      summaryRow,
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.setAttribute("download", `account_statement_${statementData.member.account_number}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();

    toast({
      title: "Export Successful",
      description: "Account statement exported as CSV.",
      variant: "default",
    });
  };
  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Account Statement</h1>
          <p className="text-muted-foreground mt-1">
            Generate detailed financial statements for individual members.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" className="gap-2" onClick={handleExport} disabled={!statementData}>
            <Download className="h-4 w-4" />
            Export
          </Button>
          <Button variant="outline" className="gap-2" onClick={handlePrint} disabled={!statementData}>
            <Printer className="h-4 w-4" />
            Print
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Statement Generator</CardTitle>
          <CardDescription>Enter member details and date range to generate a statement.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between mb-6">
            <div className="flex-1">
              <label htmlFor="memberId" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">Member ID/Account Number</label>
              <Input
                id="memberId"
                placeholder="e.g., MEM-1012 or RD/2023/1001"
                value={memberId}
                onChange={(e) => setMemberId(e.target.value)}
                className="mt-2"
              />
            </div>
            <div className="flex-grow-0">
              <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 block mb-2">Date Range</label>
              <div className="flex gap-2">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant={"outline"}
                      className={cn(
                        "w-[200px] justify-start text-left font-normal",
                        !startDate && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {startDate ? format(startDate, "PPP") : <span className="text-muted-foreground">Start Date</span>}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={startDate}
                      onSelect={setStartDate}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant={"outline"}
                      className={cn(
                        "w-[200px] justify-start text-left font-normal",
                        !endDate && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {endDate ? format(endDate, "PPP") : <span className="text-muted-foreground">End Date</span>}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={endDate}
                      onSelect={setEndDate}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </div>
            <Button onClick={fetchAccountStatement} disabled={loading || !memberId} className="lg:self-end">
              {loading ? (
                <span className="flex items-center"><ArrowDownUp className="mr-2 h-4 w-4 animate-spin" /> Generating...</span>
              ) : (
                "Generate Statement"
              )}
            </Button>
          </div>

          {statementData && (
            <div className="space-y-6 mt-8">
              <h3 className="text-xl font-semibold">Member Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <Card>
                  <CardContent className="p-4">
                    <p className="text-sm text-muted-foreground">Name</p>
                    <p className="font-medium">{statementData.member.customer_name}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <p className="text-sm text-muted-foreground">Account Number</p>
                    <p className="font-medium">{statementData.member.account_number}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <p className="text-sm text-muted-foreground">RD Balance</p>
                    <p className="font-medium">₹{statementData.member.rd_balance.toLocaleString()}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <p className="text-sm text-muted-foreground">Monthly RD Installment</p>
                    <p className="font-medium">₹{statementData.member.monthly_installment.toLocaleString()}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <p className="text-sm text-muted-foreground">Total Deposited</p>
                    <p className="font-medium">₹{statementData.member.total_deposited.toLocaleString()}</p>
                  </CardContent>
                </Card>
              </div>

              <h3 className="text-xl font-semibold mt-8">Transaction History</h3>
              <div className="rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Reference</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Method</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {statementData.transactions.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-4 text-muted-foreground">No transactions in this period.</TableCell>
                      </TableRow>
                    ) : (
                      statementData.transactions.map((tx) => (
                        <TableRow key={tx.transaction_number}>
                          <TableCell>{format(new Date(tx.transaction_date), "PPP")}</TableCell>
                          <TableCell>{transactionTypeBadge(tx.transaction_type)}</TableCell>
                          <TableCell>{tx.reference_type}</TableCell>
                          <TableCell>{tx.description}</TableCell>
                          <TableCell>{tx.payment_method}</TableCell>
                          <TableCell className="text-right">₹{tx.amount.toLocaleString()}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>

              <h3 className="text-xl font-semibold mt-8">Loan Details</h3>
              <div className="rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Loan Type</TableHead>
                      <TableHead>Loan Number</TableHead>
                      <TableHead>Principal</TableHead>
                      <TableHead>Outstanding</TableHead>
                      <TableHead>Monthly EMI</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {statementData.loans.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-4 text-muted-foreground">No active loans.</TableCell>
                      </TableRow>
                    ) : (
                      statementData.loans.map((loan) => (
                        <TableRow key={loan.loan_number}>
                          <TableCell>{loan.loan_type}</TableCell>
                          <TableCell>{loan.loan_number}</TableCell>
                          <TableCell>₹{loan.principal_amount.toLocaleString()}</TableCell>
                          <TableCell>₹{loan.outstanding_balance.toLocaleString()}</TableCell>
                          <TableCell>₹{loan.monthly_emi.toLocaleString()}</TableCell>
                          <TableCell><Badge variant="outline">{loan.status}</Badge></TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>

              <h3 className="text-xl font-semibold mt-8">Statement Summary</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card>
                  <CardContent className="p-4">
                    <p className="text-sm text-muted-foreground">Total Credits</p>
                    <p className="font-medium text-emerald-600">₹{statementData.summary.total_credits.toLocaleString()}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <p className="text-sm text-muted-foreground">Total Debits</p>
                    <p className="font-medium text-rose-600">₹{statementData.summary.total_debits.toLocaleString()}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <p className="text-sm text-muted-foreground">Net Balance</p>
                    <p className="font-medium">₹{statementData.summary.net_balance.toLocaleString()}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <p className="text-sm text-muted-foreground">Total Loan Outstanding</p>
                    <p className="font-medium">₹{statementData.summary.loan_outstanding.toLocaleString()}</p>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AccountStatement;
