import { apiClient } from "@/api";

export interface PenaltyCalculation {
  accountNumber: string;
  customerName: string;
  penaltyAmount: number;
  reason: string;
  dueDate: string;
  daysOverdue: number;
}

export interface MonthlyDues {
  rdDue: number;
  emiDue: number;
  postpaidDue: number;
  penaltyDue: number;
  totalDue: number;
  collected: number;
  netDue: number;
}

/**
 * Calculate penalties for overdue payments
 */
export const calculatePenalties = async (
  accountNumber: string,
  month: number,
  year: number
): Promise<PenaltyCalculation[]> => {
  try {
    // In real implementation, this would call the API
    // const response = await apiClient.getAccountPenalties(accountNumber, month, year);

    // For now, return mock penalties based on NEW.HTML logic
    const penalties: PenaltyCalculation[] = [];

    // Check for overdue RD payments
    const rdPenalty = await checkRDPenalty(accountNumber, month, year);
    if (rdPenalty.penaltyAmount > 0) {
      penalties.push(rdPenalty);
    }

    // Check for overdue EMI payments
    const emiPenalty = await checkEMIPenalty(accountNumber, month, year);
    if (emiPenalty.penaltyAmount > 0) {
      penalties.push(emiPenalty);
    }

    return penalties;
  } catch (error) {
    console.error("Error calculating penalties:", error);
    return [];
  }
};

/**
 * Check RD payment penalties
 */
const checkRDPenalty = async (
  accountNumber: string,
  month: number,
  year: number
): Promise<PenaltyCalculation> => {
  try {
    // Get account details and payment history
    // In real implementation, fetch from API
    const mockAccount = {
      accountNumber,
      customerName: "Customer Name",
      monthlyInstallment: 5000,
      createdDate: "2023-01-01"
    };

    // Calculate if previous month payment was missed
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth() + 1;
    const currentYear = currentDate.getFullYear();

    // If checking current month and it's after the 10th, check previous month
    if (month === currentMonth && year === currentYear && currentDate.getDate() > 10) {
      const prevMonth = month === 1 ? 12 : month - 1;
      const prevYear = month === 1 ? year - 1 : year;

      // Mock logic: if previous month payment was less than installment
      const previousMonthPaid = 0; // Would come from API
      const installment = mockAccount.monthlyInstallment;

      if (previousMonthPaid < installment) {
        const penaltyAmount = 100; // From settings
        const daysOverdue = currentDate.getDate() - 10; // Days past due date

        return {
          accountNumber,
          customerName: mockAccount.customerName,
          penaltyAmount,
          reason: `Overdue RD payment for ${prevMonth}/${prevYear}`,
          dueDate: `${prevYear}-${prevMonth.toString().padStart(2, '0')}-10`,
          daysOverdue
        };
      }
    }

    return {
      accountNumber,
      customerName: mockAccount.customerName,
      penaltyAmount: 0,
      reason: "",
      dueDate: "",
      daysOverdue: 0
    };
  } catch (error) {
    console.error("Error checking RD penalty:", error);
    return {
      accountNumber,
      customerName: "",
      penaltyAmount: 0,
      reason: "",
      dueDate: "",
      daysOverdue: 0
    };
  }
};

/**
 * Check EMI payment penalties
 */
const checkEMIPenalty = async (
  accountNumber: string,
  month: number,
  year: number
): Promise<PenaltyCalculation> => {
  try {
    // In real implementation, fetch EMI loans and check payment status
    const mockLoans = [
      {
        loanId: "EMILN001",
        customerName: "Customer Name",
        monthlyEMI: 4708,
        status: "Active"
      }
    ];

    // Check if any EMI payments are overdue
    for (const loan of mockLoans) {
      // Mock logic for overdue EMI
      const isOverdue = true; // Would check actual payment records

      if (isOverdue) {
        return {
          accountNumber,
          customerName: loan.customerName,
          penaltyAmount: 100, // From settings
          reason: `Overdue EMI payment for ${loan.loanId}`,
          dueDate: `${year}-${month.toString().padStart(2, '0')}-10`,
          daysOverdue: 5 // Would calculate actual days overdue
        };
      }
    }

    return {
      accountNumber,
      customerName: "",
      penaltyAmount: 0,
      reason: "",
      dueDate: "",
      daysOverdue: 0
    };
  } catch (error) {
    console.error("Error checking EMI penalty:", error);
    return {
      accountNumber,
      customerName: "",
      penaltyAmount: 0,
      reason: "",
      dueDate: "",
      daysOverdue: 0
    };
  }
};

/**
 * Get penalty settings from the system
 */
export const getPenaltySettings = async (): Promise<{
  penaltyAmount: number;
  gracePeriodDays: number;
}> => {
  try {
    // In real implementation, fetch from API
    // const response = await apiClient.getSettings();

    // Mock settings
    return {
      penaltyAmount: 100,
      gracePeriodDays: 10
    };
  } catch (error) {
    console.error("Error fetching penalty settings:", error);
    return {
      penaltyAmount: 100,
      gracePeriodDays: 10
    };
  }
};

/**
 * Calculate total penalties for all accounts in a given month
 */
export const calculateAllPenalties = async (
  month: number,
  year: number
): Promise<{
  totalPenalties: number;
  penaltyBreakdown: { [accountNumber: string]: number };
}> => {
  try {
    // In real implementation, fetch all accounts and calculate penalties
    const penaltyBreakdown: { [accountNumber: string]: number } = {};
    let totalPenalties = 0;

    // Mock data - would iterate through all accounts
    const mockAccounts = ["ACC001", "ACC002", "ACC003"];

    for (const accountNumber of mockAccounts) {
      const penalties = await calculatePenalties(accountNumber, month, year);
      const accountPenalty = penalties.reduce((sum, p) => sum + p.penaltyAmount, 0);
      penaltyBreakdown[accountNumber] = accountPenalty;
      totalPenalties += accountPenalty;
    }

    return { totalPenalties, penaltyBreakdown };
  } catch (error) {
    console.error("Error calculating all penalties:", error);
    return { totalPenalties: 0, penaltyBreakdown: {} };
  }
};

