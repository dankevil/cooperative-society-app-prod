import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Printer, Download, User, Phone, MapPin, CreditCard, Calendar, XCircle } from "lucide-react";
import { apiClient } from "@/api";
import { VoidTransactionModal } from "@/components/Transactions/VoidTransactionModal";

interface AccountDetails {
  id: string;
  accountNumber: string;
  customerName: string;
  phone: string;
  address: string;
  aadhar?: string;
  pan?: string;
  nominee: string;
  nomineeRelation?: string;
  openedDate: string;
  status: string;
  balance: number;
  monthlyInstallment: number;
  photo?: string;
  email?: string;
}

interface Transaction {
  id: string;
  date: string;
  description: string;
  type: string;
  amount: number;
  status: string;
}

export const AccountStatement = () => {
  const [selectedAccount, setSelectedAccount] = useState<string>("");
  const [accountDetails, setAccountDetails] = useState<AccountDetails | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(false);
  const [accounts, setAccounts] = useState<{ value: string; label: string }[]>([]);
  const [voidModalOpen, setVoidModalOpen] = useState(false);
  const [transactionToVoid, setTransactionToVoid] = useState<any>(null);
  const { toast } = useToast();

  // Fetch all accounts for dropdown
  useEffect(() => {
    const fetchAccounts = async () => {
      try {
        const response = await apiClient.getAccounts();
        if (response.success && response.data) {
          // Handle both response.data and response.data.data formats
          const dataArray = Array.isArray(response.data) ? response.data : (response.data.data || []);
          
          const accountOptions = dataArray.map((acc: any) => ({
            value: acc.id || acc._id,
            label: `${acc.customer_name || acc.customerName} - ${acc.account_number || acc.accountNumber}`
          }));
          setAccounts(accountOptions);
        } else {
          setAccounts([]);
        }
      } catch (error) {
        console.error("Error fetching accounts:", error);
        setAccounts([]);
      }
    };

    fetchAccounts();
  }, []);

  // Fetch account details and transactions
  useEffect(() => {
    if (!selectedAccount) {
      setAccountDetails(null);
      setTransactions([]);
      return;
    }

    const fetchAccountStatement = async () => {
      try {
        setLoading(true);
        
        // Fetch account details
        const accountResponse = await apiClient.getAccount(selectedAccount);
        if (accountResponse.success && accountResponse.data) {
          setAccountDetails(accountResponse.data);
        }

        // Fetch transactions for this account
        const transactionsResponse = await apiClient.getTransactions({
          filters: {
            accountNumber: selectedAccount
          }
        });
        if (transactionsResponse.success && transactionsResponse.data) {
          setTransactions(transactionsResponse.data.data);
        }
      } catch (error) {
        console.error("Error fetching account statement:", error);
        toast({
          title: "Error",
          description: "Failed to load account statement",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchAccountStatement();
  }, [selectedAccount, toast]);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = async () => {
    try {
      if (!accountDetails) {
      toast({
          title: "No Data",
          description: "Please generate a statement first",
          variant: "destructive",
        });
        return;
      }

      // Create a formatted HTML document for PDF
      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        toast({
          title: "Popup Blocked",
          description: "Please allow popups to download the PDF",
          variant: "destructive",
        });
        return;
      }

      const htmlContent = `
        <!DOCTYPE html>
        <html>
          <head>
            <title>Account Statement - ${accountDetails.accountNumber}</title>
            <style>
              @media print {
                body { margin: 0; }
                .no-print { display: none; }
              }
              body {
                font-family: Arial, sans-serif;
                padding: 20px;
                max-width: 800px;
                margin: 0 auto;
              }
              .header {
                text-align: center;
                border-bottom: 2px solid #333;
                padding-bottom: 15px;
                margin-bottom: 20px;
              }
              .member-info {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 10px;
                margin-bottom: 20px;
              }
              .info-item {
                padding: 8px;
                background: #f5f5f5;
              }
              table {
                width: 100%;
                border-collapse: collapse;
                margin: 20px 0;
              }
              th, td {
                border: 1px solid #ddd;
                padding: 8px;
                text-align: left;
              }
              th {
                background-color: #f2f2f2;
                font-weight: bold;
              }
              .summary {
                margin-top: 20px;
                padding: 15px;
                background: #f9f9f9;
                border: 1px solid #ddd;
              }
              .total {
                font-weight: bold;
                font-size: 1.1em;
              }
            </style>
          </head>
          <body>
            <div class="header">
              <h1>Account Statement</h1>
              <p>Jay Jalaram Bapa Savings & Credit Cooperative Society Ltd.</p>
            </div>
            
            <div class="member-info">
              <div class="info-item"><strong>Member Name:</strong> ${accountDetails.customerName}</div>
              <div class="info-item"><strong>Account Number:</strong> ${accountDetails.accountNumber}</div>
              <div class="info-item"><strong>RD Balance:</strong> ₹${accountDetails.balance?.toLocaleString() || '0'}</div>
              <div class="info-item"><strong>Monthly Installment:</strong> ₹${accountDetails.monthlyInstallment?.toLocaleString() || '0'}</div>
            </div>

            <h3>Recent Transactions</h3>
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Description</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                ${transactions?.slice(0, 50).map(tx => `
                  <tr>
                    <td>${new Date(tx.date).toLocaleDateString()}</td>
                    <td>${tx.type}</td>
                    <td>${tx.description}</td>
                    <td>₹${tx.amount?.toLocaleString() || '0'}</td>
                    <td>${tx.status}</td>
                  </tr>
                `).join('') || '<tr><td colspan="5">No transactions found</td></tr>'}
              </tbody>
            </table>

            <div class="summary">
              <h3>Summary</h3>
              <p><strong>Current Balance:</strong> ₹${accountDetails.balance?.toLocaleString() || '0'}</p>
              <p><strong>Monthly Installment:</strong> ₹${accountDetails.monthlyInstallment?.toLocaleString() || '0'}</p>
              <p class="total">Generated on: ${new Date().toLocaleString()}</p>
            </div>

            <div class="no-print" style="margin-top: 20px; text-align: center;">
              <button onclick="window.print();" style="padding: 10px 20px; font-size: 16px; cursor: pointer;">
                Print / Save as PDF
              </button>
              <button onclick="window.close();" style="padding: 10px 20px; font-size: 16px; cursor: pointer; margin-left: 10px;">
                Close
              </button>
            </div>

            <script>
              // Auto-trigger print dialog after a short delay
              setTimeout(() => {
                window.print();
      }, 500);
            </script>
          </body>
        </html>
      `;

      printWindow.document.write(htmlContent);
      printWindow.document.close();

      toast({
        title: "PDF Ready",
        description: "Statement opened in new window. Use Print dialog to save as PDF",
      });

      // Alternative: Call backend API to generate actual PDF
      // const response = await fetch(`/api/v1/reports/account-statement-pdf`, {
      //   method: 'POST',
      //   headers: {
      //     'Authorization': `Bearer ${localStorage.getItem('accessToken')}`,
      //     'Content-Type': 'application/json'
      //   },
      //   body: JSON.stringify({
      //     accountId: selectedAccount,
      //     dateFrom: format(dateRange.from, 'yyyy-MM-dd'),
      //     dateTo: format(dateRange.to, 'yyyy-MM-dd')
      //   })
      // });
      // if (response.ok) {
      //   const blob = await response.blob();
      //   const url = window.URL.createObjectURL(blob);
      //   const a = document.createElement('a');
      //   a.href = url;
      //   a.download = `account-statement-${accountDetails.accountNumber}.pdf`;
      //   a.click();
      //   window.URL.revokeObjectURL(url);
      // }
    } catch (error) {
      console.error('PDF download error:', error);
      toast({
        title: "Error",
        description: "Failed to generate PDF",
        variant: "destructive",
      });
    }
  };

  const handleVoidTransaction = (transaction: Transaction) => {
    setTransactionToVoid(transaction);
    setVoidModalOpen(true);
  };

  const handleVoidSuccess = () => {
    // Refresh transactions data
    if (selectedAccount) {
      // Re-fetch transactions for this account
      const fetchAccountStatement = async () => {
        try {
          setLoading(true);
          
          // Fetch account details
          const accountResponse = await apiClient.getAccount(selectedAccount);
          if (accountResponse.success && accountResponse.data) {
            setAccountDetails(accountResponse.data);
          }

          // Fetch transactions for this account
          const transactionsResponse = await apiClient.getTransactions({
            filters: {
              accountNumber: selectedAccount
            }
          });
          if (transactionsResponse.success && transactionsResponse.data) {
            setTransactions(transactionsResponse.data.data);
          }
        } catch (error) {
          console.error("Error fetching account statement:", error);
          toast({
            title: "Error",
            description: "Failed to load account statement",
            variant: "destructive",
          });
        } finally {
          setLoading(false);
        }
      };
      
      fetchAccountStatement();
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between no-print">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Account Statement</h1>
          <p className="text-muted-foreground mt-2">
            View detailed account history and transactions
          </p>
        </div>
        {accountDetails && (
          <div className="flex gap-3">
            <Button variant="outline" className="gap-2" onClick={handleDownloadPDF}>
              <Download className="h-4 w-4" />
              Download PDF
            </Button>
            <Button className="gap-2" onClick={handlePrint}>
              <Printer className="h-4 w-4" />
              Print Statement
            </Button>
          </div>
        )}
      </div>

      {/* Print Header */}
      {accountDetails && (
        <div className="print-only print-header">
          <div className="society-name">Cooperative Society Management System</div>
          <div className="report-title">Account Statement</div>
          <div className="report-period">
            Account: {accountDetails.accountNumber} | Generated on {new Date().toLocaleDateString('en-IN')}
          </div>
        </div>
      )}

      {/* Account Selection */}
      <Card className="no-print">
        <CardContent className="p-6">
          <div className="flex gap-4 items-end">
            <div className="flex-1">
              <label className="text-sm font-medium mb-2 block">
                Select Account to View Statement
              </label>
              <Select value={selectedAccount} onValueChange={setSelectedAccount}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose an account..." />
                </SelectTrigger>
                <SelectContent>
                  {accounts.map((account) => (
                    <SelectItem key={account.value} value={account.value}>
                      {account.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Loading State */}
      {loading && (
        <div className="space-y-4">
          <Card>
            <CardContent className="p-6 space-y-4">
              <Skeleton className="h-32 w-full" />
              <Skeleton className="h-32 w-full" />
            </CardContent>
          </Card>
        </div>
      )}

      {/* Account Details */}
      {!loading && accountDetails && (
        <>
          {/* Customer KYC Details */}
          <div className="account-statement">
            <Card className="no-print">
              <CardHeader>
                <CardTitle>Customer Details</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {accountDetails.photo && (
                    <div className="flex justify-center items-start">
                      <img
                        src={accountDetails.photo}
                        alt={accountDetails.customerName}
                        className="w-32 h-32 rounded-full object-cover border-4 border-border"
                      />
                    </div>
                  )}
                  <div className={accountDetails.photo ? "md:col-span-2" : "md:col-span-3"}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex items-start gap-3">
                      <User className="h-5 w-5 text-muted-foreground mt-1" />
                      <div>
                        <p className="text-sm text-muted-foreground">Name</p>
                        <p className="font-medium">{accountDetails.customerName}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-start gap-3">
                      <Phone className="h-5 w-5 text-muted-foreground mt-1" />
                      <div>
                        <p className="text-sm text-muted-foreground">Phone</p>
                        <p className="font-medium">{accountDetails.phone}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-start gap-3 md:col-span-2">
                      <MapPin className="h-5 w-5 text-muted-foreground mt-1" />
                      <div>
                        <p className="text-sm text-muted-foreground">Address</p>
                        <p className="font-medium">{accountDetails.address}</p>
                      </div>
                    </div>

                    {accountDetails.aadhar && (
                      <div className="flex items-start gap-3">
                        <CreditCard className="h-5 w-5 text-muted-foreground mt-1" />
                        <div>
                          <p className="text-sm text-muted-foreground">Aadhar</p>
                          <p className="font-medium">{accountDetails.aadhar}</p>
                        </div>
                      </div>
                    )}

                    {accountDetails.pan && (
                      <div className="flex items-start gap-3">
                        <CreditCard className="h-5 w-5 text-muted-foreground mt-1" />
                        <div>
                          <p className="text-sm text-muted-foreground">PAN</p>
                          <p className="font-medium">{accountDetails.pan}</p>
                        </div>
                      </div>
                    )}

                    <div className="flex items-start gap-3">
                      <User className="h-5 w-5 text-muted-foreground mt-1" />
                      <div>
                        <p className="text-sm text-muted-foreground">Nominee</p>
                        <p className="font-medium">{accountDetails.nominee}</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Calendar className="h-5 w-5 text-muted-foreground mt-1" />
                      <div>
                        <p className="text-sm text-muted-foreground">Account Opened</p>
                        <p className="font-medium">
                          {new Date(accountDetails.openedDate).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Account Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 no-print">
            <Card>
              <CardContent className="p-6">
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">Account Number</p>
                  <p className="text-2xl font-bold font-mono">{accountDetails.accountNumber}</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">Current RD Balance</p>
                  <p className="text-2xl font-bold text-success">
                    ₹{accountDetails.balance.toLocaleString('en-IN')}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Print Account Info */}
          <div className="print-only account-info">
            <h2>Account Summary</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="flex justify-between mb-2">
                  <span>Account Number:</span>
                  <span className="font-bold">{accountDetails.accountNumber}</span>
                </div>
                <div className="flex justify-between mb-2">
                  <span>Customer Name:</span>
                  <span className="font-bold">{accountDetails.customerName}</span>
                </div>
                <div className="flex justify-between mb-2">
                  <span>Phone:</span>
                  <span>{accountDetails.phone}</span>
                </div>
                <div className="flex justify-between mb-2">
                  <span>Status:</span>
                  <span className="font-bold">{accountDetails.status}</span>
                </div>
              </div>
              <div>
                <div className="flex justify-between mb-2">
                  <span>Current Balance:</span>
                  <span className="font-bold text-success">₹{accountDetails.balance.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between mb-2">
                  <span>Monthly Installment:</span>
                  <span className="font-bold">₹{accountDetails.monthlyInstallment.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between mb-2">
                  <span>Account Opened:</span>
                  <span>{new Date(accountDetails.openedDate).toLocaleDateString('en-IN')}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Transaction History */}
          <Card>
            <CardHeader>
              <CardTitle>Transaction History</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-3 px-4 font-medium text-muted-foreground">Date</th>
                      <th className="text-left py-3 px-4 font-medium text-muted-foreground">Description</th>
                      <th className="text-right py-3 px-4 font-medium text-muted-foreground">Amount</th>
                      <th className="text-center py-3 px-4 font-medium text-muted-foreground">Status</th>
                      <th className="text-center py-3 px-4 font-medium text-muted-foreground">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.length > 0 ? (
                      transactions.map((txn) => (
                        <tr key={txn.id} className="border-b border-border hover:bg-muted/50">
                          <td className="py-4 px-4 text-sm">
                            {new Date(txn.date).toLocaleString()}
                          </td>
                          <td className="py-4 px-4">{txn.description}</td>
                          <td className={`py-4 px-4 text-right font-semibold ${
                            txn.type === 'Credit' || txn.type === 'CREDIT' 
                              ? 'text-success' 
                              : 'text-danger'
                          }`}>
                            {txn.type === 'Credit' || txn.type === 'CREDIT' ? '+' : '-'}
                            ₹{txn.amount.toLocaleString('en-IN')}
                          </td>
                          <td className="py-4 px-4 text-center">
                            <Badge variant={
                              txn.status === 'Completed' ? 'default' : 'secondary'
                            }>
                              {txn.status}
                            </Badge>
                          </td>
                          <td className="py-4 px-4 text-center">
                            {txn.status === 'Completed' && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="text-danger hover:bg-danger hover:text-danger-foreground"
                                onClick={() => handleVoidTransaction(txn)}
                              >
                                <XCircle className="h-4 w-4" />
                              </Button>
                            )}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-muted-foreground">
                          No transactions found for this account
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Print Transaction Table */}
          <div className="print-only transaction-table">
            <h2>Transaction History</h2>
            <table className="w-full">
              <thead>
                <tr>
                  <th>Date & Time</th>
                  <th>Description</th>
                  <th className="text-right">Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {transactions.length > 0 ? (
                  transactions.map((txn) => (
                    <tr key={txn.id}>
                      <td className="text-sm">
                        {new Date(txn.date).toLocaleDateString('en-IN')} <br />
                        {new Date(txn.date).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td>{txn.description}</td>
                      <td className={`text-right font-semibold ${
                        txn.type === 'Credit' || txn.type === 'CREDIT'
                          ? 'text-success'
                          : 'text-danger'
                      }`}>
                        {txn.type === 'Credit' || txn.type === 'CREDIT' ? '+' : '-'}
                        ₹{txn.amount.toLocaleString('en-IN')}
                      </td>
                      <td className="text-center">
                        <span className={`status-badge ${txn.status.toLowerCase()}`}>
                          {txn.status}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="text-center py-8">
                      No transactions found for this account
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          </div>
        </>
      )}

      {/* Print Footer */}
      {accountDetails && (
        <div className="print-only print-footer">
          <div>Report generated on {new Date().toLocaleDateString('en-IN')} at {new Date().toLocaleTimeString('en-IN')}</div>
          <div className="mt-2">Cooperative Society Management System</div>
        </div>
      )}

      {/* Empty State */}
      {!loading && !selectedAccount && (
        <Card>
          <CardContent className="p-12 text-center">
            <CreditCard className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Account Selected</h3>
            <p className="text-muted-foreground">
              Please select an account from the dropdown above to view the statement
            </p>
          </CardContent>
        </Card>
      )}

      {/* Void Transaction Modal */}
      <VoidTransactionModal
        isOpen={voidModalOpen}
        onClose={() => {
          setVoidModalOpen(false);
          setTransactionToVoid(null);
        }}
        transaction={transactionToVoid}
        onSuccess={handleVoidSuccess}
      />
    </div>
  );
};

