import { PlansBoard } from "@/components/PlansBoard";
import { mercadoPagoClpFor, PAID_PLAN_IDS, paymentAvailability } from "@/lib/plans";

export const dynamic = "force-dynamic";

export default function PlansPage() {
  const clp = Object.fromEntries(PAID_PLAN_IDS.map((id) => [id, mercadoPagoClpFor(id)]));
  return <PlansBoard initialClp={clp} initialPayments={paymentAvailability()} />;
}
