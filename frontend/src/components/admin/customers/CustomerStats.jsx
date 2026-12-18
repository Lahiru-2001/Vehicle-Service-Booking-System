
import {
  Users,
  Truck,
  CarFront,
  Trophy,
  Wallet,
} from "lucide-react";

const formatMoney = (value) =>
  new Intl.NumberFormat("en-LK", {
    style: "currency",
    currency: "LKR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

export default function CustomerStats({ customers = [] }) {
  const totalCustomers = customers.length;

  const totalVehicles = customers.reduce(
    (sum, customer) =>
      sum + (customer.vehicles?.length || 0),
    0
  );

  const enterpriseCount = customers.filter((customer) => {
    const type = String(
      customer.customerType || customer.tier || ""
    ).toLowerCase();

    return ["enterprise", "fleet", "commercial"].includes(type);
  }).length;

  const vipCount = customers.filter((customer) => {
    const tier = String(customer.tier || "").toLowerCase();

    return ["vip", "platinum"].includes(tier);
  }).length;

  const customersWithLTV = customers.filter(
    (customer) =>
      Number.isFinite(Number(customer.lifetimeSpend)) &&
      customer.lifetimeSpend !== undefined &&
      customer.lifetimeSpend !== null
  );

  const averageLTV = customersWithLTV.length
    ? customersWithLTV.reduce(
      (sum, customer) =>
        sum + Number(customer.lifetimeSpend || 0),
      0
    ) / customersWithLTV.length
    : null;

  const stats = [
    {
      title: "Total Registered",
      value: totalCustomers.toLocaleString(),
      description: "Registered customer accounts",
      icon: Users,
      color: "blue",
    },
    {
      title: "Fleet & Enterprise",
      value: enterpriseCount.toLocaleString(),
      description: "Classified commercial accounts",
      icon: Truck,
      color: "indigo",
    },
    {
      title: "Vehicles in System",
      value: totalVehicles.toLocaleString(),
      description: "Registered customer vehicles",
      icon: CarFront,
      color: "amber",
    },
    {
      title: "VIP / Platinum Tier",
      value: vipCount.toLocaleString(),
      description: "VIP and Platinum customers",
      icon: Trophy,
      color: "purple",
    },
    {
      title: "Average Customer LTV",
      value:
        averageLTV === null
          ? "Not available"
          : formatMoney(averageLTV),
      description:
        averageLTV === null
          ? "Lifetime spend data not stored"
          : "Average recorded lifetime spend",
      icon: Wallet,
      color: "green",
    },
  ];

  const colors = {
    blue: "bg-blue-50 text-blue-600",
    indigo: "bg-indigo-50 text-indigo-600",
    amber: "bg-amber-50 text-amber-600",
    purple: "bg-purple-50 text-purple-600",
    green: "bg-emerald-50 text-emerald-600",
  };

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
      {stats.map((stat) => {
        const Icon = stat.icon;

        return (
          <div
            key={stat.title}
            className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-semibold leading-5 text-slate-500">
                {stat.title}
              </p>

              <div className={`rounded-lg p-2 ${colors[stat.color]}`}>
                <Icon size={17} />
              </div>
            </div>

            <h2 className="mt-4 truncate text-xl font-extrabold tracking-tight text-[#10243b]">
              {stat.value}
            </h2>

            <p className="mt-1 text-[10px] text-slate-500">
              {stat.description}
            </p>
          </div>
        );
      })}
    </div>
  );
}
