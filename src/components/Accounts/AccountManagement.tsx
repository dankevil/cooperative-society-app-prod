import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { BulkDepositModal } from "./BulkDepositModal";
import { AccountFormModal } from "./AccountFormModal";
import { WithdrawModal } from "./WithdrawModal";
import { useToast } from "@/hooks/use-toast";
import { useApp } from "@/contexts/AppContext";
import { apiClient } from "@/api/service";
import {
  Search,
  Plus,
  Edit,
  Trash2,
  DollarSign,
  Users,
  Filter,
  Download
} from "lucide-react";

export const AccountManagement = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const { accounts, loading, refreshData } = useApp();
  const { toast } = useToast();
  const [accountFormModalOpen, setAccountFormModalOpen] = useState(false);
  const [accountFormMode, setAccountFormMode] = useState<'create' | 'edit'>('create');
  const [selectedAccountForEdit, setSelectedAccountForEdit] = useState<any>(null);
  const [bulkDepositModalOpen, setBulkDepositModalOpen] = useState(false);
  const [withdrawModalOpen, setWithdrawModalOpen] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<{ number: string; name: string } | null>(null);
  const [accountToWithdraw, setAccountToWithdraw] = useState<{ number: string; name: string; balance: number } | null>(null);

  const filteredAccounts = accounts.filter(account =>
    (account.customerName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (account.accountNumber || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (account.phone || '').includes(searchTerm)
  );

  const handleBulkDeposit = (accountNumber: string, customerName: string) => {
    setSelectedAccount({ number: accountNumber, name: customerName });
    setBulkDepositModalOpen(true);
  };

  const handleCreateAccount = () => {
    setAccountFormMode('create');
    setSelectedAccountForEdit(null);
    setAccountFormModalOpen(true);
  };

  const handleEditAccount = (account: any) => {
    setAccountFormMode('edit');
    setSelectedAccountForEdit(account);
    setAccountFormModalOpen(true);
  };

  const handleAccountFormSuccess = () => {
    // Refresh accounts data
    refreshData();
    toast({
      title: "Success",
      description: "Account saved successfully",
    });
  };

  const handleWithdrawAccount = (accountNumber: string, customerName: string, balance: number) => {
    setAccountToWithdraw({ number: accountNumber, name: customerName, balance });
    setWithdrawModalOpen(true);
  };

  const handleWithdrawSuccess = () => {
    // Refresh accounts data
    refreshData();
    toast({
      title: "Success",
      description: "Account withdrawn successfully",
    });
  };

  const handleExportAccounts = async () => {
    try {
      const response = await apiClient.exportData('accounts', 'csv', {
        searchTerm,
        status: 'all'
      });

      if (response.success) {
        toast({
          title: "Export Successful",
          description: "Accounts data has been exported successfully",
        });
      } else {
        throw new Error(response.error || 'Export failed');
      }
    } catch (error) {
      console.error('Export error:', error);
      toast({
        title: "Export Failed",
        description: "Failed to export accounts data",
        variant: "destructive",
      });
    }
  };

  const handleApplyFilters = () => {
    // Show advanced filters modal or apply current filters
    toast({
      title: "Filters Applied",
      description: "Account filters have been applied",
    });
  };

  const handleDeleteAccount = async (accountId: string) => {
    if (!confirm('Are you sure you want to delete this account? This action cannot be undone.')) {
      return;
    }

    try {
      const response = await apiClient.deleteAccount(accountId);

      if (response.success) {
        toast({
          title: "Account Deleted",
          description: "Account has been deleted successfully",
        });
        refreshData();
      } else {
        throw new Error(response.error || 'Delete failed');
      }
    } catch (error) {
      console.error('Delete error:', error);
      toast({
        title: "Delete Failed",
        description: "Failed to delete account",
        variant: "destructive",
      });
    }
  };

  const totalActiveAccounts = accounts.filter(acc => acc.status === "Active").length;
  const totalRDBalance = accounts.reduce((sum, acc) => sum + acc.balance, 0);

  if (loading.accounts) {
    return (
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-4 w-96 mt-2" />
          </div>
          <div className="flex gap-3">
            <Skeleton className="h-10 w-24" />
            <Skeleton className="h-10 w-40" />
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <Skeleton className="h-4 w-24 mb-2" />
                <Skeleton className="h-8 w-32 mb-1" />
                <Skeleton className="h-3 w-20" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Account Management</h1>
          <p className="text-muted-foreground mt-2">
            Manage all member RD accounts and transactions
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="gap-2" onClick={handleExportAccounts}>
            <Download className="h-4 w-4" />
            Export
          </Button>
          <Button
            className="gap-2"
            onClick={handleCreateAccount}
          >
            <Plus className="h-4 w-4" />
            Open New Account
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accounts/10">
                <Users className="h-6 w-6 text-accounts" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Active Accounts</p>
                <p className="text-2xl font-bold">{totalActiveAccounts}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-success/10">
                <DollarSign className="h-6 w-6 text-success" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total RD Balance</p>
                <p className="text-2xl font-bold">₹{totalRDBalance.toLocaleString('en-IN')}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                <Filter className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Filtered Results</p>
                <p className="text-2xl font-bold">{filteredAccounts.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardContent className="p-6">
          <div className="flex gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, account number, or phone..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Button variant="outline" className="gap-2" onClick={handleApplyFilters}>
              <Filter className="h-4 w-4" />
              Filters
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Accounts Table */}
      <Card>
        <CardHeader>
          <CardTitle>Member Accounts</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Account No.</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Customer Name</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Phone</th>
                  <th className="text-right py-3 px-4 font-medium text-muted-foreground">RD Balance</th>
                  <th className="text-right py-3 px-4 font-medium text-muted-foreground">Monthly Installment</th>
                  <th className="text-center py-3 px-4 font-medium text-muted-foreground">Status</th>
                  <th className="text-center py-3 px-4 font-medium text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredAccounts.map((account) => (
                  <tr key={account.id} className="border-b border-border hover:bg-muted/50 transition-colors">
                    <td className="py-4 px-4">
                      <div className="font-mono text-sm">{account.accountNumber}</div>
                      <div className="text-xs text-muted-foreground">Opened: {account.openedDate}</div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="font-medium">{account.customerName}</div>
                      <div className="text-xs text-muted-foreground">Nominee: {account.nominee}</div>
                    </td>
                    <td className="py-4 px-4 text-sm font-mono">{account.phone}</td>
                    <td className="py-4 px-4 text-right">
                      <span className="font-semibold">₹{account.balance.toLocaleString('en-IN')}</span>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <span className="font-medium">₹{account.monthlyInstallment.toLocaleString('en-IN')}</span>
                    </td>
                    <td className="py-4 px-4 text-center">
                      <Badge variant={account.status === 'Active' ? 'default' : 'secondary'}>
                        {account.status}
                      </Badge>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center justify-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 w-8 p-0"
                          title="Make a large, one-time RD deposit"
                          onClick={() => handleBulkDeposit(account.accountNumber, account.customerName)}
                        >
                          <DollarSign className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 w-8 p-0"
                          onClick={() => handleEditAccount(account)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 w-8 p-0 text-warning hover:bg-warning hover:text-warning-foreground"
                          onClick={() => handleWithdrawAccount(account.accountNumber, account.customerName, account.balance)}
                          title="Close account and withdraw balance"
                        >
                          <DollarSign className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 w-8 p-0 text-danger hover:bg-danger hover:text-danger-foreground"
                          onClick={() => handleDeleteAccount(account.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Account Form Modal */}
      <AccountFormModal
        isOpen={accountFormModalOpen}
        onClose={() => setAccountFormModalOpen(false)}
        mode={accountFormMode}
        accountData={selectedAccountForEdit}
        onSuccess={handleAccountFormSuccess}
      />

      {/* Bulk Deposit Modal */}
      {selectedAccount && (
        <BulkDepositModal
          isOpen={bulkDepositModalOpen}
          onClose={() => {
            setBulkDepositModalOpen(false);
            setSelectedAccount(null);
          }}
          accountNumber={selectedAccount.number}
          customerName={selectedAccount.name}
        />
      )}

      {/* Withdraw Modal */}
      {accountToWithdraw && (
        <WithdrawModal
          isOpen={withdrawModalOpen}
          onClose={() => {
            setWithdrawModalOpen(false);
            setAccountToWithdraw(null);
          }}
          accountNumber={accountToWithdraw.number}
          customerName={accountToWithdraw.name}
          balance={accountToWithdraw.balance}
          onSuccess={handleWithdrawSuccess}
        />
      )}
    </div>
  );
};