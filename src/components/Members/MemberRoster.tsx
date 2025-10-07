import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useApp } from "@/contexts/AppContext";
import { 
  Search, 
  Download, 
  Users, 
  TrendingUp, 
  Filter,
  Eye,
  UserCheck,
  UserX
} from "lucide-react";

// Real API integration - no mock data

export const MemberRoster = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [members, setMembers] = useState<any[]>([]);
  const [filteredMembers, setFilteredMembers] = useState<any[]>([]);
  const [selectedMember, setSelectedMember] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const { members: appMembers, accounts, loading: appLoading, refreshData } = useApp();

  // Generate member roster from real data
  useEffect(() => {
    if (appMembers.length > 0) {
      generateMemberRoster();
    }
  }, [appMembers, accounts]);

  const generateMemberRoster = () => {
    setLoading(true);
    try {
      const rosterMembers = appMembers.map((member, index) => {
        const memberAccounts = accounts.filter(acc => acc.customerId === member.id);
        const totalBalance = memberAccounts.reduce((sum, acc) => sum + acc.balance, 0);
        const monthlyInstallment = memberAccounts.reduce((sum, acc) => sum + acc.monthlyInstallment, 0);
        
        return {
          id: member.id,
          accountNumber: member.accountNumber || `MEM-${String(index + 1).padStart(3, '0')}`,
          customerName: member.customerName || member.customer_name,
          phone: member.phone || '',
          address: member.address || 'Address not provided',
          rdBalance: totalBalance,
          monthlyInstallment: monthlyInstallment,
          status: memberAccounts.length > 0 ? 'Active' : 'Inactive',
          joinedDate: member.created_at || new Date().toISOString(),
          nominee: member.nominee || 'Not specified',
          aadhar: member.aadhar || 'Not provided',
          pan: member.pan || 'Not provided',
          photo: member.photo || null
        };
      });
      
      setMembers(rosterMembers);
      setFilteredMembers(rosterMembers);
    } catch (error) {
      console.error('Error generating member roster:', error);
      toast({
        title: "Error",
        description: "Failed to load member roster",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleExportRoster = () => {
    try {
      const csvContent = [
        ['Name', 'Account Number', 'Phone', 'Address', 'RD Balance', 'Monthly Installment', 'Status', 'Joined Date'],
        ...members.map(member => [
          member.customerName,
          member.accountNumber,
          member.phone,
          member.address,
          member.rdBalance,
          member.monthlyInstallment,
          member.status,
          new Date(member.joinedDate).toLocaleDateString('en-GB')
        ])
      ].map(row => row.join(',')).join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `member-roster-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);

      toast({
        title: "Export Successful",
        description: "Member roster has been exported successfully",
      });
    } catch (error) {
      toast({
        title: "Export Failed",
        description: "Failed to export member roster",
        variant: "destructive",
      });
    }
  };

  const [showAdvancedFilter, setShowAdvancedFilter] = useState(false);
  const [advancedFilters, setAdvancedFilters] = useState({
    balanceMin: "",
    balanceMax: "",
    joinedDateFrom: "",
    joinedDateTo: "",
    installmentMin: "",
    installmentMax: "",
    status: "all"
  });

  const handleAdvancedFilter = () => {
    setShowAdvancedFilter(true);
  };

  const applyAdvancedFilters = () => {
    let filtered = [...members];

    if (advancedFilters.balanceMin) {
      filtered = filtered.filter(m => m.rdBalance >= parseFloat(advancedFilters.balanceMin));
    }
    if (advancedFilters.balanceMax) {
      filtered = filtered.filter(m => m.rdBalance <= parseFloat(advancedFilters.balanceMax));
    }
    if (advancedFilters.joinedDateFrom) {
      filtered = filtered.filter(m => new Date(m.joinedDate) >= new Date(advancedFilters.joinedDateFrom));
    }
    if (advancedFilters.joinedDateTo) {
      filtered = filtered.filter(m => new Date(m.joinedDate) <= new Date(advancedFilters.joinedDateTo));
    }
    if (advancedFilters.installmentMin) {
      filtered = filtered.filter(m => m.monthlyInstallment >= parseFloat(advancedFilters.installmentMin));
    }
    if (advancedFilters.installmentMax) {
      filtered = filtered.filter(m => m.monthlyInstallment <= parseFloat(advancedFilters.installmentMax));
    }
    if (advancedFilters.status !== "all") {
      filtered = filtered.filter(m => m.status.toLowerCase() === advancedFilters.status);
    }

    setFilteredMembers(filtered);
    setShowAdvancedFilter(false);
    toast({
      title: "Filters Applied",
      description: `Showing ${filtered.length} members based on advanced filters`,
    });
  };

  const clearAdvancedFilters = () => {
    setAdvancedFilters({
      balanceMin: "",
      balanceMax: "",
      joinedDateFrom: "",
      joinedDateTo: "",
      installmentMin: "",
      installmentMax: "",
      status: "all"
    });
    setFilteredMembers(members);
    setShowAdvancedFilter(false);
    toast({
      title: "Filters Cleared",
      description: "All filters have been reset",
    });
  };

  const handleViewFullStatement = async (memberId: string) => {
    try {
      // Navigate to member's account statement page
      toast({
        title: "Loading Statement",
        description: "Opening member account statement...",
      });
      // In a real app, this would navigate to /members/{memberId}/statement
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load member statement",
        variant: "destructive",
      });
    }
  };

  // Update filtered members when search term changes
  useEffect(() => {
    const filtered = members.filter(member =>
      (member.customerName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (member.accountNumber || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (member.phone || '').includes(searchTerm) ||
      (member.address || '').toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredMembers(filtered);
  }, [members, searchTerm]);

  // Sort by account number
  const sortedMembers = filteredMembers.sort((a, b) => {
    const aNum = parseInt(a.accountNumber.replace(/\D/g, ''));
    const bNum = parseInt(b.accountNumber.replace(/\D/g, ''));
    return aNum - bNum;
  });

  const totalMembers = members.length;
  const activeMembers = members.filter(m => m.status === "Active").length;
  const totalBalance = members.reduce((sum, m) => sum + m.rdBalance, 0);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2
    }).format(amount);
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Active":
        return <Badge className="bg-success text-success-foreground">Active</Badge>;
      case "Closed":
        return <Badge variant="secondary">Closed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (appLoading.members || loading) {
    return (
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-4 w-96 mt-2" />
          </div>
          <div className="flex gap-3">
            <Skeleton className="h-10 w-32" />
            <Skeleton className="h-10 w-32" />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Member Roster</h1>
          <p className="text-muted-foreground mt-2">
            Complete directory of all society members sorted by account number
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="gap-2" onClick={handleExportRoster}>
            <Download className="h-4 w-4" />
            Export Roster
          </Button>
          <Button variant="outline" className="gap-2" onClick={handleAdvancedFilter}>
            <Filter className="h-4 w-4" />
            Advanced Filter
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                <Users className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Members</p>
                <p className="text-2xl font-bold">{totalMembers}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-success/10">
                <UserCheck className="h-6 w-6 text-success" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Active Members</p>
                <p className="text-2xl font-bold">{activeMembers}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-success/10">
                <TrendingUp className="h-6 w-6 text-success" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total RD Balance</p>
                <p className="text-2xl font-bold">{formatCurrency(totalBalance)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="p-6">
          <div className="flex gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, account number, phone, or address..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          {searchTerm && (
            <div className="mt-2 text-sm text-muted-foreground">
              Showing {sortedMembers.length} of {totalMembers} members
            </div>
          )}
        </CardContent>
      </Card>

      {/* Members Table */}
      <Card>
        <CardHeader>
          <CardTitle>All Society Members</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Member</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Account No.</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Contact</th>
                  <th className="text-right py-3 px-4 font-medium text-muted-foreground">RD Balance</th>
                  <th className="text-right py-3 px-4 font-medium text-muted-foreground">Monthly Installment</th>
                  <th className="text-center py-3 px-4 font-medium text-muted-foreground">Status</th>
                  <th className="text-center py-3 px-4 font-medium text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {sortedMembers.map((member) => (
                  <tr key={member.id} className="border-b border-border hover:bg-muted/50 transition-colors">
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-3">
                        <Avatar>
                          <AvatarImage src={member.photo || undefined} />
                          <AvatarFallback className="bg-primary/10 text-primary">
                            {getInitials(member.customerName)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="font-medium">{member.customerName}</div>
                          <div className="text-xs text-muted-foreground">
                            Joined: {new Date(member.joinedDate).toLocaleDateString('en-GB')}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="font-mono text-sm font-medium">{member.accountNumber}</div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="text-sm">{member.phone}</div>
                      <div className="text-xs text-muted-foreground line-clamp-1" title={member.address}>
                        {member.address}
                      </div>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <span className="font-semibold">{formatCurrency(member.rdBalance)}</span>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <span className="font-medium">{formatCurrency(member.monthlyInstallment)}</span>
                    </td>
                    <td className="py-4 px-4 text-center">
                      {getStatusBadge(member.status)}
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center justify-center gap-2">
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="h-8 w-8 p-0"
                          onClick={() => setSelectedMember(member)}
                        >
                          <Eye className="h-4 w-4" />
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

      {/* Member Details Modal */}
      {selectedMember && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <Avatar className="h-12 w-12">
                  <AvatarImage src={selectedMember.photo || undefined} />
                  <AvatarFallback className="bg-primary/10 text-primary">
                    {getInitials(selectedMember.customerName)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <div className="text-xl">{selectedMember.customerName}</div>
                  <div className="text-sm text-muted-foreground font-mono">{selectedMember.accountNumber}</div>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Contact Information */}
              <div>
                <h4 className="font-semibold mb-3">Contact Information</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                  <div>
                    <span className="text-muted-foreground">Phone:</span>
                    <div className="font-medium">{selectedMember.phone}</div>
                  </div>
                  <div className="md:col-span-2">
                    <span className="text-muted-foreground">Address:</span>
                    <div className="font-medium">{selectedMember.address}</div>
                  </div>
                </div>
              </div>

              {/* KYC Information */}
              <div>
                <h4 className="font-semibold mb-3">KYC Information</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                  <div>
                    <span className="text-muted-foreground">Aadhar:</span>
                    <div className="font-medium font-mono">{selectedMember.aadhar}</div>
                  </div>
                  <div>
                    <span className="text-muted-foreground">PAN:</span>
                    <div className="font-medium font-mono">{selectedMember.pan}</div>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Nominee:</span>
                    <div className="font-medium">{selectedMember.nominee}</div>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Joined Date:</span>
                    <div className="font-medium">{new Date(selectedMember.joinedDate).toLocaleDateString('en-GB')}</div>
                  </div>
                </div>
              </div>

              {/* Account Information */}
              <div>
                <h4 className="font-semibold mb-3">Account Information</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                  <div>
                    <span className="text-muted-foreground">Current RD Balance:</span>
                    <div className="font-semibold text-lg">{formatCurrency(selectedMember.rdBalance)}</div>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Monthly Installment:</span>
                    <div className="font-semibold text-lg">{formatCurrency(selectedMember.monthlyInstallment)}</div>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Account Status:</span>
                    <div className="mt-1">{getStatusBadge(selectedMember.status)}</div>
                  </div>
                </div>
              </div>

              <div className="flex gap-2 pt-4">
                <Button onClick={() => setSelectedMember(null)}>
                  Close
                </Button>
                <Button variant="outline" onClick={() => handleViewFullStatement(selectedMember.id)}>
                  View Full Statement
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Advanced Filter Dialog */}
      <Dialog open={showAdvancedFilter} onOpenChange={setShowAdvancedFilter}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Advanced Member Filters</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-4">
            <div className="space-y-2">
              <Label>Min RD Balance</Label>
              <Input
                type="number"
                placeholder="Minimum balance"
                value={advancedFilters.balanceMin}
                onChange={(e) => setAdvancedFilters({...advancedFilters, balanceMin: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <Label>Max RD Balance</Label>
              <Input
                type="number"
                placeholder="Maximum balance"
                value={advancedFilters.balanceMax}
                onChange={(e) => setAdvancedFilters({...advancedFilters, balanceMax: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <Label>Joined Date From</Label>
              <Input
                type="date"
                value={advancedFilters.joinedDateFrom}
                onChange={(e) => setAdvancedFilters({...advancedFilters, joinedDateFrom: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <Label>Joined Date To</Label>
              <Input
                type="date"
                value={advancedFilters.joinedDateTo}
                onChange={(e) => setAdvancedFilters({...advancedFilters, joinedDateTo: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <Label>Min Monthly Installment</Label>
              <Input
                type="number"
                placeholder="Minimum installment"
                value={advancedFilters.installmentMin}
                onChange={(e) => setAdvancedFilters({...advancedFilters, installmentMin: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <Label>Max Monthly Installment</Label>
              <Input
                type="number"
                placeholder="Maximum installment"
                value={advancedFilters.installmentMax}
                onChange={(e) => setAdvancedFilters({...advancedFilters, installmentMax: e.target.value})}
              />
            </div>
            <div className="space-y-2 col-span-2">
              <Label>Status</Label>
              <Select value={advancedFilters.status} onValueChange={(value) => setAdvancedFilters({...advancedFilters, status: value})}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                  <SelectItem value="suspended">Suspended</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={clearAdvancedFilters}>Clear Filters</Button>
            <Button onClick={applyAdvancedFilters}>Apply Filters</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
