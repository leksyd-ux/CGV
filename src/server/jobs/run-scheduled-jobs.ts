import { cleanupDeletedUserData } from "@/server/jobs/cleanup-deleted-users";
import { assessPendingComplaints } from "@/server/jobs/assess-complaints";
import { processPendingTagJobs } from "@/server/jobs/tag-suggestions";
import { reconcileDeletedAuthUsers } from "@/server/jobs/reconcile-deleted-auth-users";
import { reconcilePendingPayments } from "@/server/jobs/reconcile-payments";
import { releaseExpiredHolds } from "@/server/jobs/release-holds";
import { sendEmailNotifications } from "@/server/jobs/send-email-notifications";

export async function runScheduledJobs(now = new Date()) {
  const expiredOrders = await releaseExpiredHolds(now);
  const payments = await reconcilePendingPayments({ now });
  const emails = await sendEmailNotifications({ now });
  const deletedAccounts = await cleanupDeletedUserData({ now });
  const authAccountsReconciled = await reconcileDeletedAuthUsers();
  const complaintAssessments = await assessPendingComplaints({ limit: 10 });
  const tagSuggestions = await processPendingTagJobs({ limit: 10 });
  return {
    expiredOrders,
    payments,
    emails,
    deletedAccounts,
    authAccountsReconciled,
    complaintAssessments,
    tagSuggestions,
  };
}
