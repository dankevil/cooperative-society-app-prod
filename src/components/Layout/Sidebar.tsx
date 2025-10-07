import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import {
  LayoutDashboard,
  Wallet,
  CreditCard,
  Receipt,
  BarChart3,
  Users,
  Settings,
  LogOut,
  Building2,
  ChevronRight,
  CheckCircle,
  Shield,
  FileText,
  Archive,
  Minus,
  Calendar,
  BookOpen,
  UserCog,
  MessageSquareText,
  Award,
  Target,
  HelpCircle,
  PieChart,
  BellRing,
  Rocket,
  Sparkles,
  Smile,
  MapPin,
} from "lucide-react";

interface SidebarProps {
  activeSection: string;
  onSectionChange: (section: string) => void;
  userRole: 'admin' | 'member';
}

const adminNavItems = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, color: "dashboard" },
  { id: "currentDues", label: "Monthly Dues & Collections", icon: Receipt, color: "dues" },
  { id: "accounts", label: "Account Management", icon: Wallet, color: "accounts" },
  { id: "loans", label: "Loan Management", icon: CreditCard, color: "loans" },
  { id: "loanApprovals", label: "Loan Approvals", icon: CheckCircle, color: "loans" },
  { id: "paymentVerifications", label: "Payment Verifications", icon: Shield, color: "transactions" },
  { id: "postpaidLoans", label: "Postpaid Loans", icon: CreditCard, color: "loans" },
  { id: "transactions", label: "Transactions", icon: Receipt, color: "transactions" },
  { id: "invoicing", label: "Invoice Generation", icon: FileText, color: "transactions" },
  { id: "savedInvoices", label: "Saved Invoices", icon: Archive, color: "transactions" },
  { id: "expenses", label: "Expenses", icon: Minus, color: "transactions" },
  { id: "statement", label: "Account Statement", icon: FileText, color: "accounts" },
  { id: "dues", label: "Dues Report", icon: Calendar, color: "dues" },
  { id: "generalLedger", label: "General Ledger", icon: BookOpen, color: "reports" },
  { id: "reports", label: "Financial Reports", icon: BarChart3, color: "reports" },
  { id: "memberRoster", label: "Member Roster", icon: Users, color: "accounts" },
  { id: "targets", label: "Targets vs Reality", icon: Target, color: "reports" },
  { id: "satisfaction", label: "Customer Satisfaction", icon: Smile, color: "reports" },
  { id: "topProducts", label: "Top Products", icon: Award, color: "reports" },
  { id: "salesMapping", label: "Sales Mapping", icon: MapPin, color: "reports" },
  { id: "volumeService", label: "Volume vs Service", icon: PieChart, color: "reports" },
  { id: "messages", label: "Messages", icon: MessageSquareText, color: "muted" },
  { id: "notifications", label: "Notifications", icon: BellRing, color: "muted" },
  { id: "settings", label: "Society Settings", icon: Settings, color: "muted" },
  { id: "managerSettings", label: "Manager Settings", icon: UserCog, color: "muted" },
  { id: "comingSoon", label: "Coming Soon", icon: Rocket, color: "muted" },
  { id: "betaLabs", label: "Beta Labs", icon: Sparkles, color: "muted" },
  { id: "support", label: "Support", icon: HelpCircle, color: "muted" },
];

const memberNavItems = [
  { id: "dashboard", label: "My Dashboard", icon: LayoutDashboard, color: "dashboard" },
  { id: "account", label: "My Account", icon: Wallet, color: "accounts" },
  { id: "loans", label: "My Loans", icon: CreditCard, color: "loans" },
  { id: "payments", label: "Make Payment", icon: Receipt, color: "transactions" },
  { id: "profile", label: "My Profile", icon: Users, color: "muted" },
  { id: "announcements", label: "Announcements", icon: BellRing, color: "muted" },
  { id: "support", label: "Support", icon: HelpCircle, color: "muted" },
];

const colorClassMap: Record<string, string> = {
  dashboard: "text-blue-400",
  dues: "text-pink-400",
  accounts: "text-emerald-400",
  loans: "text-purple-400",
  transactions: "text-amber-400",
  reports: "text-sky-400",
  muted: "text-slate-400",
};

export const Sidebar = ({ activeSection, onSectionChange, userRole }: SidebarProps) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const { logout } = useAuth();
  const navItems = userRole === 'admin' ? adminNavItems : memberNavItems;

  return (
    <div className={cn(
      "fixed left-0 top-0 z-50 h-full bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 text-white transition-all duration-300 shadow-2xl border-r border-slate-700/50",
      isCollapsed ? "w-16" : "w-72"
    )}>
      {/* Header */}
      <div className="border-b border-slate-700/50 p-6 bg-gradient-to-r from-blue-600/10 to-purple-600/10">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 shadow-lg">
            <Building2 className="h-6 w-6 text-white" />
          </div>
          {!isCollapsed && (
            <div className="flex-1">
              <h2 className="text-lg font-bold leading-tight bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                Dabang
              </h2>
              <p className="text-xs text-slate-300">
                {userRole === 'admin' ? 'Admin Portal' : 'Member Portal'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto p-4">
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            
            return (
              <button
                key={item.id}
                onClick={() => onSectionChange(item.id)}
                className={cn(
                  "group flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left transition-all duration-200 relative overflow-hidden",
                  isActive 
                    ? "bg-gradient-to-r from-blue-500/20 to-purple-500/20 text-white shadow-lg border border-blue-500/30 backdrop-blur-sm" 
                    : "text-slate-300 hover:bg-slate-800/50 hover:text-white hover:translate-x-1 hover:shadow-md"
                )}
              >
                {isActive && (
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 to-purple-500/10 rounded-xl" />
                )}
                <Icon className={cn(
                  "h-5 w-5 flex-shrink-0 transition-colors relative z-10",
                  isActive ? "text-blue-400" : colorClassMap[item.color] ?? "text-slate-400",
                  !isActive && "group-hover:text-blue-300"
                )} />
                {!isCollapsed && (
                  <>
                    <span className="flex-1 font-medium relative z-10">{item.label}</span>
                    {isActive && (
                      <div className="h-2 w-2 rounded-full bg-blue-400 relative z-10" />
                    )}
                  </>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer */}
      <div className="border-t border-slate-700/50 p-4">
        <Button 
          variant="ghost" 
          onClick={logout}
          className="w-full justify-start gap-3 text-slate-300 hover:bg-red-500/20 hover:text-red-400 rounded-xl transition-all duration-200"
        >
          <LogOut className="h-4 w-4" />
          {!isCollapsed && "Logout"}
        </Button>
      </div>
    </div>
  );
};