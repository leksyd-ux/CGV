import { notFound } from "next/navigation";
import { ComplaintForm } from "@/components/complaints/complaint-form";
import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import { BackLink } from "@/components/ui/back-link";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { requireCustomerSession } from "@/server/auth/session";
import { findUserOrderById } from "@/server/db/order-repository";

export const dynamic = "force-dynamic";
export const metadata = { title: "Submit complaint" };

export default async function OrderComplaintPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireCustomerSession();
  const { id } = await params;
  const order = await findUserOrderById(user.id, id);

  if (!order) {
    notFound();
  }

  const subOrders = order.subOrders.map((subOrder) => ({
    id: subOrder.id,
    label: subOrder.type === "COOKED" ? "Kitchen" : "Pantry",
    subtotalKobo: subOrder.subtotalKobo,
  }));

  return (
    <div className="min-h-screen bg-background">
      <DashboardNav activeSection="orders" profile={user} />
      <main
        id="main-content"
        className="mx-auto flex w-full max-w-3xl flex-col gap-large-spacing px-base-spacing py-large-spacing sm:px-extra-large-spacing"
      >
        <BackLink href={`/orders/${order.id}`} label="Back to order" />
        <header className="flex flex-col gap-small-spacing">
          <Heading as="h1" size="headline-medium">
            Submit a complaint
          </Heading>
          <Text variant="body-medium" tone="muted">
            Tell us what went wrong and our team will review it within 3 to 5
            business days.
          </Text>
        </header>

        <ComplaintForm
          orderId={order.id}
          orderNumber={order.orderNumber}
          subOrders={subOrders}
        />
      </main>
    </div>
  );
}
