
import { useNavigate } from "react-router-dom";
import {
  CalendarDays,
  Check,
  Clock3,
  FileText,
  Wrench,
} from "lucide-react";

const pipelineSteps = [
  "Submitted",
  "Approved",
  "Servicing",
  "Completed",
];

function formatCurrency(amount) {
  return `Rs. ${Number(amount || 0).toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function UpcomingAppointment({ appointment }) {
  const navigate = useNavigate();

  if (!appointment) return null;

  const handleDetails = () => {
    navigate("/customer/bookings", {
      state: {
        bookingId: appointment.id,
      },
    });
  };

  const date = new Date(appointment.originalBooking?.appointmentDate);

  const dateLabel = Number.isNaN(date.getTime())
    ? appointment.date
    : date.toLocaleDateString("en-LK", {
      month: "short",
      day: "2-digit",
      year: "numeric",
    });

  const currentStep = appointment.currentStep || 1;

  return (
    <section className="flex min-w-0 flex-col rounded-[14px] border border-[#d9dde5] bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e4e7ec] pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <CalendarDays size={18} className="text-[#20334a]" />

          <h2 className="text-[16px] font-extrabold text-[#102338]">
            Upcoming Appointment
          </h2>

          <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-1 text-[9px] font-bold text-amber-700">
            {dateLabel}
          </span>
        </div>

        <span className="break-all text-[10px] font-bold text-[#41658f]">
          #{appointment.id}
        </span>
      </div>

      <div className="mt-4 rounded-[10px] border border-[#dbe4f5] bg-[#eef3ff] p-3">
        <div className="flex items-start gap-3">
          <div className="flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-lg bg-white text-[#ff681c]">
            <Wrench size={18} />
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase text-[#565b63]">
              Selected Service Package
            </p>

            <h3 className="mt-1 break-words text-xs font-extrabold text-[#152941]">
              {appointment.packageName}
            </h3>

            <p className="mt-1 text-[10px] text-[#515762]">
              {appointment.description}
            </p>
          </div>

          <span className="shrink-0 text-[11px] font-extrabold text-red-600">
            {formatCurrency(appointment.amount)}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 py-4 sm:grid-cols-2">
        <div>
          <p className="text-[10px] font-bold uppercase text-[#555960]">
            Assigned Vehicle
          </p>

          <p className="mt-1.5 break-words text-[11px] font-bold text-[#142943]">
            {appointment.vehicle}
          </p>

          <span className="mt-1 inline-flex rounded bg-[#e6efff] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#253c5b]">
            {appointment.registrationNumber}
          </span>
        </div>

        <div>
          <p className="text-[10px] font-bold uppercase text-[#555960]">
            Appointment Date & Time
          </p>

          <p className="mt-1.5 text-[11px] font-bold text-[#142943]">
            {dateLabel}
          </p>

          <p className="mt-1 flex items-center gap-1 text-[10px] text-slate-500">
            <Clock3 size={12} />
            {appointment.time}
          </p>
        </div>
      </div>

      <div className="border-t border-[#e6e8ed] pt-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[10px] font-bold uppercase text-[#555960]">
            Booking Status
          </p>

          <span className="rounded-full border border-blue-200 bg-blue-50 px-2 py-1 text-[9px] font-bold text-blue-700">
            {appointment.status}
          </span>
        </div>

        <div className="flex items-start">
          {pipelineSteps.map((step, index) => {
            const stepNumber = index + 1;
            const completed = stepNumber < currentStep;
            const current = stepNumber === currentStep;

            return (
              <div
                key={step}
                className={`flex min-w-0 items-start ${index < pipelineSteps.length - 1 ? "flex-1" : ""
                  }`}
              >
                <div className="flex shrink-0 flex-col items-center">
                  <div
                    className={`flex h-[27px] w-[27px] items-center justify-center rounded-full text-[10px] font-bold ${completed
                      ? "bg-[#102338] text-white"
                      : current
                        ? "bg-[#ff681c] text-white"
                        : "bg-[#e5eeff] text-[#43536b]"
                      }`}
                  >
                    {completed ? <Check size={15} /> : stepNumber}
                  </div>

                  <span className="mt-1.5 whitespace-nowrap text-[8px] text-slate-500">
                    {step}
                  </span>
                </div>

                {index < pipelineSteps.length - 1 && (
                  <div
                    className={`mx-2 mt-[12px] h-[2px] min-w-[8px] flex-1 ${completed ? "bg-[#ff681c]" : "bg-slate-200"
                      }`}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-auto border-t border-[#e6e8ed] pt-4">
        <button
          type="button"
          onClick={handleDetails}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#102338] px-4 py-2.5 text-[11px] font-bold text-white hover:bg-[#1b3854]"
        >
          <FileText size={14} />
          View Booking Details
        </button>
      </div>
    </section>
  );
}
