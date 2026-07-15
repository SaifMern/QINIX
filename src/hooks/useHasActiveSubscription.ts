import { useSubscription } from "./useSubscription";
import { useSuperAdmin } from "./useSuperAdmin";

const PAID_PLANS = new Set(["starter", "pro", "business", "enterprise"]);
const ACTIVE_STATUSES = new Set(["active", "trialing", "past_due"]);

export function useHasActiveSubscription() {
  const { data: subscription, isLoading } = useSubscription();
  const { isSuperAdmin, loading: superAdminLoading } = useSuperAdmin();

  const plan = (subscription?.plan ?? "").toString().toLowerCase();
  const status = (subscription?.status ?? "").toString().toLowerCase();
  const periodEnd = subscription?.current_period_end
    ? new Date(subscription.current_period_end).getTime()
    : null;

  const periodOk = periodEnd ? periodEnd > Date.now() : true;
  const isActive =
    isSuperAdmin ||
    (!!subscription &&
      PAID_PLANS.has(plan) &&
      ACTIVE_STATUSES.has(status) &&
      periodOk);

  return {
    isActive,
    isLoading: isLoading || superAdminLoading,
    plan,
    status,
    subscription,
  };
}
